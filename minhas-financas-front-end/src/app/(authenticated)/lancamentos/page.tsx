"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { opcoesSituacao } from "@/components/lancamentos/filtros";
import { LancamentosManager } from "@/components/lancamentos/LancamentosManager";

/** Aceita `conta`, `cartao` ou `situacao` para abrir filtrado e `desde` para não se limitar ao mês atual. */
function LancamentosComFiltro() {
  const parametros = useSearchParams();
  const conta = parametros?.get("conta");
  const cartao = parametros?.get("cartao");
  const origem = conta ? `conta:${conta}` : cartao ? `cartao:${cartao}` : null;
  const situacao = opcoesSituacao.find((opcao) => opcao.valor === parametros?.get("situacao"))?.valor;

  return (
    <LancamentosManager
      filtrosIniciais={
        origem || situacao
          ? { ...(origem && { origem }), ...(situacao && { situacao }), vencimentoDe: parametros?.get("desde") ?? "" }
          : undefined
      }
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
