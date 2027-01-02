"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { PreviaObjetivoPlano, SimularObjetivoPayload } from "@/types/plano-estrategico-financeiro";

const ESPERA_MS = 300;

interface PreviaPorMesProps {
  /** Nulo enquanto algum campo está inválido. */
  valores: SimularObjetivoPayload | null;
  aoSimular: (valores: SimularObjetivoPayload) => Promise<PreviaObjetivoPlano | null>;
}

/** Mostra, enquanto a pessoa digita, quanto guardar por mês. O cálculo é da API. */
export function PreviaPorMes({ valores, aoSimular }: PreviaPorMesProps) {
  const [frase, setFrase] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);
  const { valorAlvo = null, valorAtual = null, dataAlvo = null } = valores ?? {};

  useEffect(() => {
    if (valorAlvo === null && dataAlvo === null) {
      setFrase(null);
      setCalculando(false);
      return;
    }

    // Só a resposta dos últimos valores digitados vale.
    let atual = true;
    setCalculando(true);
    const espera = setTimeout(async () => {
      const previa = await aoSimular({ valorAlvo, valorAtual, dataAlvo }).catch(() => null);
      if (atual) {
        setFrase(previa?.frase ?? null);
        setCalculando(false);
      }
    }, ESPERA_MS);

    return () => {
      atual = false;
      clearTimeout(espera);
    };
    // `aoSimular` muda a cada renderização e não deve repetir o cálculo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valorAlvo, valorAtual, dataAlvo]);

  return (
    <div aria-live="polite" className="empty:hidden">
      {frase ? (
        <p className={cn("rounded-md bg-accent p-4 tabular-nums transition-opacity", calculando && "opacity-50")}>{frase}</p>
      ) : null}
    </div>
  );
}
