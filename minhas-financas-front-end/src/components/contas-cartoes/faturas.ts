import { formatarDiaEMes } from "@/lib/formatos";
import { FaturaCartao } from "@/types/contas-cartoes";

function nomeDoMes(data: string) {
  const dia = new Date(data);
  const mes = dia.toLocaleDateString("pt-BR", { month: "long" });
  return dia.getFullYear() === new Date().getFullYear() ? mes : `${mes} de ${dia.getFullYear()}`;
}

export function nomeDaFatura(vencimento: string) {
  return `Fatura de ${nomeDoMes(vencimento)}`;
}

/** Mostra só o mês. Usa o dia quando há mais de um vencimento no mesmo mês. */
export function nomeCurtoDaFatura(fatura: FaturaCartao, todas: FaturaCartao[]) {
  const mes = nomeDoMes(fatura.dataVencimento);
  const repetido = todas.filter((item) => nomeDoMes(item.dataVencimento) === mes).length > 1;
  return repetido ? formatarDiaEMes(fatura.dataVencimento) : `${mes[0].toUpperCase()}${mes.slice(1)}`;
}
