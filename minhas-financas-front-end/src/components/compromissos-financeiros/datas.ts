import { formatarDiaEMes } from "@/lib/formatos";

const DIA_MS = 86_400_000;

/** A API grava em UTC e pode devolver a data sem o fuso. */
function lerUtc(data: string) {
  return new Date(/(Z|[+-]\d{2}:\d{2})$/.test(data) ? data : `${data}Z`);
}

export function momento(data: string) {
  return lerUtc(data).getTime();
}

export function formatarData(data: string) {
  const dia = lerUtc(data);
  return `${formatarDiaEMes(dia.toISOString())} de ${dia.getFullYear()}`;
}

export function haQuantoTempo(data: string, agora = new Date()) {
  const inicio = lerUtc(data);
  const diaCorrido = (dia: Date) => Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate());
  const dias = Math.round((diaCorrido(agora) - diaCorrido(inicio)) / DIA_MS);
  const meses =
    (agora.getFullYear() - inicio.getFullYear()) * 12 +
    agora.getMonth() -
    inicio.getMonth() -
    (agora.getDate() < inicio.getDate() ? 1 : 0);

  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 14) return `há ${dias} dias`;
  if (meses < 1) return `há ${Math.floor(dias / 7)} semanas`;
  if (meses < 12) return `há ${contar(meses, "mês", "meses")}`;
  return `há ${contar(Math.floor(meses / 12), "ano", "anos")}`;
}

export function contar(quantidade: number, um: string, varios: string) {
  return `${quantidade} ${quantidade === 1 ? um : varios}`;
}
