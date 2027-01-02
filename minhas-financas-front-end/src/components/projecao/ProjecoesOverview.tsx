"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, Info, Plus, RefreshCw, TriangleAlert } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { ProjecaoPainel } from "@/components/projecao/ProjecaoPainel";
import { duracao, mesPorExtenso, prazo, prazoJaPassou, situacaoDe } from "@/components/projecao/situacao";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarReais } from "@/lib/formatos";
import { useAuth } from "@/providers/auth-provider";
import { criarProjecao, excluirProjecao, listarProjecoes } from "@/services/api/projecao";
import { ApiError } from "@/types/api";
import { EditarProjecaoPayload, ProjecaoResumo } from "@/types/projecao";

export function ProjecoesOverview() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id ?? "";
  const token = session?.token ?? "";
  const [projecoes, setProjecoes] = useState<ProjecaoResumo[] | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState("");
  const [painelAberto, setPainelAberto] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; id: string | null } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar(false);
      setProjecoes((await listarProjecoes(usuarioId, token)).dados ?? []);
    } catch {
      setErroAoCarregar(true);
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function criar(dados: EditarProjecaoPayload) {
    const { dados: id } = await criarProjecao({ ...dados, usuarioId }, token);
    setErro("");
    setAviso({ texto: "Projeção criada.", id });
    await carregar();
  }

  async function desfazer(id: string) {
    try {
      setErro("");
      setOcupado(true);
      await excluirProjecao(usuarioId, id, token);
      await carregar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível desfazer.");
      window.scrollTo({ top: 0 });
    } finally {
      setAviso(null);
      setOcupado(false);
    }
  }

  const abrirNova = () => setPainelAberto(true);
  const criada = aviso?.id;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-9">Projeções</h1>
          {projecoes?.length ? (
            <Button className="h-11 w-full gap-2 font-semibold sm:w-auto" onClick={abrirNova}>
              <Plus className="h-5 w-5" aria-hidden />
              Nova projeção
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
              <p className="font-semibold">Não foi possível carregar as projeções</p>
              <p>Elas estão guardadas. Confira a conexão e tente de novo.</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : !projecoes ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            <p role="status" className="sr-only">
              Carregando suas projeções…
            </p>
            {[1, 2, 3, 4].map((posicao) => (
              <div key={posicao} aria-hidden className="grid gap-3 rounded-xl border bg-card p-5 md:p-6">
                <Skeleton className="h-5 w-2/5" />
                <Skeleton className="h-9 w-4/5" />
                <Skeleton className="h-2.5 w-full" />
                <Skeleton className="h-5 w-3/5" />
              </div>
            ))}
          </div>
        ) : projecoes.length === 0 ? (
          <section className="painel-profundo grid justify-items-start gap-5">
            <div>
              <h2 className="max-w-[28ch] text-2xl font-bold leading-[31px] sm:text-[30px] sm:leading-[38px]">
                Descubra em que mês você chega ao seu objetivo
              </h2>
              <p className="mt-1.5 max-w-[62ch] text-sobre-profundo-suave">
                Diga quanto você precisa, quanto já guardou e quanto entra e sai por mês.
              </p>
            </div>
            <Button className="h-11 gap-2 bg-white font-semibold text-[#07343c] hover:bg-white/90" onClick={abrirNova}>
              <Plus className="h-5 w-5" aria-hidden />
              Nova projeção
            </Button>
          </section>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              {projecoes.map((projecao) => (
                <CartaoProjecao key={projecao.id} projecao={projecao} />
              ))}
            </ul>
            <p className="flex gap-3 rounded-md bg-secondary p-4">
              <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <span>
                Cada projeção conta com toda a sobra do mês. Se você for guardar para mais de um objetivo ao mesmo tempo, os prazos
                serão maiores.
              </span>
            </p>
          </>
        )}
      </div>

      <ProjecaoPainel aberto={painelAberto} projecao={null} aoFechar={() => setPainelAberto(false)} aoSalvar={criar} />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={criada ? () => desfazer(criada) : undefined}
        ocupado={ocupado}
      />
    </main>
  );
}

function CartaoProjecao({ projecao }: { projecao: ProjecaoResumo }) {
  const { id, nome, valorAcumuladoInicial, valorObjetivo, mesesLimite, resultadoAtual } = projecao;
  const situacao = situacaoDe(projecao);
  const titulo = {
    incompleta: "Falta completar",
    alcancado: "Objetivo alcançado",
    chega: mesPorExtenso(resultadoAtual?.mesObjetivo ?? ""),
    "nao-chega": `Não chega em ${duracao(mesesLimite)}`,
  }[situacao];
  const apoio = {
    incompleta: "Diga quanto você precisa e quanto entra por mês.",
    alcancado: "Você já tem o valor que queria.",
    chega: prazoJaPassou(projecao) ? "Esse mês já passou. Atualize os valores." : prazo(projecao),
    "nao-chega": "Veja o que mudar para chegar antes.",
  }[situacao];
  const percentual = valorObjetivo > 0 ? Math.min((valorAcumuladoInicial / valorObjetivo) * 100, 100) : 0;
  const prazoOtimista = situacao === "chega" && (resultadoAtual?.mesesSemDespesasLancadas ?? 0) > 0;

  return (
    <li className="grid min-w-0">
      <Link
        href={`/projecao/${id}`}
        className="grid grid-cols-1 content-start gap-3 rounded-xl border bg-card p-5 outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring md:p-6"
      >
        <span className="min-w-0">
          <span className="block break-words text-muted-foreground">{nome}</span>
          <span className="block font-titulo text-[26px] font-bold leading-[33px] sm:text-[30px] sm:leading-[38px]">{titulo}</span>
          <span className="block">{apoio}</span>
        </span>
        {valorObjetivo > 0 ? (
          <span>
            <span className="block h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${percentual}%` }} />
            </span>
            <span className="mt-2 flex flex-wrap justify-between gap-x-4 tabular-nums">
              <span>{formatarReais(valorAcumuladoInicial)} guardados</span>
              <span className="text-muted-foreground">de {formatarReais(valorObjetivo)}</span>
            </span>
          </span>
        ) : null}
        {prazoOtimista ? (
          <span className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-atencao-suave px-2.5 py-1 text-[13px] font-semibold leading-[18px]">
            <TriangleAlert className="h-4 w-4 shrink-0 text-atencao" aria-hidden />
            Meses sem despesas lançadas
          </span>
        ) : null}
      </Link>
    </li>
  );
}
