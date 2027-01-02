import { apiRequest } from "./http";
import {
  LeituraPerfil,
  SalvarPerfilFinanceiroPayload,
  VisaoGeralPerfilFinanceiro,
} from "@/types/perfil-financeiro";

export function buscarPerfilFinanceiro(usuarioId: string, token: string) {
  return apiRequest<VisaoGeralPerfilFinanceiro>(
    `/PerfilFinanceiro/BuscarPerfilFinanceiro/${usuarioId}`,
    {
      method: "GET",
      token,
    }
  );
}

/** Mostra como as metas e os limites ficariam, sem gravar. */
export function simularPerfilFinanceiro(payload: SalvarPerfilFinanceiroPayload, token: string) {
  return apiRequest<LeituraPerfil>("/PerfilFinanceiro/Simular", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function salvarPerfilFinanceiro(
  usuarioId: string,
  payload: SalvarPerfilFinanceiroPayload,
  token: string
) {
  return apiRequest<VisaoGeralPerfilFinanceiro>(
    `/PerfilFinanceiro/SalvarPerfilFinanceiro/${usuarioId}`,
    {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }
  );
}
