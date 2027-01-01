"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { PreviaLancamento, PropostaLancamento } from "@/types/lancamentos";
import { ApiError } from "@/types/api";
import { useAuth } from "@/providers/auth-provider";
import { buscarCategorias } from "@/services/api/categories";
import {
  normalizarSelecaoOpcional,
  resolverVinculoLancamento,
  SELECT_NONE,
} from "@/lib/lancamento-vinculo";
import {
  buscarContas,
  buscarCartoes,
  cadastrarLancamento,
  interpretarLancamento,
  preverLancamento,
} from "@/services/api/finance";
import { CategoriaResumo } from "@/types/categories";
import { CadastrarLancamentoPayload, CartaoResumo, ContaResumo } from "@/types/finance";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const FREQUENCIA_PONTUAL = "0";
const FREQUENCIA_FIXA = "1";
const FREQUENCIA_PARCELADA = "2";
const FREQUENCIA_DIA_UTIL = "3";
const TIPO_DESPESA = "0";
const TIPO_RECEITA = "1";
const STATUS_PENDENTE = "0";

const formSchema = z
  .object({
    tipo: z.string(),
    valor: z.coerce.number({ invalid_type_error: "Informe o valor total." }).positive("Informe um valor maior que zero."),
    descricao: z.string().min(2, "Informe uma descrição."),
    observacao: z.string().optional(),
    dataVencimento: z.string(),
    calcularVencimento: z.boolean(),
    status: z.string(),
    dataEfetivacao: z.string(),
    dataLancamento: z.string().min(1, "Informe a data de lançamento."),
    frequenciaLancamento: z.string(),
    quantidadeParcelas: z.coerce.number().nullable().optional(),
    numeroDiaUtil: z.coerce.number().nullable().optional(),
    contaId: z.string(),
    cartaoId: z.string(),
    categoriaId: z.string(),
    subCategoriaId: z.string(),
  })
  .superRefine((values, ctx) => {
    if (!values.calcularVencimento && !values.dataVencimento) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataVencimento"],
        message: "Informe a data de vencimento.",
      });
    }
    if ((values.status === "1" || values.status === "2") && !values.dataEfetivacao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataEfetivacao"],
        message: "Informe a data de efetivação.",
      });
    }
    if (
      values.frequenciaLancamento === FREQUENCIA_PARCELADA &&
      (!values.quantidadeParcelas || values.quantidadeParcelas <= 1)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantidadeParcelas"],
        message: "Informe uma quantidade de parcelas maior que 1.",
      });
    }

    if (
      values.frequenciaLancamento === FREQUENCIA_DIA_UTIL &&
      (!values.numeroDiaUtil || values.numeroDiaUtil <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["numeroDiaUtil"],
        message: "Informe um número de dia útil maior que zero.",
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

function getToday() {
  return new Date().toISOString().split("T")[0];
}

function getDataVencimentoLabel(frequencia: string) {
  return frequencia === FREQUENCIA_DIA_UTIL
    ? "Data inicial da programação"
    : "Data de vencimento";
}

function getDataVencimentoHint(frequencia: string) {
  return frequencia === FREQUENCIA_DIA_UTIL
    ? "O sistema usa esta data apenas como mês inicial e calcula automaticamente o N-ésimo dia útil de cada mês."
    : "";
}

function montarPayload(
  values: FormValues,
  usuarioId: string,
  contas: ContaResumo[],
  cartoes: CartaoResumo[]
): CadastrarLancamentoPayload {
  const contaId = normalizarSelecaoOpcional(values.contaId);
  const cartaoId = normalizarSelecaoOpcional(values.cartaoId);

  return {
    valor: values.valor,
    descricao: values.descricao,
    observacao: values.observacao || "",
    dataVencimento: values.calcularVencimento ? undefined : values.dataVencimento,
    dataLancamento: values.dataLancamento,
    dataEfetivacao: values.status !== STATUS_PENDENTE ? values.dataEfetivacao || null : null,
    statusLancamento: Number(values.status),
    frequenciaLancamento: Number(values.frequenciaLancamento),
    quantidadeParcelas: values.frequenciaLancamento === FREQUENCIA_PARCELADA ? values.quantidadeParcelas : null,
    numeroDiaUtil: values.frequenciaLancamento === FREQUENCIA_DIA_UTIL ? values.numeroDiaUtil : null,
    tipo: Number(values.tipo),
    vinculo: resolverVinculoLancamento(contaId, cartaoId, contas, cartoes),
    contaId,
    cartaoId,
    usuarioId,
    categoriaId: normalizarSelecaoOpcional(values.categoriaId),
    subCategoriaId: normalizarSelecaoOpcional(values.subCategoriaId),
  };
}

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function formatarData(data: string) {
  return data.split("-").reverse().join("/");
}

interface NovoLancamentoModalProps {
  porTexto?: boolean;
  gatilho?: ReactNode;
  onCreated: () => void;
}

export function NovoLancamentoModal({ onCreated, gatilho, porTexto = false }: NovoLancamentoModalProps) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [texto, setTexto] = useState("");
  const [proposta, setProposta] = useState<PropostaLancamento | null>(null);
  const [interpretando, setInterpretando] = useState(false);
  const [revisao, setRevisao] = useState(0);
  const [resultadoPrevia, setResultadoPrevia] = useState<{
    chave: string;
    dados?: PreviaLancamento;
    erro?: string;
  } | null>(null);
  const interpretacao = useRef<AbortController | null>(null);
  const salvando = useRef(false);
  const [contas, setContas] = useState<ContaResumo[]>([]);
  const [cartoes, setCartoes] = useState<CartaoResumo[]>([]);
  const [categorias, setCategorias] = useState<CategoriaResumo[]>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tipo: TIPO_RECEITA,
      valor: 0,
      descricao: "",
      observacao: "",
      dataVencimento: getToday(),
      dataLancamento: getToday(),
      calcularVencimento: false,
      status: STATUS_PENDENTE,
      dataEfetivacao: "",
      frequenciaLancamento: FREQUENCIA_PONTUAL,
      quantidadeParcelas: null,
      numeroDiaUtil: null,
      contaId: SELECT_NONE,
      cartaoId: SELECT_NONE,
      categoriaId: SELECT_NONE,
      subCategoriaId: SELECT_NONE,
    },
  });

  useEffect(() => {
    async function carregarDados() {
      if (!open || !session?.usuario.id || !session.token) {
        return;
      }

      try {
        setIsLoadingData(true);
        setErrorMessage("");

        const [contasResponse, cartoesResponse, categoriasResponse] = await Promise.all([
          buscarContas(session.usuario.id, session.token).catch(() => ({ dados: [] })),
          buscarCartoes(session.usuario.id, session.token).catch(() => ({ dados: [] })),
          buscarCategorias(session.usuario.id, session.token),
        ]);

        setContas(contasResponse.dados ?? []);
        setCartoes(cartoesResponse.dados ?? []);
        setCategorias(categoriasResponse.dados ?? []);
      } catch (error) {
        if (error instanceof ApiError) {
          setErrorMessage(error.message);
        } else {
          setErrorMessage("Não foi possível carregar os dados do lançamento.");
        }
      } finally {
        setIsLoadingData(false);
      }
    }

    carregarDados();
  }, [open, session?.token, session?.usuario.id]);

  const categoriasReceita = useMemo(
    () => categorias.filter((categoria) => categoria.tipo === 1),
    [categorias]
  );

  const categoriasDespesa = useMemo(
    () => categorias.filter((categoria) => categoria.tipo === 0),
    [categorias]
  );

  const tipoSelecionado = form.watch("tipo");
  const frequenciaSelecionada = form.watch("frequenciaLancamento");
  const categoriaSelecionadaId = form.watch("categoriaId");

  const categoriasDisponiveis = useMemo(() => {
    return tipoSelecionado === TIPO_DESPESA ? categoriasDespesa : categoriasReceita;
  }, [categoriasDespesa, categoriasReceita, tipoSelecionado]);

  const subCategoriasDisponiveis = useMemo(() => {
    if (categoriaSelecionadaId === SELECT_NONE) {
      return [];
    }

    const categoriaSelecionada = categoriasDisponiveis.find(
      (categoria) => categoria.id === categoriaSelecionadaId
    );

    return categoriaSelecionada?.subCategorias ?? [];
  }, [categoriaSelecionadaId, categoriasDisponiveis]);

  const valores = useWatch({ control: form.control });
  const cartaoCredito = porTexto && valores.calcularVencimento;
  const statusRealizado = valores.status === "1" || valores.status === "2";
  const dadosValidos = formSchema.safeParse(valores);
  const selecaoValida = valores.tipo !== "" && valores.status !== "" && valores.frequenciaLancamento !== ""
    && (!(proposta?.usaCartao || proposta?.usaConta) || normalizarSelecaoOpcional(valores.cartaoId ?? "")
      || normalizarSelecaoOpcional(valores.contaId ?? ""));
  const payloadPrevia = proposta && session && dadosValidos.success && selecaoValida && !isLoadingData
    ? JSON.stringify(montarPayload(dadosValidos.data, session.usuario.id, contas, cartoes))
    : null;
  const chaveConfirmacao = proposta?.chaveConfirmacao;
  const chavePrevia = payloadPrevia && chaveConfirmacao ? JSON.stringify([chaveConfirmacao, payloadPrevia, revisao]) : null;
  const previaAtual = chavePrevia && resultadoPrevia?.chave === chavePrevia ? resultadoPrevia : null;

  useEffect(() => {
    const token = session?.token;
    if (!open || !token || !payloadPrevia || !chaveConfirmacao || !chavePrevia) return;

    const controle = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const resposta = await preverLancamento(payloadPrevia, chaveConfirmacao, token, controle.signal);
        if (!controle.signal.aborted && resposta.dados) {
          setResultadoPrevia({ chave: chavePrevia, dados: resposta.dados });
        }
      } catch (erro) {
        if (!controle.signal.aborted) {
          setResultadoPrevia({
            chave: chavePrevia,
            erro: erro instanceof ApiError ? erro.message : "Não foi possível calcular a prévia.",
          });
        }
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controle.abort();
    };
  }, [open, payloadPrevia, chaveConfirmacao, chavePrevia, session?.token]);

  function alterarAbertura(aberto: boolean) {
    if (salvando.current) return;
    if (!aberto && porTexto) {
      interpretacao.current?.abort();
      setInterpretando(false);
      setTexto("");
      setProposta(null);
      setResultadoPrevia(null);
      setErrorMessage("");
    }
    setOpen(aberto);
  }

  async function interpretar() {
    if (!session?.token || !texto.trim() || interpretando) return;

    const controle = new AbortController();
    interpretacao.current = controle;
    setInterpretando(true);
    setErrorMessage("");
    try {
      const resposta = await interpretarLancamento(texto, session.token, controle.signal);
      if (controle.signal.aborted || !resposta.dados) return;
      const dados = resposta.dados;
      const cartaoId = dados.opcoesCartao.length === 1 && !dados.usaConta
        ? dados.opcoesCartao[0].id : SELECT_NONE;
      const contaId = dados.opcoesConta.length === 1 && !dados.usaCartao
        ? dados.opcoesConta[0].id : SELECT_NONE;
      const credito = cartoes.some((cartao) => cartao.id === cartaoId && cartao.tipo === 0);
      form.reset({
        tipo: dados.tipo?.toString() ?? "",
        valor: dados.valorTotal ?? undefined,
        descricao: dados.descricao ?? "",
        observacao: "",
        dataLancamento: dados.dataLancamento ?? "",
        dataVencimento: dados.dataVencimento ?? "",
        calcularVencimento: credito,
        status: credito ? STATUS_PENDENTE : dados.statusLancamento?.toString() ?? "",
        dataEfetivacao: credito ? "" : dados.dataEfetivacao ?? "",
        frequenciaLancamento: dados.parcelado === null ? ""
          : dados.parcelado ? FREQUENCIA_PARCELADA : FREQUENCIA_PONTUAL,
        quantidadeParcelas: (dados.quantidadeParcelas ?? 0) > 1 ? dados.quantidadeParcelas : null,
        numeroDiaUtil: null,
        contaId,
        cartaoId,
        categoriaId: dados.categoriaSugeridaId ?? SELECT_NONE,
        subCategoriaId: SELECT_NONE,
      });
      setProposta(dados);
    } catch (erro) {
      if (!controle.signal.aborted) {
        setErrorMessage(erro instanceof ApiError ? erro.message : "Não foi possível interpretar o texto.");
      }
    } finally {
      if (!controle.signal.aborted) setInterpretando(false);
    }
  }

  function selecionarCartao(id: string) {
    form.setValue("cartaoId", id);
    if (id !== SELECT_NONE) form.setValue("contaId", SELECT_NONE);
    if (porTexto) {
      const credito = cartoes.some((cartao) => cartao.id === id && cartao.tipo === 0);
      form.setValue("calcularVencimento", credito);
      if (credito) {
        form.setValue("status", STATUS_PENDENTE);
        form.setValue("dataEfetivacao", "");
      }
    }
  }

  async function onSubmit(values: FormValues) {
    if (salvando.current || (porTexto && !previaAtual?.dados)) return;
    if (!session?.usuario.id || !session.token) {
      setErrorMessage("Sessão inválida. Faça login novamente.");
      return;
    }

    salvando.current = true;
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const payload = montarPayload(values, session.usuario.id, contas, cartoes);
      if (porTexto) {
        if (JSON.stringify(payload) !== payloadPrevia || !previaAtual?.dados) return;
        payload.dataVencimento = previaAtual.dados.primeiroVencimento;
      }
      await cadastrarLancamento(payload, session.token, chaveConfirmacao);

      form.reset({
        ...values,
        valor: 0,
        descricao: "",
        observacao: "",
        dataVencimento: getToday(),
        dataLancamento: getToday(),
        calcularVencimento: false,
        status: STATUS_PENDENTE,
        dataEfetivacao: "",
        frequenciaLancamento: FREQUENCIA_PONTUAL,
        quantidadeParcelas: null,
        numeroDiaUtil: null,
        contaId: SELECT_NONE,
        cartaoId: SELECT_NONE,
        categoriaId: SELECT_NONE,
        subCategoriaId: SELECT_NONE,
      });
      salvando.current = false;
      alterarAbertura(false);
      onCreated();
    } catch (erro) {
      setErrorMessage(erro instanceof ApiError ? erro.message : "Não foi possível cadastrar o lançamento.");
      if (porTexto) setRevisao((atual) => atual + 1);
    } finally {
      salvando.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={alterarAbertura}>
      <DialogTrigger asChild>
        {gatilho ?? (
          <Button variant={porTexto ? "outline" : "default"}>
            {porTexto ? "Descreva seu lançamento" : "Novo lançamento"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className={porTexto ? "max-h-[90vh] overflow-y-auto sm:max-w-3xl" : "max-w-3xl"}>
        <DialogHeader>
          <DialogTitle>{porTexto ? "Descreva seu lançamento" : "Novo lançamento"}</DialogTitle>
          <DialogDescription>
            {porTexto ? (proposta ? "Revise os dados e confirme o lançamento." : "Digite uma receita, despesa ou compra no cartão.")
              : "Primeiro fluxo de lançamento simples para receita e despesa."}
          </DialogDescription>
        </DialogHeader>

        {porTexto && !proposta ? (
          <form className="space-y-4" onSubmit={(evento) => { evento.preventDefault(); void interpretar(); }}>
            <Textarea
              aria-label="Descrição da operação"
              placeholder="Ex.: Paguei R$ 85 de internet ontem."
              maxLength={1000}
              value={texto}
              disabled={interpretando}
              onChange={(evento) => setTexto(evento.target.value)}
            />
            {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
            <DialogFooter>
              <Button type="submit" disabled={!texto.trim() || interpretando || isLoadingData}>
                {interpretando ? "Interpretando..." : "Interpretar"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <fieldset disabled={isSubmitting} className="space-y-5">
            {proposta && (
              <div className="space-y-2 rounded-md border p-3 text-sm">
                <p className="whitespace-pre-wrap break-words">{proposta.textoOriginal}</p>
                {!previaAtual?.dados && proposta.pendencias.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {proposta.pendencias.map((pendencia) => <li key={pendencia}>{pendencia}</li>)}
                  </ul>
                )}
                <Button type="button" variant="ghost" size="sm" onClick={() => {
                  setProposta(null);
                  setErrorMessage("");
                  setResultadoPrevia(null);
                }}>Editar texto</Button>
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="tipo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo</FormLabel>
                    <Select onValueChange={(tipo) => {
                      field.onChange(tipo);
                      form.setValue("categoriaId", SELECT_NONE);
                      form.setValue("subCategoriaId", SELECT_NONE);
                      if (statusRealizado) form.setValue("status", tipo === TIPO_RECEITA ? "2" : "1");
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={TIPO_RECEITA}>Receita</SelectItem>
                        <SelectItem value={TIPO_DESPESA}>Despesa</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="frequenciaLancamento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequência do lançamento</FormLabel>
                    <Select onValueChange={(frequencia) => {
                      field.onChange(frequencia);
                      if (frequencia !== FREQUENCIA_PARCELADA) form.setValue("quantidadeParcelas", null);
                      if (frequencia !== FREQUENCIA_DIA_UTIL) form.setValue("numeroDiaUtil", null);
                      if (porTexto && frequencia === FREQUENCIA_PARCELADA) {
                        form.setValue("status", STATUS_PENDENTE);
                        form.setValue("dataEfetivacao", "");
                      }
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a frequência" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">Pontual</SelectItem>
                        {!porTexto && <SelectItem value={FREQUENCIA_FIXA}>
                          Fixo
                        </SelectItem>}
                        <SelectItem value={FREQUENCIA_PARCELADA}>
                          Parcelado
                        </SelectItem>
                        {!porTexto && <SelectItem value={FREQUENCIA_DIA_UTIL}>
                          Dia útil
                        </SelectItem>}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {frequenciaSelecionada === FREQUENCIA_PARCELADA ? (
              <FormField
                control={form.control}
                name="quantidadeParcelas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade de parcelas</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="2"
                        step="1"
                        value={field.value ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          field.onChange(value === "" ? null : Number(value));
                        }}
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      O sistema vai gerar todas as parcelas mensais de uma única vez.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}

            {frequenciaSelecionada === FREQUENCIA_DIA_UTIL ? (
              <FormField
                control={form.control}
                name="numeroDiaUtil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número do dia útil</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        value={field.value ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          field.onChange(value === "" ? null : Number(value));
                        }}
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      Exemplo: 5 para gerar sempre no 5º dia útil de cada mês.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="valor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{frequenciaSelecionada === FREQUENCIA_PARCELADA || porTexto ? "Valor total" : "Valor"}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="descricao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          tipoSelecionado === TIPO_DESPESA
                            ? "Ex: Mercado, aluguel, farmácia"
                            : "Ex: Salário, freelance, comissão"
                        }
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="observacao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observação</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Observações adicionais sobre o lançamento"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="dataVencimento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{cartaoCredito ? "Primeiro vencimento da fatura" : getDataVencimentoLabel(frequenciaSelecionada)}</FormLabel>
                    <FormControl>
                      {cartaoCredito ? (
                        <Input readOnly value={previaAtual?.dados?.primeiroVencimento
                          ? formatarData(previaAtual.dados.primeiroVencimento) : ""} />
                      ) : <Input type="date" {...field} />}
                    </FormControl>
                    {getDataVencimentoHint(frequenciaSelecionada) ? (
                      <p className="text-xs text-muted-foreground">
                        {getDataVencimentoHint(frequenciaSelecionada)}
                      </p>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dataLancamento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{porTexto ? "Data da operação" : "Data do lançamento"}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="contaId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Conta</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value !== SELECT_NONE) {
                          selecionarCartao(SELECT_NONE);
                        }
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma conta" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SELECT_NONE}>Avulso / sem conta</SelectItem>
                        {contas.map((conta) => (
                          <SelectItem key={conta.id} value={conta.id}>
                                                        {proposta?.opcoesConta.find((opcao) => opcao.id === conta.id)?.nome
                              ?? `${conta.nomeConta} - ${conta.instituicao}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cartaoId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cartão</FormLabel>
                    <Select
                      onValueChange={selecionarCartao}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um cartão" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SELECT_NONE}>Não utilizar agora</SelectItem>
                        {cartoes.map((cartao) => (
                          <SelectItem key={cartao.id} value={cartao.id}>
                                                        {proposta?.opcoesCartao.find((opcao) => opcao.id === cartao.id)?.nome
                              ?? `${cartao.nomeCartao} - ${cartao.instituicao}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Ao escolher um cartão, a conta fica avulsa automaticamente.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="categoriaId"
                render={({ field }) => (
                  <FormItem>
                                        <FormLabel>Categoria{proposta?.categoriaSugeridaId && proposta.categoriaSugeridaId === field.value
                      ? " sugerida" : ""}</FormLabel>
                    <Select onValueChange={(id) => {
                      field.onChange(id);
                      form.setValue("subCategoriaId", SELECT_NONE);
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma categoria" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SELECT_NONE}>Sem categoria</SelectItem>
                        {categoriasDisponiveis.map((categoria) => (
                          <SelectItem key={categoria.id} value={categoria.id}>
                            {categoria.nomeCategoria}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subCategoriaId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subcategoria</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={categoriaSelecionadaId === SELECT_NONE}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              categoriaSelecionadaId === SELECT_NONE
                                ? "Selecione uma categoria primeiro"
                                : "Selecione uma subcategoria"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SELECT_NONE}>Sem subcategoria</SelectItem>
                        {subCategoriasDisponiveis.map((subCategoria) => (
                          <SelectItem key={subCategoria.id} value={subCategoria.id}>
                            {subCategoria.nomeSubCategoria}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {porTexto ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status inicial</FormLabel>
                    <Select value={field.value} disabled={!!cartaoCredito || frequenciaSelecionada === FREQUENCIA_PARCELADA}
                      onValueChange={(status) => {
                        field.onChange(status);
                        if (status === STATUS_PENDENTE) form.setValue("dataEfetivacao", "");
                      }}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Selecione o status" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value={STATUS_PENDENTE}>Pendente</SelectItem>
                        {tipoSelecionado === TIPO_RECEITA && <SelectItem value="2">Recebido</SelectItem>}
                        {tipoSelecionado === TIPO_DESPESA && <SelectItem value="1">Pago</SelectItem>}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                {statusRealizado && <FormField control={form.control} name="dataEfetivacao" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de efetivação</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />}
              </div>
            ) : (
            <div className="rounded-md border p-4">
              <p className="text-sm font-medium">Status inicial</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Todo novo lançamento nasce como pendente. A efetivação acontece depois, quando ele for pago ou recebido.
              </p>
            </div>

            )}

            {proposta && !payloadPrevia && (
              <p className="text-sm text-muted-foreground">Preencha os campos obrigatórios para calcular a prévia.</p>
            )}
            {porTexto && chavePrevia && !previaAtual && <p role="status" className="text-sm">Calculando prévia...</p>}
            {previaAtual?.erro && (
              <div className="text-sm">
                <p role="alert" className="text-destructive">{previaAtual.erro}</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setRevisao((atual) => atual + 1)}>
                  Atualizar prévia
                </Button>
              </div>
            )}
            {previaAtual?.dados && frequenciaSelecionada === FREQUENCIA_PARCELADA && (
              <div className="space-y-2 rounded-md border p-4 text-sm">
                <p className="font-medium">{previaAtual.dados.cartao} · {moeda.format(previaAtual.dados.valorTotal)}</p>
                <p>{previaAtual.dados.parcelas.length} parcelas · Primeira fatura em {formatarData(previaAtual.dados.primeiroVencimento)}</p>
                <ol className="max-h-40 space-y-1 overflow-y-auto">
                  {previaAtual.dados.parcelas.map((parcela) => (
                    <li key={parcela.numero} className="flex justify-between gap-3">
                      <span>Parcela {parcela.numero} · {formatarData(parcela.vencimento)}</span>
                      <span>{moeda.format(parcela.valor)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {errorMessage ? (
              <div className="rounded-md border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {errorMessage}
              </div>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => alterarAbertura(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting || isLoadingData || (porTexto && !previaAtual?.dados)}>
                {isSubmitting ? "Salvando..." : porTexto ? "Confirmar lançamento" : "Salvar lançamento"}
              </Button>
            </DialogFooter>
            </fieldset>
          </form>
        </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
