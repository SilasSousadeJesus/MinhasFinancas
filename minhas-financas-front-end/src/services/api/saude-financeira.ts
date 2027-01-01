import { apiRequest } from "./http";
import { LoadingRequestOptions } from "./loading-manager";
import { SaudeFinanceiraData } from "@/types/saude-financeira";

export function buscarSaudeFinanceira(
  usuarioId: string,
  token: string,
  loading?: LoadingRequestOptions
) {
  return apiRequest<SaudeFinanceiraData>(`/SaudeFinanceira/${usuarioId}`, {
    method: "GET",
    token,
    loading,
  });
}
