import { apiRequest, downloadRequest } from "./http";
import { LeituraFluxoCaixa } from "@/types/fluxo-caixa-simples";

/** Devolve 12 meses que incluem o mês pedido. Sem mês, vale o atual. */
export function buscarFluxoCaixa(token: string, mes?: { ano: number; mes: number }) {
  return apiRequest<LeituraFluxoCaixa>(`/FluxoCaixa${mes ? `?ano=${mes.ano}&mes=${mes.mes}` : ""}`, {
    method: "GET",
    token,
    loading: { enabled: false },
  });
}

export interface ExportarFluxoCaixaSimplesParams {
  tipoPeriodo: "mes-atual" | "intervalo" | "ano";
  ano?: number;
  mes?: number;
  anoInicial?: number;
  mesInicial?: number;
  anoFinal?: number;
  mesFinal?: number;
}

export function exportarFluxoCaixaSimplesExcel(
  usuarioId: string,
  params: ExportarFluxoCaixaSimplesParams,
  token: string
) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    const queryKey = key.charAt(0).toUpperCase() + key.slice(1);
    searchParams.set(queryKey, String(value));
  });

  const queryString = searchParams.toString();

  return downloadRequest(
    `/Lancamento/ExportarFluxoCaixaSimplesExcel/${usuarioId}${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
      token,
    }
  );
}
