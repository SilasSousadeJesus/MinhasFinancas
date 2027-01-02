import { apiRequest } from "./http";
import {
  PreviaObjetivoPlano,
  SalvarPlanoEstrategicoFinanceiroPayload,
  SimularObjetivoPayload,
  VisaoGeralPlanoEstrategico,
} from "@/types/plano-estrategico-financeiro";

const rota = "/PlanoEstrategicoFinanceiro";

/** Sem plano, a resposta vem com `plano` nulo. */
export function buscarPlanoEstrategico(usuarioId: string, token: string) {
  return apiRequest<VisaoGeralPlanoEstrategico>(`${rota}/BuscarVisaoGeral/${usuarioId}`, { method: "GET", token });
}

/** Mostra quanto guardar por mês, sem gravar. */
export function simularObjetivoDoPlano(payload: SimularObjetivoPayload, token: string) {
  return apiRequest<PreviaObjetivoPlano>(`${rota}/Simular`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
    loading: { enabled: false },
  });
}

export function criarPlanoEstrategico(usuarioId: string, payload: SalvarPlanoEstrategicoFinanceiroPayload, token: string) {
  return apiRequest<VisaoGeralPlanoEstrategico>(`${rota}/Cadastrar/${usuarioId}`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

/** A API guarda os valores anteriores e cria uma versão nova do plano. */
export function atualizarPlanoEstrategico(usuarioId: string, planoId: string, payload: SalvarPlanoEstrategicoFinanceiroPayload, token: string) {
  return apiRequest<VisaoGeralPlanoEstrategico>(`${rota}/AtualizarVersao/${usuarioId}/${planoId}`, {
    method: "PUT",
    token,
    body: JSON.stringify(payload),
  });
}
