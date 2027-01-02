"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, RefreshCw, Trash2 } from "lucide-react";

import { AnaliseAberta } from "@/components/assistente-financeiro/AnaliseAberta";
import { lerDetalhe, lerResposta, quandoFoi, tituloDaPergunta } from "@/components/assistente-financeiro/analises";
import { FormularioPergunta } from "@/components/assistente-financeiro/FormularioPergunta";
import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { CompromissoPainel, TextosDoCompromisso } from "@/components/compromissos-financeiros/CompromissoPainel";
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
  buscarAnaliseFinanceiraHistoricaDetalhe,
  buscarAnalisesFinanceirasHistoricas,
  excluirAnaliseFinanceiraHistorica,
  gerarAnaliseAssistenteFinanceiro,
} from "@/services/api/assistente-financeiro";
import { cadastrarCompromissoFinanceiro } from "@/services/api/compromissos-financeiros";
import { buscarSaudeFinanceira } from "@/services/api/saude-financeira";
import { ApiError } from "@/types/api";
import { AnaliseAssistenteExibida, AnaliseFinanceiraHistoricaLista } from "@/types/assistente-financeiro";
import { OrigemCompromissoFinanceiro } from "@/types/compromissos-financeiros";
import { MfScoreFinanceiro } from "@/types/saude-financeira";

const POR_VEZ = 10;

interface Historico {
  itens: AnaliseFinanceiraHistoricaLista[];
  total: number;
}

type Excluivel = Pick<AnaliseFinanceiraHistoricaLista, "id" | "perguntaUsuario">;

export function AssistenteFinanceiroManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id ?? "";
  const token = session?.token ?? "";
  const [score, setScore] = useState<MfScoreFinanceiro | null>(null);
  const [historico, setHistorico] = useState<Historico | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [quantidade, setQuantidade] = useState(POR_VEZ);
  const [analise, setAnalise] = useState<AnaliseAssistenteExibida | null>(null);
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState("");
  const [pergunta, setPergunta] = useState("");
  const [erroDoCampo, setErroDoCampo] = useState("");
  const [erroDaIa, setErroDaIa] = useState("");
  const [perguntaEnviada, setPerguntaEnviada] = useState("");
  const [excluindo, setExcluindo] = useState<Excluivel | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [sugestao, setSugestao] = useState({ aberta: false, texto: "" });
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const ultimaAbertura = useRef(0);
  const areaDaResposta = useRef<HTMLDivElement>(null);
  const levarAteResposta = useRef(false);
  const esperando = Boolean(perguntaEnviada);

  // Leva a pessoa até a resposta, ou até o erro, quando a tela termina de mudar.
  useEffect(() => {
    if (levarAteResposta.current && !esperando && !abrindo && !ocupado) {
      levarAteResposta.current = false;
      areaDaResposta.current?.scrollIntoView({ block: "start" });
      document.getElementById("analise-titulo")?.focus({ preventScroll: true });
    }
  }, [analise, erro, esperando, abrindo, ocupado]);

  const mostrarErro = (error: unknown, falha: string) => {
    levarAteResposta.current = true;
    setErro(error instanceof ApiError ? error.message : falha);
  };

  const buscarHistorico = useCallback(
    async (ate: number) => {
      const { dados } = await buscarAnalisesFinanceirasHistoricas(usuarioId, token, 1, ate);
      const novo = { itens: dados?.itens ?? [], total: dados?.totalItens ?? 0 };
      setHistorico(novo);
      return novo;
    },
    [usuarioId, token]
  );

  const abrir = useCallback(
    async (id: string) => {
      const abertura = ++ultimaAbertura.current;
      const aindaVale = () => abertura === ultimaAbertura.current;

      try {
        setErro("");
        setAbrindo(true);
        const { dados } = await buscarAnaliseFinanceiraHistoricaDetalhe(usuarioId, id, token);
        if (aindaVale() && dados) {
          setAnalise(lerDetalhe(dados));
        }
      } catch (error) {
        if (aindaVale()) {
          mostrarErro(error, "Não foi possível abrir a análise. Confira a conexão e tente de novo.");
        }
      } finally {
        if (aindaVale()) {
          setAbrindo(false);
        }
      }
    },
    [usuarioId, token]
  );

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar(false);
      const { itens } = await buscarHistorico(POR_VEZ);
      if (itens.length > 0) {
        await abrir(itens[0].id);
      }
    } catch {
      setErroAoCarregar(true);
    }
  }, [usuarioId, token, buscarHistorico, abrir]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (usuarioId && token) {
      // Sem a nota, a tela continua útil e só não mostra essa linha.
      buscarSaudeFinanceira(usuarioId, token, { enabled: false })
        .then(({ dados }) => setScore(dados?.resumo.mfScore ?? null))
        .catch(() => setScore(null));
    }
  }, [usuarioId, token]);

  async function perguntar(texto: string) {
    const enviada = texto.trim();
    if (!enviada) {
      setErroDoCampo("Escreva a sua pergunta ou escolha uma sugestão.");
      document.getElementById("pergunta")?.focus();
      return;
    }
    if (esperando) {
      return;
    }

    try {
      // Uma análise que ainda estava abrindo não pode cobrir a resposta nova.
      ultimaAbertura.current++;
      setAbrindo(false);
      setErro("");
      setErroDoCampo("");
      setErroDaIa("");
      setPergunta(enviada);
      setPerguntaEnviada(enviada);
      const { dados } = await gerarAnaliseAssistenteFinanceiro(usuarioId, token, { perguntaUsuario: enviada });
      if (!dados?.conteudo.trim()) {
        throw new Error("Resposta vazia");
      }
      setAnalise(lerResposta(dados, enviada));
      setPergunta("");
      levarAteResposta.current = true;
    } catch (error) {
      setErroDaIa(error instanceof ApiError ? error.message : "Não foi possível falar com o assistente. Confira a conexão e tente de novo.");
      window.scrollTo({ top: 0 });
    } finally {
      setPerguntaEnviada("");
      // A API guarda também as perguntas que ficaram sem resposta.
      buscarHistorico(quantidade).catch(() => undefined);
    }
  }

  async function verMais() {
    try {
      setErro("");
      setOcupado(true);
      await buscarHistorico(quantidade + POR_VEZ);
      setQuantidade(quantidade + POR_VEZ);
    } catch (error) {
      mostrarErro(error, "Não foi possível carregar mais perguntas. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function excluir({ id }: Excluivel) {
    try {
      setErro("");
      setOcupado(true);
      await excluirAnaliseFinanceiraHistorica(usuarioId, id, token);
      setAviso({ texto: "Análise excluída." });
      setHistorico((atual) => atual && { itens: atual.itens.filter((item) => item.id !== id), total: atual.total - 1 });
      if (analise?.id === id) {
        const proxima = historico?.itens.find((item) => item.id !== id);
        setAnalise(null);
        if (proxima) {
          void abrir(proxima.id);
        }
      }
      buscarHistorico(quantidade).catch(() => undefined);
    } catch (error) {
      mostrarErro(error, "Não foi possível excluir a análise. Confira a conexão e tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(analise?.conteudo ?? "");
      setAviso({ texto: "Resposta copiada." });
    } catch {
      setAviso({ texto: "O navegador não permitiu copiar. Selecione o texto e copie." });
    }
  }

  async function criarCompromisso(textos: TextosDoCompromisso) {
    const { dados } = await cadastrarCompromissoFinanceiro(
      usuarioId,
      { ...textos, usuarioId, origem: OrigemCompromissoFinanceiro.IA, analiseFinanceiraHistoricaId: analise?.id ?? null },
      token
    );
    setAnalise((atual) => atual && { ...atual, compromissoFinanceiroId: dados?.id ?? "criado" });
    setAviso({ texto: "Compromisso criado." });
  }

  const outras = (historico?.itens ?? []).filter(({ id }) => id !== analise?.id);
  const semNada = historico?.total === 0 && !analise && !esperando;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div>
          <h1 className="flex min-h-11 items-center text-[32px] font-bold leading-9">Assistente financeiro</h1>
          <LinhaDaNota score={score} />
        </div>

        <FormularioPergunta
          pergunta={pergunta}
          erroDoCampo={erroDoCampo}
          erroDaIa={erroDaIa}
          esperando={esperando}
          aoMudar={(nova) => {
            setPergunta(nova);
            setErroDoCampo("");
          }}
          aoPerguntar={() => perguntar(pergunta)}
        />

        {erroAoCarregar ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Não foi possível carregar as suas análises</p>
              <p>Elas estão guardadas. Você pode fazer uma pergunta nova ou tentar de novo.</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        <div ref={areaDaResposta} className="grid scroll-mt-20 grid-cols-1 gap-4 empty:hidden md:gap-5">
          {erro ? (
            <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
              <span className="min-w-0 break-words">{erro}</span>
            </p>
          ) : null}
          {esperando ? (
            <Espera titulo="Analisando as suas finanças…" texto={perguntaEnviada} />
          ) : abrindo || (!historico && !erroAoCarregar && !analise) ? (
            <Espera titulo="Carregando a análise…" />
          ) : analise ? (
            <AnaliseAberta
              analise={analise}
              ocupado={ocupado}
              aoCopiar={copiar}
              aoExcluir={analise.id ? () => setExcluindo({ id: analise.id!, perguntaUsuario: analise.perguntaUsuario }) : undefined}
              aoPerguntarDeNovo={() => perguntar(analise.perguntaUsuario)}
              aoCriarCompromisso={(texto) => setSugestao({ aberta: true, texto })}
            />
          ) : semNada ? (
            <section className="rounded-xl border bg-card px-4 py-5 md:p-6">
              <h2 className="text-[19px] font-semibold leading-[26px]">Nenhuma análise ainda</h2>
              <p className="text-muted-foreground">Escolha uma sugestão ou escreva a sua pergunta. A resposta fica guardada aqui.</p>
            </section>
          ) : null}
        </div>

        {outras.length > 0 ? (
          <section aria-labelledby="anteriores" className="overflow-hidden rounded-xl border bg-card">
            <h2 id="anteriores" className="px-4 pb-2 pt-5 text-[19px] font-semibold leading-[26px] md:px-6">
              Perguntas anteriores
            </h2>
            <ul>
              {outras.map((item) => (
                <li key={item.id} className="flex items-center gap-2 border-t pl-4 pr-2 first:border-t-0 md:pl-6 md:pr-4">
                  <button
                    type="button"
                    disabled={esperando || ocupado}
                    onClick={() => {
                      levarAteResposta.current = true;
                      void abrir(item.id);
                    }}
                    className="min-h-[60px] min-w-0 flex-1 rounded-md py-2 text-left outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
                  >
                    <span className="line-clamp-2 break-words font-semibold leading-[22px]">{tituloDaPergunta(item.perguntaUsuario)}</span>
                    <span className="block text-sm text-muted-foreground">
                      {quandoFoi(item.dataGeracao)}
                      {item.sucesso ? "" : ", sem resposta"}
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    aria-label={`Excluir: ${tituloDaPergunta(item.perguntaUsuario)}`}
                    disabled={esperando || ocupado}
                    onClick={() => setExcluindo(item)}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
            {historico && historico.total > historico.itens.length ? (
              <div className="border-t px-4 py-1 md:px-6">
                <Button
                  variant="ghost"
                  className="h-11 px-0 font-semibold text-primary hover:bg-transparent hover:underline"
                  disabled={esperando || ocupado}
                  onClick={verMais}
                >
                  Ver mais perguntas
                </Button>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <CompromissoPainel
        aberto={sugestao.aberta}
        compromisso={null}
        sugestao={sugestao.texto.slice(0, 1000)}
        aoFechar={() => setSugestao((atual) => ({ ...atual, aberta: false }))}
        aoSalvar={criarCompromisso}
      />
      <ConfirmarExclusao analise={excluindo} aoFechar={() => setExcluindo(null)} aoExcluir={excluir} />
      <AvisoFlutuante aviso={aviso} aoFechar={() => setAviso(null)} />
    </main>
  );
}

function LinhaDaNota({ score }: { score: MfScoreFinanceiro | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <p className="text-muted-foreground">
        {!score ? (
          "Tire dúvidas sobre o seu dinheiro."
        ) : score.dadosEssenciaisInsuficientes ? (
          "Ainda faltam dados para calcular a sua nota."
        ) : (
          <>
            Seu MF Score é{" "}
            <b className="font-semibold text-foreground">
              {score.pontuacaoFinal}, {score.classificacao}
            </b>
            .
          </>
        )}
      </p>
      <Link href="/saude-financeira" className="flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
        Ver saúde financeira
      </Link>
    </div>
  );
}

function Espera({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <section aria-busy="true" className="grid grid-cols-1 gap-3.5 rounded-xl border bg-card px-4 py-5 md:p-6">
      <div>
        <p role="status" className="text-[19px] font-semibold leading-[26px]">
          {titulo}
        </p>
        {texto ? <p className="break-words text-muted-foreground">{texto}</p> : null}
      </div>
      {["w-11/12", "w-4/5", "w-5/6", "w-3/5"].map((largura) => (
        <Skeleton key={largura} aria-hidden className={`h-5 ${largura}`} />
      ))}
    </section>
  );
}

interface ConfirmarExclusaoProps {
  analise: Excluivel | null;
  aoFechar: () => void;
  aoExcluir: (analise: Excluivel) => void;
}

function ConfirmarExclusao({ analise, aoFechar, aoExcluir }: ConfirmarExclusaoProps) {
  return (
    <AlertDialog open={analise !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[440px] rounded-xl bg-card">
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>Excluir esta análise?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="grid gap-3 text-base text-foreground">
              <p className="line-clamp-4 break-words">{tituloDaPergunta(analise?.perguntaUsuario ?? "")}</p>
              <p className="text-muted-foreground">Ela sai da lista e deixa de ajudar nas próximas respostas.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:space-x-0">
          <AlertDialogCancel className="mt-0 h-11 font-semibold">Cancelar</AlertDialogCancel>
          <AlertDialogAction className="h-11 font-semibold" onClick={() => analise && aoExcluir(analise)}>
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
