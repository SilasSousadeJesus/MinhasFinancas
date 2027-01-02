"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, CircleX, Plus, RefreshCw } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { Mudancas } from "@/components/Mudancas";
import { CartaoDoObjetivo } from "@/components/plano-estrategico-financeiro/CartaoDoObjetivo";
import { ObjetivoPainel } from "@/components/plano-estrategico-financeiro/ObjetivoPainel";
import { PlanoPainel } from "@/components/plano-estrategico-financeiro/PlanoPainel";
import { ValorPainel } from "@/components/plano-estrategico-financeiro/ValorPainel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import {
  atualizarPlanoEstrategico,
  buscarPlanoEstrategico,
  criarPlanoEstrategico,
  simularObjetivoDoPlano,
} from "@/services/api/plano-estrategico-financeiro";
import { ApiError } from "@/types/api";
import {
  LeituraPlanoEstrategico,
  ObjetivoPlanoEstrategico,
  SalvarPlanoEstrategicoFinanceiroPayload,
  SimularObjetivoPayload,
  SituacaoObjetivoPlano,
  StatusObjetivoPlanoEstrategico as Status,
  VisaoGeralPlanoEstrategico,
} from "@/types/plano-estrategico-financeiro";

const IDEIAS = ["Completar a reserva", "Quitar uma dívida", "Comprar um imóvel", "Fazer uma viagem"];
const planoVazio: SalvarPlanoEstrategicoFinanceiroPayload = { nome: "Meu plano", descricao: null, observacao: null, objetivos: [] };

interface Aviso {
  texto: string;
  /** Plano anterior, que volta ao desfazer. */
  antes?: SalvarPlanoEstrategicoFinanceiroPayload;
}

export function PlanoEstrategicoFinanceiroManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const [visao, setVisao] = useState<VisaoGeralPlanoEstrategico | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState<{ aberto: boolean; objetivo: ObjetivoPlanoEstrategico | null; sugestao: string }>({
    aberto: false,
    objetivo: null,
    sugestao: "",
  });
  const [atualizando, setAtualizando] = useState<ObjetivoPlanoEstrategico | null>(null);
  const [editandoPlano, setEditandoPlano] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar("");
      setVisao((await buscarPlanoEstrategico(usuarioId, token)).dados);
    } catch (error) {
      setErroAoCarregar(mensagemDeErro(error, "Ele está guardado. Confira a conexão e tente de novo."));
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const plano = visao?.plano ?? null;
  const leitura = visao?.leitura ?? null;
  const atual: SalvarPlanoEstrategicoFinanceiroPayload = plano
    ? { nome: plano.nome, descricao: plano.descricao, observacao: plano.observacao, objetivos: plano.objetivos }
    : planoVazio;
  const itens = (leitura?.objetivos ?? []).flatMap((lido) => {
    const objetivo = plano?.objetivos.find(({ id }) => id === lido.id);
    return objetivo ? [{ objetivo, lido }] : [];
  });
  const encerrado = ({ lido }: (typeof itens)[number]) =>
    lido.situacao === SituacaoObjetivoPlano.Concluido || lido.situacao === SituacaoObjetivoPlano.Cancelado;
  const abertos = itens.filter((item) => !encerrado(item));
  const encerrados = itens.filter(encerrado);

  async function salvar(payload: SalvarPlanoEstrategicoFinanceiroPayload, novo: Aviso) {
    if (!usuarioId || !token) {
      return;
    }

    const { dados } = plano
      ? await atualizarPlanoEstrategico(usuarioId, plano.id, payload, token)
      : await criarPlanoEstrategico(usuarioId, payload, token);
    setVisao(dados);
    setErro("");
    setAviso(novo);
  }

  const mudar = (mudanca: Partial<SalvarPlanoEstrategicoFinanceiroPayload>, texto: string) => salvar({ ...atual, ...mudanca }, { texto, antes: atual });

  const trocar = (objetivo: ObjetivoPlanoEstrategico, mudanca: Partial<ObjetivoPlanoEstrategico>, texto: string) =>
    mudar({ objetivos: atual.objetivos.map((item) => (item.id === objetivo.id ? { ...item, ...mudanca } : item)) }, texto);

  function salvarObjetivo(objetivo: ObjetivoPlanoEstrategico) {
    if (!objetivo.id) {
      return mudar({ objetivos: [...atual.objetivos, objetivo] }, "Objetivo criado.");
    }

    const concluiu = objetivo.status === Status.Concluido && editando.objetivo?.status !== Status.Concluido;
    return trocar(objetivo, objetivo, concluiu ? "Objetivo concluído." : "Objetivo atualizado.");
  }

  async function simular(valores: SimularObjetivoPayload) {
    return token ? (await simularObjetivoDoPlano(valores, token)).dados : null;
  }

  /** Para ações fora dos painéis, que mostram o erro no topo da tela. */
  async function executar(acao: () => Promise<void>, falha: string) {
    if (ocupado) {
      return;
    }

    try {
      setOcupado(true);
      await acao();
    } catch (error) {
      setErro(mensagemDeErro(error, falha));
      window.scrollTo({ top: 0 });
    } finally {
      setOcupado(false);
    }
  }

  const abrirNovo = (sugestao = "") => setEditando({ aberto: true, objetivo: null, sugestao });
  const antes = aviso?.antes;
  const semObjetivos = visao !== null && atual.objetivos.length === 0;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-[32px] font-bold leading-9">Plano estratégico</h1>
            {plano && !semObjetivos ? (
              <p className="mt-1 break-words text-muted-foreground">{plano.nome}. O assistente financeiro usa este plano nas respostas.</p>
            ) : null}
          </div>
          {visao && !semObjetivos ? (
            <Button className="h-11 w-full gap-2 font-semibold md:w-auto" disabled={ocupado} onClick={() => abrirNovo()}>
              <Plus className="h-5 w-5" aria-hidden />
              Novo objetivo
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
              <p className="font-semibold">Não foi possível carregar o plano</p>
              <p className="break-words">{erroAoCarregar}</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        {!visao ? (
          erroAoCarregar ? null : <Carregando />
        ) : (
          <>
            {semObjetivos ? <PrimeiroObjetivo aoCriar={abrirNovo} /> : leitura ? <Resumo leitura={leitura} /> : null}

            {abertos.length > 0 ? (
              <section aria-labelledby="objetivos-abertos" className="grid grid-cols-1 gap-3">
                <h2 id="objetivos-abertos" className="text-[22px] font-semibold leading-7">
                  Objetivos, por prioridade
                </h2>
                <ol className="grid grid-cols-1 gap-3">
                  {abertos.map(({ objetivo, lido }, posicao) => (
                    <CartaoDoObjetivo
                      key={lido.id}
                      posicao={posicao + 1}
                      objetivo={objetivo}
                      leitura={lido}
                      ocupado={ocupado}
                      aoAtualizarValor={() => setAtualizando(objetivo)}
                      aoConcluir={() =>
                        executar(() => trocar(objetivo, { status: Status.Concluido }, "Objetivo concluído."), "Não foi possível concluir o objetivo. Tente de novo.")
                      }
                      aoEditar={() => setEditando({ aberto: true, objetivo, sugestao: "" })}
                    />
                  ))}
                </ol>
              </section>
            ) : null}

            {encerrados.length > 0 ? (
              <section aria-labelledby="objetivos-encerrados" className="rounded-xl border bg-card p-4 md:p-6">
                <h2 id="objetivos-encerrados" className="text-lg font-semibold leading-6">
                  {encerrados.some(({ lido }) => lido.situacao === SituacaoObjetivoPlano.Cancelado) ? "Concluídos e cancelados" : "Concluídos"}
                </h2>
                <ul className="mt-1">
                  {encerrados.map(({ objetivo, lido }) => {
                    const cancelado = lido.situacao === SituacaoObjetivoPlano.Cancelado;
                    const Icone = cancelado ? CircleX : CircleCheck;
                    return (
                      <li key={lido.id} className="flex min-h-14 items-center gap-3 border-t py-1.5 first:border-t-0">
                        <Icone className={cn("h-5 w-5 shrink-0", cancelado ? "text-muted-foreground" : "text-primary")} aria-hidden />
                        <span className="min-w-0 flex-1 break-words">
                          {objetivo.titulo}
                          {cancelado ? <span className="text-muted-foreground"> (cancelado)</span> : null}
                        </span>
                        <Button
                          variant="ghost"
                          className="h-11 shrink-0 font-semibold text-primary"
                          aria-label={`Reabrir: ${objetivo.titulo}`}
                          disabled={ocupado}
                          onClick={() =>
                            executar(() => trocar(objetivo, { status: Status.Planejado }, "Objetivo reaberto."), "Não foi possível reabrir o objetivo. Tente de novo.")
                          }
                        >
                          Reabrir
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {plano ? (
              <div className="grid grid-cols-1 items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <section className="grid min-w-0 grid-cols-1 gap-2 rounded-xl border bg-card p-4 md:p-6">
                  <div className="-mt-2.5 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold leading-6">O que orienta o plano</h2>
                    <Button
                      variant="ghost"
                      className="h-11 font-semibold text-primary"
                      aria-label="Editar nome e o que orienta o plano"
                      disabled={ocupado}
                      onClick={() => setEditandoPlano(true)}
                    >
                      Editar
                    </Button>
                  </div>
                  {plano.descricao || plano.observacao ? (
                    [plano.descricao, plano.observacao].map((texto, posicao) =>
                      texto ? (
                        <p key={posicao} className="whitespace-pre-line break-words">
                          {texto}
                        </p>
                      ) : null
                    )
                  ) : (
                    <p className="text-muted-foreground">Escreva o que você não abre mão ou quer evitar. O assistente leva isso em conta.</p>
                  )}
                </section>
                <Mudancas mudancas={visao.mudancas} />
              </div>
            ) : null}
          </>
        )}
      </div>

      <ObjetivoPainel
        {...editando}
        aoFechar={() => setEditando((anterior) => ({ ...anterior, aberto: false }))}
        aoSimular={simular}
        aoSalvar={salvarObjetivo}
        aoExcluir={() => mudar({ objetivos: atual.objetivos.filter(({ id }) => id !== editando.objetivo?.id) }, "Objetivo excluído.")}
      />
      <ValorPainel
        objetivo={atualizando}
        aoFechar={() => setAtualizando(null)}
        aoSimular={simular}
        aoSalvar={(objetivo, valorAtual) => trocar(objetivo, { valorAtual }, "Valor atualizado.")}
      />
      <PlanoPainel
        aberto={editandoPlano}
        plano={plano}
        aoFechar={() => setEditandoPlano(false)}
        aoSalvar={(mudanca) => mudar(mudanca, "Plano atualizado.")}
      />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={
          antes
            ? () => executar(() => salvar(antes, { texto: "A mudança foi desfeita." }), "Não foi possível desfazer a mudança. Tente de novo.")
            : undefined
        }
        ocupado={ocupado}
      />
    </main>
  );
}

function Resumo({ leitura: { frase, apoio, mes, pedePorMes, sobraDoMes } }: { leitura: LeituraPlanoEstrategico }) {
  return (
    <section
      aria-label="Resumo do plano"
      className="painel-profundo grid items-center gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div className="min-w-0">
        <p className="max-w-[24ch] break-words font-titulo text-[27px] font-bold leading-[34px] tabular-nums md:text-[34px] md:leading-[42px]">{frase}</p>
        <p className="mt-2 max-w-[62ch] text-sobre-profundo-suave">{apoio}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-white/20 pt-4 lg:grid-cols-1 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
        {[
          { rotulo: "O plano pede por mês", valor: formatarReais(pedePorMes) },
          { rotulo: `Sobra em ${mes}`, valor: sobraDoMes === null ? "Sem renda no mês" : formatarReais(sobraDoMes) },
        ].map(({ rotulo, valor }) => (
          <div key={rotulo} className="min-w-0">
            <dt className="text-sm text-sobre-profundo-suave">{rotulo}</dt>
            <dd className="break-words font-titulo text-[19px] font-bold leading-[26px] tabular-nums md:text-[22px] md:leading-7">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PrimeiroObjetivo({ aoCriar }: { aoCriar: (sugestao?: string) => void }) {
  return (
    <section aria-label="Comece o seu plano" className="painel-profundo grid grid-cols-1 gap-5">
      <div>
        <p className="max-w-[28ch] font-titulo text-[27px] font-bold leading-[34px] md:text-[34px] md:leading-[42px]">
          Para onde você quer levar o seu dinheiro?
        </p>
        <p className="mt-2 max-w-[62ch] text-sobre-profundo-suave">
          Comece por um objetivo. Se você informar o valor e o prazo, a tela mostra quanto guardar por mês.
        </p>
      </div>
      <div role="group" aria-label="Ideias de objetivos" className="flex flex-wrap gap-2">
        {IDEIAS.map((ideia) => (
          <button
            key={ideia}
            type="button"
            className="min-h-11 rounded-full border border-white/35 px-4 py-2 text-[15px] leading-5 outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-sol"
            onClick={() => aoCriar(ideia)}
          >
            {ideia}
          </button>
        ))}
      </div>
      <div>
        <Button className="h-11 gap-2 bg-white font-semibold text-[#07343c] hover:bg-white/90" onClick={() => aoCriar()}>
          <Plus className="h-5 w-5" aria-hidden />
          Criar o meu objetivo
        </Button>
      </div>
    </section>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid gap-3">
        <p role="status" className="text-sobre-profundo-suave">
          Carregando seu plano…
        </p>
        <Skeleton className="h-9 w-[420px] max-w-full bg-white/15" />
        <Skeleton className="h-9 w-64 max-w-full bg-white/15" />
      </div>
      <div aria-hidden className="grid gap-3">
        {[0, 1, 2].map((posicao) => (
          <div key={posicao} className="grid gap-3.5 rounded-xl border bg-card p-4 md:p-6">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        ))}
      </div>
    </>
  );
}

function mensagemDeErro(error: unknown, padrao: string) {
  return error instanceof ApiError ? error.message : padrao;
}
