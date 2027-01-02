const CHAVE = "minhas-financas.conta-criada";

/** Leva o e-mail do cadastro para o login sem passar pelo endereço da página, que fica no histórico. */
export function guardarContaCriada(email: string) {
  try {
    window.sessionStorage.setItem(CHAVE, email);
  } catch {
    // Sem armazenamento, o login apenas abre com os campos vazios.
  }
}

export function retirarContaCriada() {
  try {
    const email = window.sessionStorage.getItem(CHAVE);
    window.sessionStorage.removeItem(CHAVE);
    return email;
  } catch {
    return null;
  }
}
