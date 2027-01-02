"use client";

import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Download,
  Ellipsis,
  FileDown,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";

import { EditarLancamentoModal } from "@/components/lancamentos/EditarLancamentoModal";
import {
  ConsultaLancamentos,
  converterParaBusca,
  criarConsultaInicial,
  FiltrosLancamentos,
  limparFiltros,
  listarFiltrosEmUso,
  mudarMes,
  nomeDoMes,
  temPeriodoDeVencimento,
} from "@/components/lancamentos/filtros";
import { GerenciarParcelamentoModal } from "@/components/lancamentos/GerenciarParcelamentoModal";
import { ListaLancamentos } from "@/components/lancamentos/ListaLancamentos";
import { NovoLancamentoModal } from "@/components/lancamentos/NovoLancamentoModal";
import { PainelFiltros } from "@/components/lancamentos/PainelFiltros";
import { AlvoEfetivacao, useEfetivacao } from "@/components/lancamentos/useEfetivacao";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { buscarCategorias } from "@/services/api/categories";
import { buscarCartoes, buscarContas } from "@/services/api/finance";
import {
  baixarModeloImportacaoLancamentosExcel,
  buscarLancamentos,
  deletarLancamento,
  exportarLancamentosExcel,
  importarLancamentosExcel,
} from "@/services/api/lancamentos";
import { ApiError } from "@/types/api";
import { CategoriaResumo } from "@/types/categories";
import { CartaoResumo, ContaResumo } from "@/types/finance";
import { LancamentoResumo, RespostaLancamentos } from "@/types/lancamentos";

const ESPERA_DIGITACAO_MS = 300;
const DURACAO_AVISO_MS = 8000;
const TAMANHOS_DE_PAGINA = [10, 20, 50, 100];

interface Aviso {
  texto: string;
  desfazer?: AlvoEfetivacao;
}

export function LancamentosManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const requisicaoAtual = useRef(0);
  const espera = useRef(0);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [consulta, setConsulta] = useState<ConsultaLancamentos>(criarConsultaInicial);
  const [resultado, setResultado] = useState<RespostaLancamentos | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroDaLista, setErroDaLista] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [categorias, setCategorias] = useState<CategoriaResumo[]>([]);
  const [contas, setContas] = useState<ContaResumo[]>([]);
  const [cartoes, setCartoes] = useState<CartaoResumo[]>([]);
  const [painelAberto, setPainelAberto] = useState(false);
  const [arquivoEmAndamento, setArquivoEmAndamento] = useState(false);
  const [emEdicao, setEmEdicao] = useState<string | null>(null);
  const [parcelamento, setParcelamento] = useState<string | null>(null);
  const [paraExcluir, setParaExcluir] = useState<LancamentoResumo | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    const requisicao = ++requisicaoAtual.current;
    setCarregando(true);

    try {
      const { dados } = await buscarLancamentos(usuarioId, token, converterParaBusca(consulta));

      if (requisicao !== requisicaoAtual.current) {
        return;
      }

      if (dados && dados.itens.length === 0 && consulta.pagina > dados.totalPaginas) {
        setConsulta((atual) => ({ ...atual, pagina: dados.totalPaginas }));
        return;
      }

      setResultado(dados);
      setErroDaLista("");
    } catch (error) {
      if (requisicao === requisicaoAtual.current) {
        setErroDaLista(mensagemDeErro(error, "Confira sua conexão e tente de novo."));
      }
    } finally {
      if (requisicao === requisicaoAtual.current) {
        setCarregando(false);
      }
    }
  }, [consulta, token, usuarioId]);

  useEffect(() => {
    requisicaoAtual.current++;
    setCarregando(true);
    const temporizador = setTimeout(carregar, espera.current);
    espera.current = 0;
    return () => clearTimeout(temporizador);
  }, [carregar]);

  useEffect(() => {
    if (!usuarioId || !token) {
      return;
    }

    let ativo = true;
    const semDados = { dados: [] };

    Promise.all([
      buscarCategorias(usuarioId, token).catch(() => semDados),
      buscarContas(usuarioId, token).catch(() => semDados),
      buscarCartoes(usuarioId, token).catch(() => semDados),
    ]).then(([respostaCategorias, respostaContas, respostaCartoes]) => {
      if (ativo) {
        setCategorias(respostaCategorias.dados ?? []);
        setContas(respostaContas.dados ?? []);
        setCartoes(respostaCartoes.dados ?? []);
      }
    });

    return () => {
      ativo = false;
    };
  }, [token, usuarioId]);

  useEffect(() => {
    if (!aviso) {
      return;
    }

    const temporizador = setTimeout(() => setAviso(null), DURACAO_AVISO_MS);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const efetivacao = useEfetivacao(async (alvo, desfeito) => {
    setAviso(
      desfeito
        ? { texto: `${alvo.descricao} voltou para pendente.` }
        : { texto: `${alvo.descricao}: ${alvo.receita ? "recebimento" : "pagamento"} registrado.`, desfazer: alvo }
    );
    await carregar();
  });

  const opcoes = useMemo(() => {
    const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
    return {
      categorias: categorias.map((item) => ({ valor: item.id, nome: item.nomeCategoria })).sort(porNome),
      contas: contas.map((item) => ({ valor: `conta:${item.id}`, nome: item.nomeConta })).sort(porNome),
      cartoes: cartoes.map((item) => ({ valor: `cartao:${item.id}`, nome: item.nomeCartao })).sort(porNome),
    };
  }, [cartoes, categorias, contas]);

  const nomesDeOrigem = useMemo(
    () =>
      new Map([
        ...contas.map((item) => [item.id, item.nomeConta] as const),
        ...cartoes.map((item) => [item.id, item.nomeCartao] as const),
      ]),
    [cartoes, contas]
  );

  const { filtros } = consulta;
  const filtrosEmUso = listarFiltrosEmUso(filtros, opcoes.categorias, [...opcoes.contas, ...opcoes.cartoes]);
  const temFiltro = filtrosEmUso.length > 0 || Boolean(filtros.busca.trim());
  const lancamentos = resultado?.itens ?? [];
  const totalItens = resultado?.totalItens ?? 0;
  const quantidade = `${totalItens} ${totalItens === 1 ? "lançamento" : "lançamentos"}`;
  const erroDeAcao = erro || efetivacao.erro;

  function mudarFiltros(mudanca: Partial<FiltrosLancamentos>, esperaMs = 0) {
    espera.current = esperaMs;
    setConsulta((atual) => ({ ...atual, filtros: { ...atual.filtros, ...mudanca }, pagina: 1 }));
  }

  function ordenar(ordem: Pick<ConsultaLancamentos, "ordenarPor" | "direcao">) {
    setConsulta((atual) => ({ ...atual, ...ordem, pagina: 1 }));
  }

  function limpar() {
    mudarFiltros(limparFiltros(filtros));
  }

  async function concluir(texto: string) {
    setErro("");
    setAviso({ texto });
    await carregar();
  }

  function criarAlvo(lancamento: LancamentoResumo): AlvoEfetivacao {
    return {
      lancamentoIds: [lancamento.id],
      descricao: lancamento.descricao,
      valor: lancamento.valor,
      receita: lancamento.tipo === 1,
      contaId: lancamento.contaId,
    };
  }

  function efetivar(lancamento: LancamentoResumo) {
    setErro("");
    void efetivacao.efetivar(criarAlvo(lancamento));
  }

  function desfazer(alvo: AlvoEfetivacao) {
    setErro("");
    void efetivacao.desfazer(alvo);
  }

  async function confirmarExclusao() {
    if (!usuarioId || !token || !paraExcluir) {
      return;
    }

    try {
      setExcluindo(true);
      await deletarLancamento(usuarioId, paraExcluir.id, token);
      await concluir(`${paraExcluir.descricao} foi excluído.`);
    } catch (error) {
      setErro(mensagemDeErro(error, "Não foi possível excluir o lançamento."));
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  async function trabalharComArquivo(acao: (usuarioId: string, token: string) => Promise<void>, mensagem: string) {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setArquivoEmAndamento(true);
      setErro("");
      await acao(usuarioId, token);
    } catch (error) {
      setErro(mensagemDeErro(error, mensagem));
    } finally {
      setArquivoEmAndamento(false);
    }
  }

  function exportar() {
    return trabalharComArquivo(async (usuario, chave) => {
      baixar(await exportarLancamentosExcel(usuario, chave, converterParaBusca(consulta)), "lancamentos.xlsx");
      setAviso({ texto: "Planilha exportada com os filtros em uso." });
    }, "Não foi possível exportar os lançamentos.");
  }

  function baixarModelo() {
    return trabalharComArquivo(async (usuario, chave) => {
      baixar(await baixarModeloImportacaoLancamentosExcel(usuario, chave), "modelo-importacao-lancamentos.xlsx");
      setAviso({ texto: "Modelo de importação baixado." });
    }, "Não foi possível baixar o modelo.");
  }

  function importar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";

    if (!arquivo) {
      return;
    }

    return trabalharComArquivo(async (usuario, chave) => {
      const { dados } = await importarLancamentosExcel(usuario, arquivo, chave);
      const erros = dados?.erros ?? [];
      await concluir(`${dados?.totalImportados ?? 0} de ${dados?.totalLinhas ?? 0} linhas importadas.`);

      if (erros.length > 0) {
        const detalhes = erros
          .slice(0, 5)
          .map(({ linha, mensagem }) => `${linha > 0 ? `Linha ${linha}` : "Importação"}: ${mensagem}`);
        const restante = erros.length > detalhes.length ? ` Mais ${erros.length - detalhes.length} erro(s).` : "";
        setErro(`${detalhes.join(" ")}${restante}`);
      }
    }, "Não foi possível importar a planilha.");
  }

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] gap-4 md:gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-9">Lançamentos</h1>
          <div className="flex w-full gap-2 md:w-auto md:gap-3">
            <NovoLancamentoModal
              onCreated={() => concluir("Lançamento cadastrado.")}
              gatilho={
                <Button className="h-11 flex-1 gap-2 px-4 text-[15px] font-semibold">
                  <Plus className="h-5 w-5" aria-hidden />
                  Novo lançamento
                </Button>
              }
            />
            <NovoLancamentoModal
              porTexto
              onCreated={() => concluir("Lançamento cadastrado.")}
              gatilho={
                <Button
                  variant="outline"
                  className="h-11 gap-2 bg-card px-3 text-[15px] font-semibold md:px-4"
                  aria-label="Lançar por texto"
                >
                  <MessageSquareText className="h-5 w-5" aria-hidden />
                  <span className="hidden md:inline">Lançar por texto</span>
                </Button>
              }
            />
            <input
              ref={arquivoRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              aria-label="Planilha para importar"
              onChange={importar}
            />
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 bg-card"
                  aria-label="Importar, exportar e atualizar"
                  disabled={arquivoEmAndamento}
                >
                  {arquivoEmAndamento ? (
                    <RefreshCw className="h-5 w-5 motion-safe:animate-spin" aria-hidden />
                  ) : (
                    <Ellipsis className="h-5 w-5" aria-hidden />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                {[
                  { nome: "Importar planilha", Icone: Upload, acao: () => arquivoRef.current?.click() },
                  { nome: "Baixar modelo", Icone: FileDown, acao: baixarModelo },
                  { nome: "Exportar para Excel", Icone: Download, acao: exportar, inativo: totalItens === 0 },
                  { nome: "Atualizar lista", Icone: RefreshCw, acao: carregar },
                ].map(({ nome, Icone, acao, inativo }) => (
                  <DropdownMenuItem
                    key={nome}
                    className="min-h-11 gap-3 px-3 text-[15px]"
                    disabled={inativo}
                    onSelect={() => void acao()}
                  >
                    <Icone className="h-[18px] w-[18px]" aria-hidden />
                    {nome}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {erroDeAcao ? (
          <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <span className="min-w-0 break-words">{erroDeAcao}</span>
          </p>
        ) : null}

        <section aria-label="Lista de lançamentos" aria-busy={carregando} className="rounded-xl border bg-card">
          <div className="grid gap-3 px-4 py-3 md:px-5 md:py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex w-full items-center justify-between md:w-auto">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label="Mês anterior"
                  onClick={() => mudarFiltros(mudarMes(filtros, -1))}
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden />
                </Button>
                <h2 aria-live="polite" className="min-w-[172px] text-center text-lg font-semibold leading-6">
                  {temPeriodoDeVencimento(filtros) ? "Datas escolhidas" : nomeDoMes(filtros.mes)}
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label="Próximo mês"
                  onClick={() => mudarFiltros(mudarMes(filtros, 1))}
                >
                  <ChevronRight className="h-5 w-5" aria-hidden />
                </Button>
              </div>

              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  aria-label="Buscar pela descrição"
                  placeholder="Buscar"
                  className="h-11 pl-10 text-[15px]"
                  value={filtros.busca}
                  onChange={(evento) => mudarFiltros({ busca: evento.target.value }, ESPERA_DIGITACAO_MS)}
                />
              </div>

              <Button
                variant="outline"
                className="h-11 gap-2 bg-card px-4 text-[15px] font-semibold"
                onClick={() => setPainelAberto(true)}
              >
                <SlidersHorizontal className="h-5 w-5" aria-hidden />
                {filtrosEmUso.length > 0 ? `Filtros (${filtrosEmUso.length})` : "Filtros"}
              </Button>
            </div>

            {temFiltro ? (
              <div className="flex flex-wrap items-center gap-2">
                {filtrosEmUso.map(({ nome, remover }) => (
                  <button
                    key={Object.keys(remover).join()}
                    type="button"
                    aria-label={`Tirar filtro ${nome}`}
                    className="inline-flex min-h-9 items-center gap-2 rounded-full bg-marca-suave pl-3.5 pr-2.5 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => mudarFiltros(remover)}
                  >
                    {nome}
                    <X className="h-4 w-4 shrink-0" aria-hidden />
                  </button>
                ))}
                <Button variant="ghost" className="px-2 font-semibold text-primary" onClick={limpar}>
                  Limpar
                </Button>
              </div>
            ) : null}
          </div>

          {erroDaLista ? (
            <div role="alert" className="mx-4 mb-4 flex gap-3 rounded-md bg-saida-suave p-4 md:mx-5 md:mb-5">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold">Não foi possível carregar os lançamentos</p>
                <p className="break-words">{erroDaLista}</p>
                <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Tentar de novo
                </Button>
              </div>
            </div>
          ) : !resultado ? (
            <ListaCarregando />
          ) : (
            <div className={cn("transition-opacity", carregando && "opacity-60")}>
              <div className="grid grid-cols-3 items-baseline gap-x-3 gap-y-0.5 border-t px-4 py-3 text-sm md:flex md:gap-x-7 md:px-5">
                <p role="status" className="col-span-3 mr-auto font-semibold">
                  {quantidade}
                </p>
                <dl className="contents">
                  {[
                    { nome: "Receitas", valor: resultado.totais.receitas },
                    { nome: "Despesas", valor: resultado.totais.despesas },
                    { nome: "Diferença", valor: resultado.totais.diferenca },
                  ].map(({ nome, valor }) => (
                    <div key={nome} className="min-w-0 md:flex md:gap-2">
                      <dt className="text-muted-foreground">{nome}</dt>
                      <dd className="break-words font-semibold tabular-nums">{formatarReais(valor)}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {lancamentos.length === 0 ? (
                <div className="grid justify-items-center gap-2 border-t px-6 py-10 text-center">
                  <h3 className="text-lg font-semibold">
                    {temFiltro ? "Nenhum lançamento com esses filtros" : "Nenhum lançamento neste mês"}
                  </h3>
                  <p className="max-w-[44ch] text-muted-foreground">
                    {temFiltro
                      ? "Nada corresponde à sua busca neste período. Tire um filtro ou veja outro mês."
                      : "Registre uma receita ou despesa, ou use as setas para ver outro mês."}
                  </p>
                  {temFiltro ? (
                    <Button variant="outline" className="mt-2 h-11 font-semibold" onClick={limpar}>
                      Limpar filtros
                    </Button>
                  ) : null}
                </div>
              ) : (
                <>
                  <ListaLancamentos
                    lancamentos={lancamentos}
                    nomesDeOrigem={nomesDeOrigem}
                    consulta={consulta}
                    aoOrdenar={ordenar}
                    emAndamento={efetivacao.emAndamento}
                    aoEfetivar={efetivar}
                    aoDesfazer={(lancamento) => desfazer(criarAlvo(lancamento))}
                    aoEditar={(lancamento) => setEmEdicao(lancamento.id)}
                    aoVerParcelas={(lancamento) => setParcelamento(lancamento.grupoParcelamentoId)}
                    aoExcluir={setParaExcluir}
                  />
                  <Paginacao
                    primeiro={(resultado.paginaAtual - 1) * resultado.tamanhoPagina + 1}
                    quantidade={lancamentos.length}
                    total={totalItens}
                    pagina={resultado.paginaAtual}
                    totalPaginas={resultado.totalPaginas}
                    tamanhoPagina={consulta.tamanhoPagina}
                    aoMudarPagina={(pagina) => setConsulta((atual) => ({ ...atual, pagina }))}
                    aoMudarTamanho={(tamanhoPagina) =>
                      setConsulta((atual) => ({ ...atual, tamanhoPagina, pagina: 1 }))
                    }
                  />
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <PainelFiltros
        aberto={painelAberto}
        aoMudarAberto={setPainelAberto}
        consulta={consulta}
        {...opcoes}
        textoVer={carregando ? "Ver lançamentos" : totalItens > 0 ? `Ver ${quantidade}` : "Nenhum resultado"}
        aoMudarFiltros={mudarFiltros}
        aoOrdenar={ordenar}
        aoLimpar={limpar}
      />

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center">
        {aviso ? (
          <div className="pointer-events-auto flex min-w-0 items-center gap-4 rounded-md bg-profundo py-2.5 pl-5 pr-3 text-sobre-profundo shadow-lg">
            <span className="min-w-0 break-words">{aviso.texto}</span>
            {aviso.desfazer ? (
              <button
                type="button"
                className="min-h-10 rounded-md bg-white/15 px-3 font-semibold hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
                disabled={Boolean(efetivacao.emAndamento)}
                onClick={() => aviso.desfazer && desfazer(aviso.desfazer)}
              >
                Desfazer
              </button>
            ) : (
              <button
                type="button"
                aria-label="Fechar aviso"
                className="grid h-10 w-10 place-items-center rounded-md hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
                onClick={() => setAviso(null)}
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            )}
          </div>
        ) : null}
      </div>

      {usuarioId && token ? (
        <>
          <EditarLancamentoModal
            lancamentoId={emEdicao}
            open={Boolean(emEdicao)}
            onOpenChange={(aberto) => !aberto && setEmEdicao(null)}
            usuarioId={usuarioId}
            token={token}
            onSaved={() => concluir("Lançamento atualizado.")}
          />
          <GerenciarParcelamentoModal
            grupoParcelamentoId={parcelamento}
            open={Boolean(parcelamento)}
            onOpenChange={(aberto) => !aberto && setParcelamento(null)}
            usuarioId={usuarioId}
            token={token}
            onSaved={() => concluir("Parcelamento atualizado.")}
          />
        </>
      ) : null}

      <AlertDialog open={Boolean(paraExcluir)} onOpenChange={(aberto) => !aberto && setParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{paraExcluir?.descricao}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {paraExcluir
                ? `O lançamento de ${formatarReais(paraExcluir.valor)} será removido. Não é possível desfazer.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmarExclusao}
              disabled={excluindo}
            >
              {excluindo ? "Excluindo..." : "Excluir lançamento"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {efetivacao.dialogo}
    </main>
  );
}

function mensagemDeErro(error: unknown, padrao: string) {
  return error instanceof ApiError ? error.message : padrao;
}

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function ListaCarregando() {
  return (
    <div>
      <p role="status" className="border-t px-4 py-3 text-sm font-semibold md:px-5">
        Carregando lançamentos…
      </p>
      {[62, 48, 70, 55, 66, 50].map((largura) => (
        <div
          key={largura}
          className="grid grid-cols-[minmax(0,1fr)_90px] items-center gap-6 border-t px-4 py-5 md:grid-cols-[90px_minmax(0,1fr)_120px_110px] md:px-5"
        >
          <Skeleton className="hidden h-4 md:block" />
          <Skeleton className="h-4" style={{ width: `${largura}%` }} />
          <Skeleton className="hidden h-6 md:block" />
          <Skeleton className="h-4" />
        </div>
      ))}
    </div>
  );
}

interface PaginacaoProps {
  primeiro: number;
  quantidade: number;
  total: number;
  pagina: number;
  totalPaginas: number;
  tamanhoPagina: number;
  aoMudarPagina: (pagina: number) => void;
  aoMudarTamanho: (tamanho: number) => void;
}

function Paginacao(props: PaginacaoProps) {
  const { primeiro, quantidade, total, pagina, totalPaginas, tamanhoPagina, aoMudarPagina, aoMudarTamanho } = props;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm md:px-5">
      <p className="text-muted-foreground">
        Mostrando {primeiro} a {primeiro + quantidade - 1} de {total}
      </p>
      {totalPaginas > 1 ? (
        <nav aria-label="Páginas" className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11"
            aria-label="Página anterior"
            disabled={pagina <= 1}
            onClick={() => aoMudarPagina(pagina - 1)}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Button>
          <span className="tabular-nums">
            Página {pagina} de {totalPaginas}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11"
            aria-label="Próxima página"
            disabled={pagina >= totalPaginas}
            onClick={() => aoMudarPagina(pagina + 1)}
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </Button>
        </nav>
      ) : null}
      <div className="flex items-center gap-2.5">
        <label htmlFor="itens-por-pagina" className="text-muted-foreground">
          Itens por página
        </label>
        <Select value={String(tamanhoPagina)} onValueChange={(valor) => aoMudarTamanho(Number(valor))}>
          <SelectTrigger id="itens-por-pagina" className="h-11 w-[76px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TAMANHOS_DE_PAGINA.map((tamanho) => (
              <SelectItem key={tamanho} value={String(tamanho)}>
                {tamanho}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
