export interface AnaliseLida {
  /** Conclusão da IA. Vazia quando o texto não trouxe essa parte. */
  conclusao: string;
  plano: string;
  /** O restante, com os títulos. */
  detalhes: string;
  sugestao: string;
}

const TITULOS: Record<string, string> = {
  diagnostico: "Diagnóstico",
  "principais riscos": "Principais riscos",
  "pontos positivos": "Pontos positivos",
  recomendacoes: "Recomendações",
  "plano de acao": "Plano de ação",
  conclusao: "Conclusão",
};
const SUGESTAO = /^[\s#*+\-_\d.)]*sugest[aã]o de compromisso[\s*_]*[:\-–—]?[\s*_]*(.*)$/i;

/**
 * Separa a resposta da IA pelos títulos pedidos no prompt.
 * Um título fora do formato fica no texto onde estava, então nada se perde.
 */
export function lerAnalise(conteudo: string, sugestaoDaApi?: string | null): AnaliseLida {
  const partes: Record<string, string[]> = { "": [], sugestao: [] };
  let atual = "";

  for (const linha of conteudo.replace(/\r\n/g, "\n").split("\n")) {
    const sugestao = linha.match(SUGESTAO);
    const titulo = TITULOS[simplificar(linha)];

    if (sugestao) {
      atual = "sugestao";
      partes.sugestao.push(sugestao[1]);
    } else if (titulo) {
      atual = titulo;
      partes[titulo] ??= [];
    } else if (atual === "sugestao" && /^\s*#{1,6}\s/.test(linha)) {
      // Um título desconhecido encerra a sugestão.
      atual = "";
      partes[""].push(linha);
    } else {
      partes[atual].push(linha);
    }
  }

  const ler = (nome: string) => (partes[nome] ?? []).join("\n").replace(/(^|\n)\s*(?:---+|\*\*\*+)\s*$/, "").trim();
  const detalhes = Object.values(TITULOS)
    .filter((titulo) => titulo !== "Plano de ação" && titulo !== "Conclusão" && ler(titulo))
    .map((titulo) => `### ${titulo}\n\n${ler(titulo)}`);

  return {
    conclusao: ler("Conclusão"),
    plano: ler("Plano de ação"),
    detalhes: [ler(""), ...detalhes].filter(Boolean).join("\n\n"),
    sugestao: semMarcacao(ler("sugestao") || sugestaoDaApi || ""),
  };
}

/** Deixa só o texto do título, sem numeração, marcação e acentos. */
function simplificar(linha: string) {
  return linha
    .replace(/^[\s#*_]*(?:\d+[.)]\s*)?[\s*_]*/, "")
    .replace(/[\s*_:#]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** A sugestão vira o texto de um compromisso, que não usa Markdown. */
function semMarcacao(texto: string) {
  return texto
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
    .replace(/[*_`]{1,3}(\S(?:.*?\S)?)[*_`]{1,3}/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^["“](.*)["”]$/, "$1")
    .trim();
}
