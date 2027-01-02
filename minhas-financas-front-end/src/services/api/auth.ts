import { CadastroPayload, LoginPayload, TokenResponse } from "@/types/auth";
import { apiRequest } from "./http";

// As duas telas já mostram a espera no próprio botão.
const loading = { enabled: false };

export function login(payload: LoginPayload) {
  return apiRequest<TokenResponse>("/Autenticacao/Login", {
    method: "POST",
    body: JSON.stringify(payload),
    loading,
  });
}

export function cadastrar(payload: CadastroPayload) {
  return apiRequest<null>("/Usuario/Cadastrar", {
    method: "POST",
    body: JSON.stringify(payload),
    loading,
  });
}
