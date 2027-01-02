"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import { CircleAlert, Plus, RefreshCw } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { CompromissoPainel, TextosDoCompromisso } from "@/components/compromissos-financeiros/CompromissoPainel";
import { contar, haQuantoTempo, momento } from "@/components/compromissos-financeiros/datas";
import { CompromissoEmAndamento, CompromissoEncerrado } from "@/components/compromissos-financeiros/ItensCompromisso";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/auth-provider";
import {
  cadastrarCompromissoFinanceiro,
  cancelarCompromissoFinanceiro,
  concluirCompromissoFinanceiro,
  editarCompromissoFinanceiro,
  excluirCompromissoFinanceiro,
  listarCompromissosFinanceiros,
  restaurarCompromissoFinanceiro,
  retomarCompromissoFinanceiro,
} from "@/services/api/compromissos-financeiros";
import { ApiError, RetornoGenerico } from "@/types/api";
import { CompromissoFinanceiroItem, OrigemCompromissoFinanceiro, StatusCompromissoFinanceiro } from "@/types/compromissos-financeiros";

const ENCERRADOS_VISIVEIS = 5;

type Resposta = Promise<RetornoGenerico<CompromissoFinanceiroItem>>;

interface Aviso {
  texto: string;
  desfazer?: () => Promise<void>;
}

export function CompromissosFinanceirosManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id ?? "";
  const token = session?.token ?? "";
  const [compromissos, setCompromissos] = useState<CompromissoFinanceiroItem[] | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [painel, setPainel] = useState<{ aberto: boolean; compromisso: CompromissoFinanceiroItem | null }>({ aberto: false, compromisso: null });
  const [cancelando, setCancelando] = useState<CompromissoFinanceiroItem | null>(null);
  const [todosEncerrados, setTodosEncerrados] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar(false);
      setCompromissos((await listarCompromissosFinanceiros(usuarioId, token)).dados ?? []);
    } catch {
      setErroAoCarregar(true);
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /** Troca o item pela versão que a API devolveu, ou inclui se ele não estiver na lista. */
  async function guardar(resposta: Resposta) {
    const { dados } = await resposta;
    if (dados) {
      setCompromissos((atuais) => [...(atuais ?? []).filter(({ id }) => id !== dados.id), dados]);
    }
    return dados;
  }

  async function remover(id: string) {
    await excluirCompromissoFinanceiro(usuarioId, id, token);
    setCompromissos((atuais) => (atuais ?? []).filter((item) => item.id !== id));
  }

  /** Para ações fora do painel, que mostram o erro no topo da tela. */
  async function executar(acao: () => Promise<unknown>, falha: string, novo: Aviso | null) {
    if (ocupado) {
      return;
    }

    try {
      setErro("");
      setOcupado(true);
      await acao();
      setAviso(novo);
    } catch (error) {
      setAviso(null);
      setErro(error instanceof ApiError ? error.message : falha);
      window.scrollTo({ top: 0 });
    } finally {
      setOcupado(false);
    }
  }

  const retomar = async (id: string) => void (await guardar(retomarCompromissoFinanceiro(id, token)));

  const cumprir = ({ id }: CompromissoFinanceiroItem) =>
    executar(() => guardar(concluirCompromissoFinanceiro(usuarioId, id, token)), "Não foi possível marcar como cumprido.", {
      texto: "Compromisso cumprido.",
      desfazer: () => retomar(id),
    });

  const cancelar = ({ id }: CompromissoFinanceiroItem) =>
    executar(() => guardar(cancelarCompromissoFinanceiro(usuarioId, id, token)), "Não foi possível cancelar o compromisso.", {
      texto: "Compromisso cancelado.",
      desfazer: () => retomar(id),
    });

  const excluir = ({ id }: CompromissoFinanceiroItem) =>
    executar(() => remover(id), "Não foi possível excluir o compromisso.", {
      texto: "Compromisso excluído.",
      desfazer: async () => void (await guardar(restaurarCompromissoFinanceiro(id, token))),
    });

  function reabrir({ id, status, dataConclusao, dataCancelamento }: CompromissoFinanceiroItem) {
    const cumprido = status === StatusCompromissoFinanceiro.Concluido;
    const encerrar = cumprido ? concluirCompromissoFinanceiro : cancelarCompromissoFinanceiro;
    const data = (cumprido ? dataConclusao : dataCancelamento) ?? undefined;

    return executar(() => retomar(id), "Não foi possível retomar o compromisso.", {
      texto: "Compromisso retomado.",
      desfazer: async () => void (await guardar(encerrar(usuarioId, id, token, data))),
    });
  }

  async function salvar(textos: TextosDoCompromisso) {
    const anterior = painel.compromisso;
    if (anterior) {
      const editar = async ({ descricao, observacoes }: Pick<CompromissoFinanceiroItem, "descricao" | "observacoes">) =>
        void (await guardar(
          editarCompromissoFinanceiro(usuarioId, anterior.id, { descricao, observacoes, origem: anterior.origem }, token)
        ));
      await editar(textos);
      setAviso({ texto: "Compromisso atualizado.", desfazer: () => editar(anterior) });
    } else {
      const novo = await guardar(
        cadastrarCompromissoFinanceiro(usuarioId, { ...textos, origem: OrigemCompromissoFinanceiro.Manual }, token)
      );
      setAviso({ texto: "Compromisso registrado.", desfazer: novo ? () => remover(novo.id) : undefined });
    }
    setErro("");
  }

  const abrirNovo = () => setPainel({ aberto: true, compromisso: null });
  const abrirEdicao = (compromisso: CompromissoFinanceiroItem) => setPainel({ aberto: true, compromisso });

  const lista = compromissos ?? [];
  const emAndamento = lista
    .filter(({ status }) => status === StatusCompromissoFinanceiro.EmAndamento)
    .sort((a, b) => momento(a.dataCriacao) - momento(b.dataCriacao));
  const encerradoEm = (item: CompromissoFinanceiroItem) => momento(item.dataConclusao ?? item.dataCancelamento ?? item.dataCriacao);
  const encerrados = lista
    .filter(({ status }) => status !== StatusCompromissoFinanceiro.EmAndamento)
    .sort((a, b) => encerradoEm(b) - encerradoEm(a));
  const cumpridos = encerrados.filter(({ status }) => status === StatusCompromissoFinanceiro.Concluido).length;
  const desfazer = aviso?.desfazer;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-9">Compromissos financeiros</h1>
          {lista.length > 0 ? (
            <Button className="h-11 w-full gap-2 font-semibold sm:w-auto" onClick={abrirNovo}>
              <Plus className="h-5 w-5" aria-hidden />
              Novo compromisso
            </Button>
          ) : null}
        </div>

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
              <p className="font-semibold">Não foi possível carregar os compromissos</p>
              <p>Eles estão guardados. Confira a conexão e tente de novo.</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : !compromissos ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <section className="painel-profundo grid justify-items-start gap-5">
            <div>
              <h2 className="max-w-[28ch] text-2xl font-bold leading-[31px] sm:text-[30px] sm:leading-[38px]">
                Registre a primeira decisão sobre o seu dinheiro
              </h2>
              <p className="mt-1.5 max-w-[62ch] text-sobre-profundo-suave">
                Pode ser guardar um valor por mês ou evitar novas dívidas. O assistente financeiro também sugere compromissos nas
                análises.
              </p>
            </div>
            <Button className="h-11 gap-2 bg-white font-semibold text-[#07343c] hover:bg-white/90" onClick={abrirNovo}>
              <Plus className="h-5 w-5" aria-hidden />
              Novo compromisso
            </Button>
          </section>
        ) : (
          <>
            <Resumo emAndamento={emAndamento} cumpridos={cumpridos} />

            {emAndamento.length > 0 ? (
              <Secao titulo="Em andamento" descricao="O assistente financeiro leva estes compromissos em conta nas análises.">
                <ul className="grid grid-cols-1 gap-3">
                  {emAndamento.map((item) => (
                    <CompromissoEmAndamento
                      key={item.id}
                      compromisso={item}
                      ocupado={ocupado}
                      aoCumprir={() => cumprir(item)}
                      aoEditar={() => abrirEdicao(item)}
                      aoCancelar={() => setCancelando(item)}
                      aoExcluir={() => excluir(item)}
                    />
                  ))}
                </ul>
              </Secao>
            ) : null}

            {encerrados.length > 0 ? (
              <Secao titulo="Encerrados">
                <div className="rounded-xl border bg-card px-4 py-1 md:px-6">
                  <ul>
                    {(todosEncerrados ? encerrados : encerrados.slice(0, ENCERRADOS_VISIVEIS)).map((item) => (
                      <CompromissoEncerrado
                        key={item.id}
                        compromisso={item}
                        ocupado={ocupado}
                        aoRetomar={() => reabrir(item)}
                        aoEditar={() => abrirEdicao(item)}
                        aoExcluir={() => excluir(item)}
                      />
                    ))}
                  </ul>
                  {encerrados.length > ENCERRADOS_VISIVEIS ? (
                    <Button
                      variant="ghost"
                      className="mb-1 h-11 px-0 font-semibold text-primary hover:bg-transparent hover:underline"
                      aria-expanded={todosEncerrados}
                      onClick={() => setTodosEncerrados(!todosEncerrados)}
                    >
                      {todosEncerrados ? "Mostrar só os últimos" : `Ver todos os ${encerrados.length} encerrados`}
                    </Button>
                  ) : null}
                </div>
              </Secao>
            ) : null}
          </>
        )}
      </div>

      <CompromissoPainel
        aberto={painel.aberto}
        compromisso={painel.compromisso}
        aoFechar={() => setPainel((atual) => ({ ...atual, aberto: false }))}
        aoSalvar={salvar}
      />
      <ConfirmarCancelamento compromisso={cancelando} aoFechar={() => setCancelando(null)} aoCancelar={cancelar} aoExcluir={excluir} />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={desfazer ? () => executar(desfazer, "Não foi possível desfazer.", null) : undefined}
        ocupado={ocupado}
      />
    </main>
  );
}

function Resumo({ emAndamento, cumpridos }: { emAndamento: CompromissoFinanceiroItem[]; cumpridos: number }) {
  const [maisAntigo] = emAndamento;

  return (
    <section aria-label="Resumo" className="painel-profundo grid grid-cols-1 items-center gap-x-12 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="max-w-[26ch] text-balance font-titulo text-[26px] font-bold leading-[33px] sm:text-[34px] sm:leading-[42px]">
          {maisAntigo
            ? `Você tem ${contar(emAndamento.length, "compromisso", "compromissos")} em andamento`
            : "Nenhum compromisso em andamento"}
        </p>
        <p className="mt-1.5 line-clamp-3 max-w-[70ch] break-words text-sobre-profundo-suave">
          {!maisAntigo
            ? "Retome um dos encerrados ou registre uma nova decisão."
            : emAndamento.length === 1
              ? `Assumido ${haQuantoTempo(maisAntigo.dataCriacao)}.`
              : `O mais antigo foi assumido ${haQuantoTempo(maisAntigo.dataCriacao)}: “${maisAntigo.descricao}”`}
        </p>
      </div>
      <p className="border-t border-white/20 pt-4 md:border-l md:border-t-0 md:pl-8 md:pt-0">
        <b className="block font-titulo text-[34px] font-bold leading-10 tabular-nums">{cumpridos}</b>
        <span className="text-sobre-profundo-suave">{cumpridos === 1 ? "compromisso cumprido" : "compromissos cumpridos"}</span>
      </p>
    </section>
  );
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-3">
      <div>
        <h2 className="text-[22px] font-semibold leading-7">{titulo}</h2>
        {descricao ? <p className="text-muted-foreground">{descricao}</p> : null}
      </div>
      {children}
    </section>
  );
}

interface ConfirmarCancelamentoProps {
  compromisso: CompromissoFinanceiroItem | null;
  aoFechar: () => void;
  aoCancelar: (compromisso: CompromissoFinanceiroItem) => void;
  aoExcluir: (compromisso: CompromissoFinanceiroItem) => void;
}

function ConfirmarCancelamento({ compromisso, aoFechar, aoCancelar, aoExcluir }: ConfirmarCancelamentoProps) {
  return (
    <AlertDialog open={compromisso !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl bg-card">
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>Cancelar este compromisso?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="grid gap-3 text-base text-foreground">
              <p className="line-clamp-4 break-words">“{compromisso?.descricao}”</p>
              <p>Ele vai para os encerrados, e você pode retomar depois.</p>
              <p className="text-muted-foreground">
                Compromissos cancelados reduzem um pouco a nota de Saúde financeira. Se foi registrado por engano, prefira excluir.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:space-x-0">
          <AlertDialogCancel className="mt-0 h-11 font-semibold">Voltar</AlertDialogCancel>
          <AlertDialogAction
            className="h-11 border border-input bg-card font-semibold text-foreground hover:bg-muted"
            onClick={() => compromisso && aoExcluir(compromisso)}
          >
            Excluir
          </AlertDialogAction>
          <AlertDialogAction className="h-11 font-semibold" onClick={() => compromisso && aoCancelar(compromisso)}>
            Cancelar compromisso
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid grid-cols-1 gap-4">
        <p role="status" className="text-sobre-profundo-suave">
          Carregando seus compromissos…
        </p>
        <Skeleton className="h-10 w-3/5 bg-white/15" />
        <Skeleton className="h-5 w-4/5 bg-white/15" />
      </div>
      {[1, 2, 3].map((posicao) => (
        <div key={posicao} aria-hidden className="grid gap-3.5 rounded-xl border bg-card p-4 md:p-6">
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="h-4 w-2/5" />
        </div>
      ))}
    </>
  );
}
