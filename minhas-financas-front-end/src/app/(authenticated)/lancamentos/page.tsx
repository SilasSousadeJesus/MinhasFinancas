"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { opcoesSituacao, opcoesTipo } from "@/components/lancamentos/filtros";
import { LancamentosManager } from "@/components/lancamentos/LancamentosManager";

/**
 * Aceita `conta`, `cartao`, `situacao` ou `tipo` para abrir filtrado, `mes` (AAAA-MM) para abrir em outro mês
 * e `desde` para não se limitar a um mês.
 */
function LancamentosComFiltro() {
  const parametros = useSearchParams();
  const conta = parametros?.get("conta");
  const cartao = parametros?.get("cartao");
  const origem = conta ? `conta:${conta}` : cartao ? `cartao:${cartao}` : null;
  const situacao = opcoesSituacao.find((opcao) => opcao.valor === parametros?.get("situacao"))?.valor;
  const tipo = opcoesTipo.find((opcao) => opcao.valor === parametros?.get("tipo"))?.valor;
  const mes = parametros?.get("mes")?.match(/^\d{4}-(0[1-9]|1[0-2])$/)?.[0];

  return (
    <LancamentosManager
      filtrosIniciais={
        origem || situacao || tipo || mes
          ? {
              ...(origem && { origem }),
              ...(situacao && { situacao }),
              ...(tipo && { tipo }),
              ...(mes && { mes: `${mes}-01` }),
              vencimentoDe: parametros?.get("desde") ?? "",
            }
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
