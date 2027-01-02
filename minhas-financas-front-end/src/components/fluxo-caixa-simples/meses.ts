export interface MesDoAno {
  ano: number;
  mes: number;
}

export function nomeDoMes({ mes }: MesDoAno) {
  return new Date(2000, mes - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
}

export function nomeCompleto(mes: MesDoAno) {
  const nome = nomeDoMes(mes);
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${mes.ano}`;
}

/** No formato AAAA-MM, usado nos campos de mês e nos links. */
export function paraCampoDeMes({ ano, mes }: MesDoAno) {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

export function lerCampoDeMes(valor: string): MesDoAno | null {
  const partes = valor.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  return partes ? { ano: Number(partes[1]), mes: Number(partes[2]) } : null;
}

export function somarMeses({ ano, mes }: MesDoAno, quantidade: number): MesDoAno {
  const data = new Date(ano, mes - 1 + quantidade, 1);
  return { ano: data.getFullYear(), mes: data.getMonth() + 1 };
}

export function contarMeses(de: MesDoAno, ate: MesDoAno) {
  return (ate.ano - de.ano) * 12 + ate.mes - de.mes + 1;
}
