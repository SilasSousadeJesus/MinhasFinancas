"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { LancamentosManager } from "@/components/lancamentos/LancamentosManager";

/** Aceita `conta` ou `cartao` para abrir filtrado e `desde` para não se limitar ao mês atual. */
function LancamentosComFiltro() {
  const parametros = useSearchParams();
  const conta = parametros?.get("conta");
  const cartao = parametros?.get("cartao");
  const origem = conta ? `conta:${conta}` : cartao ? `cartao:${cartao}` : null;

  return (
    <LancamentosManager
      filtrosIniciais={origem ? { origem, vencimentoDe: parametros?.get("desde") ?? "" } : undefined}
    />
  );
}

export default function Lancamentos() {
  return (
    <Suspense>
      <LancamentosComFiltro />
    </Suspense>
  );
}
