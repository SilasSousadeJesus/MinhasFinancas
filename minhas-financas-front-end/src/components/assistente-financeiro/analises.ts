import { momento } from "@/components/compromissos-financeiros/datas";
import { formatarDiaEMes } from "@/lib/formatos";
import { AnaliseAssistenteExibida, AnaliseFinanceiraHistoricaDetalhe, RespostaAssistenteFinanceiroIA } from "@/types/assistente-financeiro";

export function tituloDaPergunta(pergunta: string) {
  return pergunta.trim() || "Análise geral";
}

/** Por exemplo, "18 de março, 09h12". O ano aparece só quando não é o atual. */
export function quandoFoi(data: string, agora = new Date()) {
  const dia = new Date(momento(data));
  const ano = dia.getFullYear() === agora.getFullYear() ? "" : ` de ${dia.getFullYear()}`;
  const [hora, minuto] = [dia.getHours(), dia.getMinutes()].map((parte) => String(parte).padStart(2, "0"));
  return `${formatarDiaEMes(dia.toISOString())}${ano}, ${hora}h${minuto}`;
}

export function lerDetalhe(detalhe: AnaliseFinanceiraHistoricaDetalhe): AnaliseAssistenteExibida {
  return {
    id: detalhe.id,
    perguntaUsuario: detalhe.perguntaUsuario,
    conteudo: detalhe.sucesso ? detalhe.respostaIA.trim() : "",
    compromissoFinanceiroId: detalhe.compromissoFinanceiroId,
    dataGeracao: detalhe.dataGeracao,
  };
}

export function lerResposta(resposta: RespostaAssistenteFinanceiroIA, perguntaUsuario: string): AnaliseAssistenteExibida {
  return {
    id: resposta.analiseFinanceiraHistoricaId,
    perguntaUsuario,
    conteudo: resposta.conteudo.trim(),
    sugestaoCompromisso: resposta.sugestaoCompromissoFinanceiro,
    dataGeracao: new Date().toISOString(),
  };
}
