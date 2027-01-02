import { apiRequest } from "./http";

export function alterarNomeDoUsuario(usuarioId: string, nome: string, token: string) {
  return apiRequest<{ id: string; nome: string; email: string }>(`/Usuario/EditarUsuario/${usuarioId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ nome }),
    loading: { enabled: false },
  });
}
