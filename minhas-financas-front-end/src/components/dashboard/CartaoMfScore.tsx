"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/auth-provider";
import { buscarSaudeFinanceira } from "@/services/api/saude-financeira";
import { MfScoreFinanceiro } from "@/types/saude-financeira";

/** Carrega separado do restante, porque o cálculo do MF Score é mais demorado. */
export function CartaoMfScore({ versao }: { versao: number }) {
  const { session } = useAuth();
  const [score, setScore] = useState<MfScoreFinanceiro | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const usuarioId = session?.usuario.id;
  const token = session?.token;

  useEffect(() => {
    if (!usuarioId || !token) {
      return;
    }

    let ativo = true;
    setErro(false);

    buscarSaudeFinanceira(usuarioId, token, { enabled: false })
      .then((resposta) => ativo && setScore(resposta.dados?.resumo.mfScore ?? null))
      .catch(() => ativo && setErro(true));

    return () => {
      ativo = false;
    };
  }, [usuarioId, token, versao, tentativa]);

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold leading-6">MF Score</h2>
        <Link href="/saude-financeira" className="text-sm font-semibold text-primary underline underline-offset-[3px]">
          Ver saúde financeira
        </Link>
      </div>

      {erro ? (
        <div className="mt-3 flex flex-wrap items-center gap-3" role="alert">
          <p className="text-muted-foreground">Não foi possível carregar o MF Score.</p>
          <Button variant="outline" onClick={() => setTentativa((atual) => atual + 1)}>
            Tentar de novo
          </Button>
        </div>
      ) : !score ? (
        <div className="mt-3 space-y-3" aria-busy="true" aria-label="Carregando o MF Score">
          <Skeleton className="h-11 w-48" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : score.dadosEssenciaisInsuficientes ? (
        <div className="mt-2 space-y-3">
          <p className="text-muted-foreground">
            A nota aparece quando houver dados suficientes sobre renda, despesas e reserva.
          </p>
          <Button asChild variant="outline" className="h-11">
            <Link href="/perfil-financeiro">Preencher perfil financeiro</Link>
          </Button>
        </div>
      ) : (
        <Nota score={score} />
      )}
    </section>
  );
}

function Nota({ score }: { score: MfScoreFinanceiro }) {
  const { inicio, fim, proximaClassificacao, pontosParaProxima } = score.faixa;

  return (
    <>
      <p className="mt-2 flex flex-wrap items-baseline gap-3">
        <span className="font-titulo text-[44px] font-semibold leading-[48px] tabular-nums">{score.pontuacaoFinal}</span>
        <span className="font-titulo text-lg font-semibold">{score.classificacao}</span>
        <span className="text-sm text-muted-foreground">{score.risco}</span>
      </p>
      <div
        className="relative mb-2 mt-3 h-4 rounded bg-superficie-suave"
        role="img"
        aria-label={`${score.pontuacaoFinal} de 1000, faixa ${score.classificacao}`}
      >
        <span
          className="absolute inset-y-0 rounded-[3px] bg-marca"
          style={{ left: `${inicio / 10}%`, right: `${(1000 - fim) / 10}%` }}
        />
        <span
          className="absolute -top-1.5 h-7 w-2 -translate-x-1/2 rounded bg-sol shadow-[0_0_0_2px_hsl(var(--tinta))]"
          style={{ left: `${score.pontuacaoFinal / 10}%` }}
        />
      </div>
      <p className="mt-3 flex justify-between gap-3 text-[13px] leading-[18px] text-muted-foreground">
        <span>0</span>
        {proximaClassificacao ? (
          <span>
            {pontosParaProxima === 1 ? "Falta 1 ponto" : `Faltam ${pontosParaProxima} pontos`} para {proximaClassificacao}
          </span>
        ) : null}
        <span>1000</span>
      </p>
    </>
  );
}
