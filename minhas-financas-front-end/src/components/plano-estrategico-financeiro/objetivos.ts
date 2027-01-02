import { PrioridadeObjetivoPlanoEstrategico as Prioridade } from "@/types/plano-estrategico-financeiro";

export const nomeDaPrioridade: Record<Prioridade, string> = {
  [Prioridade.Critica]: "Máxima",
  [Prioridade.Alta]: "Alta",
  [Prioridade.Media]: "Média",
  [Prioridade.Baixa]: "Baixa",
};

export function lerMes(data?: string | null) {
  return data?.slice(0, 7) ?? "";
}

/** O prazo vale até o último dia do mês. Uma data antiga só muda quando a pessoa escolhe outro mês. */
export function montarPrazo(mes: string, anterior?: string | null) {
  if (!mes) {
    return null;
  }

  if (anterior && lerMes(anterior) === mes) {
    return anterior;
  }

  const [ano, numero] = mes.split("-").map(Number);
  return `${mes}-${new Date(ano, numero, 0).getDate()}`;
}

export function mesValido(mes: string) {
  return !mes || /^20\d{2}-(0[1-9]|1[0-2])$/.test(mes);
}

export function lerValor(texto: string) {
  return texto.trim() ? Number(texto) : null;
}

export function valorValido(texto: string) {
  const valor = Number(texto);
  return valor >= 0 && valor <= 999_999_999.99;
}
