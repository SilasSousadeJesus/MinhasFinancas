"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, EllipsisVertical, List, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { CartaoModal } from "@/components/contas-cartoes/CartaoModal";
import { ContaModal, tiposDeConta } from "@/components/contas-cartoes/ContaModal";
import { nomeCurtoDaFatura, nomeDaFatura } from "@/components/contas-cartoes/faturas";
import { FaturaParaPagar, PagarFaturaDialogo } from "@/components/contas-cartoes/PagarFaturaDialogo";
import { EtiquetaSituacao } from "@/components/lancamentos/EtiquetaSituacao";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarDiaEMes, formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import {
  buscarResumoContasCartoes,
  cadastrarCartao,
  cadastrarConta,
  deletarCartao,
  deletarConta,
  editarCartao,
  editarConta,
} from "@/services/api/contas-cartoes";
import { desfazerEfetivacao, efetivarLancamentos } from "@/services/api/lancamentos";
import { ApiError } from "@/types/api";
import {
  CartaoComFaturas,
  CartaoItem,
  CartaoPayload,
  ContaItem,
  ContaPayload,
  ResumoContasCartoes,
  TIPO_CARTAO,
} from "@/types/contas-cartoes";

const FATURAS_SEGUINTES = 3;

interface Aviso {
  texto: string;
  desfazer?: string[];
}

interface Exclusao {
  tipo: "conta" | "cartao";
  id: string;
  nome: string;
  usos: number;
}

export function ContasCartoesManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const [resumo, setResumo] = useState<ResumoContasCartoes | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [formConta, setFormConta] = useState<{ conta: ContaItem | null } | null>(null);
  const [formCartao, setFormCartao] = useState<{ cartao: CartaoItem | null } | null>(null);
  const [paraPagar, setParaPagar] = useState<FaturaParaPagar | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Exclusao | null>(null);

  const carregar = useCallback(async () => {
    if (!token) {
      return;
    }

    try {
      setResumo((await buscarResumoContasCartoes(token)).dados ?? null);
      setErroAoCarregar("");
    } catch (error) {
      setErroAoCarregar(mensagemDeErro(error, "Confira sua conexão e tente de novo."));
    }
  }, [token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function concluir(novo: Aviso) {
    setErro("");
    setAviso(novo);
    await carregar();
  }

  async function salvarConta(payload: ContaPayload) {
    if (!usuarioId || !token) {
      return;
    }

    const conta = formConta?.conta;
    await (conta
      ? editarConta(usuarioId, conta.id, { ...payload, usuarioId }, token)
      : cadastrarConta({ ...payload, usuarioId }, token));
    await concluir({ texto: `${payload.nomeConta}: conta ${conta ? "atualizada" : "cadastrada"}.` });
  }

  async function salvarCartao(payload: CartaoPayload) {
    if (!usuarioId || !token) {
      return;
    }

    const cartao = formCartao?.cartao;
    await (cartao
      ? editarCartao(usuarioId, cartao.id, { ...payload, usuarioId }, token)
      : cadastrarCartao({ ...payload, usuarioId }, token));
    await concluir({ texto: `${payload.nomeCartao}: cartão ${cartao ? "atualizado" : "cadastrado"}.` });
  }

  async function pagar({ cartao, fatura }: FaturaParaPagar, contaId: string | null, usarSempre: boolean) {
    if (!usuarioId || !token) {
      return;
    }

    // A conta é salva antes: se isso falhar, nenhum pagamento foi registrado.
    if (usarSempre) {
      await editarCartao(usuarioId, cartao.id, { ...cartao, contaPagamentoId: contaId, usuarioId }, token);
    }

    await efetivarLancamentos({ lancamentoIds: fatura.lancamentoIds, contaId, semConta: !contaId }, token);
    setParaPagar(null);
    await concluir({
      texto: `${cartao.nomeCartao}: ${nomeDaFatura(fatura.dataVencimento).toLowerCase()} registrada como paga.`,
      desfazer: fatura.lancamentoIds,
    });
  }

  async function executar(acao: (usuario: string, chave: string) => Promise<unknown>, texto: string, falha: string) {
    if (!usuarioId || !token || ocupado) {
      return;
    }

    try {
      setOcupado(true);
      await acao(usuarioId, token);
      await concluir({ texto });
    } catch (error) {
      setErro(mensagemDeErro(error, falha));
    } finally {
      setOcupado(false);
    }
  }

  function desfazer(ids: string[]) {
    return executar(
      (_, chave) => desfazerEfetivacao(ids, chave),
      "Pagamento desfeito. A fatura voltou para pendente.",
      "Não foi possível desfazer o pagamento."
    );
  }

  function excluir({ tipo, id, nome }: Exclusao) {
    const deletar = tipo === "conta" ? deletarConta : deletarCartao;
    return executar(
      (usuario, chave) => deletar(usuario, id, chave),
      `${nome}: ${tipo === "conta" ? "conta excluída" : "cartão excluído"}.`,
      "Não foi possível excluir. Tente de novo."
    );
  }

  const contas = resumo?.contas.map(({ conta }) => conta) ?? [];
  const nomesDasContas = new Map(contas.map((conta) => [conta.id, conta.nomeConta]));
  const cartoesDaConta =
    paraExcluir?.tipo === "conta"
      ? resumo?.cartoes.filter(({ cartao }) => cartao.contaPagamentoId === paraExcluir.id).length ?? 0
      : 0;
  const vazio = resumo && resumo.contas.length === 0 && resumo.cartoes.length === 0;
  const novaConta = () => setFormConta({ conta: null });
  const novoCartao = () => setFormCartao({ cartao: null });

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] gap-4 md:gap-5">
        <h1 className="text-[32px] font-bold leading-9">Contas e cartões</h1>

        {erro ? (
          <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <span className="min-w-0 break-words">{erro}</span>
          </p>
        ) : null}

        {erroAoCarregar ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">
                {resumo ? "Não foi possível atualizar suas contas e cartões" : "Não foi possível carregar suas contas e cartões"}
              </p>
              <p className="break-words">{erroAoCarregar}</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        {!resumo ? (
          erroAoCarregar ? null : <Carregando />
        ) : vazio ? (
          <section className="grid justify-items-center gap-3 rounded-xl border bg-card px-6 py-14 text-center">
            <h2 className="text-[22px] font-semibold leading-7">Comece pela conta que você mais usa</h2>
            <p className="max-w-[52ch] text-muted-foreground">
              Com ela cadastrada, cada pagamento ou recebimento atualiza o saldo. Se preferir, cadastre só os cartões para
              acompanhar as faturas.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button className="h-11 gap-2 font-semibold" onClick={novaConta}>
                <Plus className="h-5 w-5" aria-hidden />
                Nova conta
              </Button>
              <Button variant="outline" className="h-11 gap-2 font-semibold" onClick={novoCartao}>
                <Plus className="h-5 w-5" aria-hidden />
                Novo cartão
              </Button>
            </div>
          </section>
        ) : (
          <>
            <section aria-label="Resumo" className="painel-profundo flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
              <div className="min-w-0">
                <p className="text-sobre-profundo-suave">Saldo nas contas</p>
                <p className="break-words font-titulo text-[40px] font-bold leading-[44px] tabular-nums sm:text-[56px] sm:leading-[60px]">
                  {formatarReais(resumo.saldoContas)}
                </p>
              </div>
              <dl className="flex flex-wrap gap-x-10 gap-y-3">
                {[
                  { nome: "Investido", valor: resumo.totalInvestido },
                  { nome: "Faturas em aberto", valor: resumo.faturasEmAberto },
                ].map(({ nome, valor }) => (
                  <div key={nome}>
                    <dt className="text-sm text-sobre-profundo-suave">{nome}</dt>
                    <dd className="font-titulo text-[22px] font-semibold leading-7 tabular-nums">{formatarReais(valor)}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-2">
              <Secao titulo="Contas" acao="Nova conta" aoAdicionar={novaConta} vazio="Nenhuma conta cadastrada. Os cartões funcionam mesmo assim.">
                {resumo.contas.map(({ conta, quantidadeLancamentos }) => (
                  <li key={conta.id} className="flex items-start gap-3 border-t py-4 pl-4 pr-1 md:pl-6 md:pr-3">
                    <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3 gap-y-1">
                      <div className="min-w-0">
                        <h3 className="break-words font-sans text-base font-semibold">{conta.nomeConta}</h3>
                        <p className="break-words text-sm text-muted-foreground">
                          {[tiposDeConta[conta.tipo], conta.instituicao].filter(Boolean).join(", ")}
                        </p>
                      </div>
                      <div className="ml-auto text-right tabular-nums">
                        <p className={cn("font-titulo text-xl font-semibold leading-6", conta.saldo < 0 && "text-saida")}>
                          {formatarReais(conta.saldo)}
                        </p>
                        {conta.saldoInvestimento > 0 ? (
                          <p className="text-sm text-muted-foreground">
                            Mais {formatarReais(conta.saldoInvestimento)} investidos
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <MenuDeAcoes
                      nome={conta.nomeConta}
                      lancamentos={`/lancamentos?conta=${conta.id}`}
                      aoEditar={() => setFormConta({ conta })}
                      aoExcluir={() =>
                        setParaExcluir({ tipo: "conta", id: conta.id, nome: conta.nomeConta, usos: quantidadeLancamentos })
                      }
                    />
                  </li>
                ))}
              </Secao>

              <Secao titulo="Cartões" acao="Novo cartão" aoAdicionar={novoCartao} vazio="Nenhum cartão cadastrado.">
                {resumo.cartoes.map((item) => (
                  <ItemCartao
                    key={item.cartao.id}
                    item={item}
                    contaQuePaga={nomesDasContas.get(item.cartao.contaPagamentoId ?? "")}
                    aoPagar={setParaPagar}
                    menu={
                      <MenuDeAcoes
                        nome={item.cartao.nomeCartao}
                        lancamentos={`/lancamentos?cartao=${item.cartao.id}`}
                        aoEditar={() => setFormCartao({ cartao: item.cartao })}
                        aoExcluir={() =>
                          setParaExcluir({
                            tipo: "cartao",
                            id: item.cartao.id,
                            nome: item.cartao.nomeCartao,
                            usos: item.quantidadeLancamentos,
                          })
                        }
                      />
                    }
                  />
                ))}
              </Secao>
            </div>
          </>
        )}
      </div>

      <ContaModal
        aberto={Boolean(formConta)}
        aoMudarAberto={(aberto) => !aberto && setFormConta(null)}
        conta={formConta?.conta ?? null}
        aoSalvar={salvarConta}
      />
      <CartaoModal
        aberto={Boolean(formCartao)}
        aoMudarAberto={(aberto) => !aberto && setFormCartao(null)}
        cartao={formCartao?.cartao ?? null}
        contas={contas}
        aoSalvar={salvarCartao}
      />
      <PagarFaturaDialogo alvo={paraPagar} contas={contas} aoFechar={() => setParaPagar(null)} aoPagar={pagar} />
      <ConfirmarExclusao
        alvo={paraExcluir}
        cartoesDaConta={cartoesDaConta}
        aoFechar={() => setParaExcluir(null)}
        aoExcluir={excluir}
      />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={aviso?.desfazer ? () => void desfazer(aviso.desfazer!) : undefined}
        ocupado={ocupado}
      />
    </main>
  );
}

function Secao({
  titulo,
  acao,
  aoAdicionar,
  vazio,
  children,
}: {
  titulo: string;
  acao: string;
  aoAdicionar: () => void;
  vazio: string;
  children: ReactNode[];
}) {
  return (
    <section aria-label={titulo} className="rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 py-3 pl-4 pr-2 md:pl-6 md:pr-3">
        <h2 className="text-lg font-semibold leading-6">{titulo}</h2>
        <Button variant="ghost" className="h-11 gap-2 px-3 text-[15px] font-semibold text-primary" onClick={aoAdicionar}>
          <Plus className="h-5 w-5" aria-hidden />
          {acao}
        </Button>
      </div>
      {children.length > 0 ? (
        <ul>{children}</ul>
      ) : (
        <p className="border-t px-4 py-6 text-muted-foreground md:px-6">{vazio}</p>
      )}
    </section>
  );
}

function ItemCartao({
  item: { cartao, faturas },
  contaQuePaga,
  aoPagar,
  menu,
}: {
  item: CartaoComFaturas;
  contaQuePaga?: string;
  aoPagar: (alvo: FaturaParaPagar) => void;
  menu: ReactNode;
}) {
  const credito = cartao.tipo === TIPO_CARTAO.credito;
  const [atual, ...demais] = faturas;
  const seguintes = demais.slice(0, FATURAS_SEGUINTES);
  const restantes = demais.length - seguintes.length;
  const detalhe = credito
    ? cartao.diaFechamento && cartao.diaVencimento
      ? `Fecha no dia ${cartao.diaFechamento} e vence no dia ${cartao.diaVencimento}`
      : ""
    : contaQuePaga
      ? `Compras saem de ${contaQuePaga}`
      : "";

  return (
    <li className="border-t py-4 pl-4 pr-1 md:pl-6 md:pr-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-sans text-base font-semibold">{cartao.nomeCartao}</h3>
          <p className="break-words text-sm text-muted-foreground">
            {[credito ? "Crédito" : "Débito", cartao.bandeira, cartao.ultimos4Digitos && `final ${cartao.ultimos4Digitos}`]
              .filter(Boolean)
              .join(", ")}
          </p>
          {detalhe ? <p className="break-words text-sm text-muted-foreground">{detalhe}</p> : null}
          {credito && contaQuePaga ? (
            <p className="break-words text-sm text-muted-foreground">Fatura paga com {contaQuePaga}</p>
          ) : null}
          {credito && !atual ? <p className="mt-2 text-sm">Nenhuma compra em aberto</p> : null}
        </div>
        {menu}
      </div>

      {atual ? (
        <div className="mr-3 mt-3 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-md bg-muted px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{nomeDaFatura(atual.dataVencimento)}</p>
              <p className="font-titulo text-[22px] font-semibold leading-7 tabular-nums">{formatarReais(atual.valor)}</p>
              <p className={cn("text-sm", atual.atrasada ? "font-semibold text-saida" : "text-muted-foreground")}>
                {atual.atrasada ? "Venceu" : "Vence"} em {formatarDiaEMes(atual.dataVencimento)}
              </p>
            </div>
            {atual.fechada ? (
              <Button
                className="h-11 flex-1 px-4 text-[15px] font-semibold sm:flex-none"
                aria-label={`Pagar fatura de ${cartao.nomeCartao}`}
                onClick={() => aoPagar({ cartao, fatura: atual })}
              >
                Pagar fatura
              </Button>
            ) : (
              <EtiquetaSituacao situacao="pendente">Em formação</EtiquetaSituacao>
            )}
          </div>
          {seguintes.length > 0 ? (
            <dl className="flex flex-wrap gap-x-8 gap-y-2 pl-4">
              {seguintes.map((fatura) => (
                <div key={fatura.dataVencimento}>
                  <dt className="text-sm text-muted-foreground">{nomeCurtoDaFatura(fatura, faturas)}</dt>
                  <dd className="text-[15px] font-semibold tabular-nums">{formatarReais(fatura.valor)}</dd>
                </div>
              ))}
              {restantes > 0 ? (
                <div className="self-end text-sm text-muted-foreground">
                  e mais {restantes} {restantes === 1 ? "fatura" : "faturas"}
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function MenuDeAcoes({
  nome,
  lancamentos,
  aoEditar,
  aoExcluir,
}: {
  nome: string;
  lancamentos: string;
  aoEditar: () => void;
  aoExcluir: () => void;
}) {
  const estiloItem = "min-h-11 gap-3 px-3 text-[15px] [&>svg]:h-[18px] [&>svg]:w-[18px]";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="-mt-2 h-11 w-11 shrink-0" aria-label={`Mais ações de ${nome}`}>
          <EllipsisVertical className="h-5 w-5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem asChild className={estiloItem}>
          <Link href={lancamentos}>
            <List aria-hidden />
            Ver lançamentos
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem className={estiloItem} onSelect={aoEditar}>
          <Pencil aria-hidden />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem className={cn(estiloItem, "text-destructive focus:text-destructive")} onSelect={aoExcluir}>
          <Trash2 aria-hidden />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConfirmarExclusao({
  alvo,
  cartoesDaConta,
  aoFechar,
  aoExcluir,
}: {
  alvo: Exclusao | null;
  cartoesDaConta: number;
  aoFechar: () => void;
  aoExcluir: (alvo: Exclusao) => void;
}) {
  const esta = alvo?.tipo === "conta" ? "esta conta" : "este cartão";
  const emUso = Boolean(alvo?.usos);
  const consequencia =
    cartoesDaConta === 0
      ? ""
      : cartoesDaConta === 1
        ? " O cartão ligado a ela fica sem conta que paga."
        : ` Os ${cartoesDaConta} cartões ligados a ela ficam sem conta que paga.`;

  return (
    <AlertDialog open={Boolean(alvo)} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{emUso ? `Não dá para excluir ${alvo?.nome}` : `Excluir ${alvo?.nome}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {alvo?.usos === 1
              ? `1 lançamento usa ${esta}. Mude ou exclua esse lançamento antes.`
              : emUso
                ? `${alvo?.usos} lançamentos usam ${esta}. Mude ou exclua esses lançamentos antes.`
                : `Nenhum lançamento usa ${esta}.${consequencia} Não é possível desfazer.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{emUso ? "Fechar" : "Manter"}</AlertDialogCancel>
          {emUso ? (
            <AlertDialogAction asChild>
              <Link href={`/lancamentos?${alvo?.tipo}=${alvo?.id}&desde=2000-01-01`}>Ver lançamentos</Link>
            </AlertDialogAction>
          ) : (
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => alvo && aoExcluir(alvo)}
            >
              Excluir
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid gap-2">
        <p role="status" className="text-sobre-profundo-suave">
          Carregando contas e cartões…
        </p>
        <Skeleton className="h-[52px] w-64 max-w-full bg-white/15" />
      </div>
      <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-2">
        {["Contas", "Cartões"].map((titulo) => (
          <div key={titulo} aria-hidden className="rounded-xl border bg-card">
            <p className="px-4 py-6 font-titulo text-lg font-semibold leading-6 md:px-6">{titulo}</p>
            {[60, 45].map((largura) => (
              <div key={largura} className="grid gap-2.5 border-t px-4 py-5 md:px-6">
                <Skeleton className="h-5" style={{ width: `${largura}%` }} />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function mensagemDeErro(error: unknown, padrao: string) {
  return error instanceof ApiError ? error.message : padrao;
}
