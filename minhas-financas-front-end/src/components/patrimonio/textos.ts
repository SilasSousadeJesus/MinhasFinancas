import { formatarDiaEMes } from "@/lib/formatos";
import { ItemPatrimonio, ValorMensal } from "@/types/patrimonio";

export type Lado = "bem" | "divida";

const TIPO_DINHEIRO = 3;

export const tipos: Record<Lado, string[]> = {
  bem: ["Imóvel", "Automóvel", "Investimento", "Dinheiro", "Equipamento", "Instrumento musical", "Outro"],
  divida: ["Financiamento", "Empréstimo", "Dívida", "Parcelamento", "Obrigação financeira", "Outro"],
};

/** O dinheiro das contas entra sozinho, então só aparece como tipo em itens que já são assim. */
export function tiposParaEscolher(lado: Lado, atual?: number) {
  return tipos[lado]
    .map((nome, tipo) => ({ nome, tipo }))
    .filter(({ tipo }) => lado === "divida" || tipo !== TIPO_DINHEIRO || atual === TIPO_DINHEIRO);
}

export function nomeDoMes({ ano, mes }: Pick<ValorMensal, "ano" | "mes">, formato: "long" | "short") {
  return new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: formato }).replace(".", "");
}

export function mesCurto(mes: ValorMensal) {
  const nome = nomeDoMes(mes, "short");
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

export function quandoAtualizou(data: string) {
  const ano = new Date(data).getFullYear();
  return `Atualizado em ${formatarDiaEMes(data)}${ano === new Date().getFullYear() ? "" : ` de ${ano}`}`;
}

export function descreverItem(item: ItemPatrimonio, lado: Lado) {
  if (item.automatico) {
    return "Soma dos saldos das suas contas";
  }

  const tipo = tipos[lado][item.tipo];
  const fim = item.dataFim
    ? `Termina em ${new Date(item.dataFim).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}`
    : item.atualizadoEm && quandoAtualizou(item.atualizadoEm);
  return [tipo === item.nome ? "" : tipo, fim].filter(Boolean).join(". ");
}

export function haQuantoTempo(meses: number) {
  return `Há ${meses} meses sem atualizar`;
}

export function listar(nomes: string[]) {
  return new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(nomes);
}

/** Altura da barra, de 0 a 100. O menor valor negativo vira a base. */
export function alturaDaBarra(valor: number, valores: number[]) {
  const base = Math.min(0, ...valores);
  const topo = Math.max(0, ...valores);
  return topo === base ? 0 : ((valor - base) / (topo - base)) * 100;
}
