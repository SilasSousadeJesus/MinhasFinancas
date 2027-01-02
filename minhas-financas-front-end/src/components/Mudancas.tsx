"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatarDiaEMes } from "@/lib/formatos";
import { Mudanca } from "@/types/mudanca";

const MUDANCAS_VISIVEIS = 5;

/** Histórico do que mudou, do mais recente para o mais antigo. */
export function Mudancas({ mudancas }: { mudancas: Mudanca[] }) {
  const [todas, setTodas] = useState(false);
  const visiveis = todas ? mudancas : mudancas.slice(0, MUDANCAS_VISIVEIS);

  return (
    <section className="rounded-xl border bg-card p-4 md:p-6">
      <h2 className="text-lg font-semibold leading-6">O que mudou</h2>
      <ol className="mt-2">
        {visiveis.map(({ id, data, textos }) => (
          <li key={id} className="grid gap-x-4 gap-y-0.5 border-t py-3 first:border-t-0 sm:grid-cols-[190px_minmax(0,1fr)]">
            <time dateTime={data} className="text-sm leading-6 text-muted-foreground">
              {formatarDiaEMes(data)} de {new Date(data).getFullYear()}
            </time>
            <div className="min-w-0 break-words tabular-nums">
              {textos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {mudancas.length > MUDANCAS_VISIVEIS ? (
        <Button variant="ghost" className="mt-1 h-11 px-0 font-semibold text-primary hover:bg-transparent hover:underline" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? "Mostrar só as últimas" : `Ver todas as ${mudancas.length} mudanças`}
        </Button>
      ) : null}
    </section>
  );
}
