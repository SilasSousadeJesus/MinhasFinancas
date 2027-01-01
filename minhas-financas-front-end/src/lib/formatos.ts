const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarReais(valor: number) {
  return valor < 0 ? `−\u00a0${moeda.format(-valor)}` : moeda.format(valor);
}

export function formatarComSinal(valor: number) {
  return valor < 0 ? formatarReais(valor) : `+\u00a0${moeda.format(valor)}`;
}

export function formatarDiaEMes(data: string) {
  const dia = new Date(data);
  const mes = dia.toLocaleDateString("pt-BR", { month: "long" });
  return `${dia.getDate() === 1 ? "1º" : dia.getDate()} de ${mes}`;
}
