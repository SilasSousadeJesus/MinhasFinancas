export interface IndicadorFinanceiroSaude {
  valorAtualNaoCalculavel?: boolean;
  valorAtualTexto?: string | null;
  codigo: number;
  nome: string;
  valorAtual: number;
  valorIdeal: number;
  percentual: number;
  valorObrigacoesPrevistas?: number | null;
  valorReceitaPrevista?: number | null;
  percentualComprometimento?: number | null;
  status: number;
  descricao: string;
  observacao: string;
  formato: number;
}

export interface PilarMfScoreFinanceiro {
  codigo: number;
  nome: string;
  peso: number;
  nota: number;
  descricao: string;
  indicadores: string[];
}

export interface IndicadorCriticoMfScoreFinanceiro {
  codigoIndicador: number;
  nome: string;
  motivo: string;
  penalidade: number;
  pilarRelacionado: string;
}

export interface TendenciaMfScoreFinanceiro {
  direcao: number;
  descricao: string;
  historicoNotas: number[];
}

export interface FaixaMfScoreFinanceiro {
  inicio: number;
  fim: number;
  proximaClassificacao: string | null;
  pontosParaProxima: number | null;
}

export interface MfScoreFinanceiro {
  versaoModelo?: string;
  dadosEssenciaisInsuficientes?: boolean;
  pontuacaoBase: number;
  pontuacaoFinal: number;
  classificacao: string;
  risco: string;
  faixa: FaixaMfScoreFinanceiro;
  tendencia: TendenciaMfScoreFinanceiro;
  pilares: PilarMfScoreFinanceiro[];
  indicadoresCriticos: IndicadorCriticoMfScoreFinanceiro[];
  resumoExecutivoDosPilares: string[];
  regrasCriticasAplicadas: string[];
  descricao: string;
  penalidadeTotal: number;
}

export interface PainelIndicadoresFinanceirosSaude {
  economiaMensal: IndicadorFinanceiroSaude;
  percentualEconomia: IndicadorFinanceiroSaude;
  reservaEmergenciaAtual: IndicadorFinanceiroSaude;
  reservaEmergenciaIdeal: IndicadorFinanceiroSaude;
  capacidadeFormacaoReserva: IndicadorFinanceiroSaude;
  comprometimentoRenda: IndicadorFinanceiroSaude;
  comprometimentoFinanceiroFuturo: IndicadorFinanceiroSaude;
  comprometimentoFinanceiroFuturo90Dias: IndicadorFinanceiroSaude;
  comprometimentoFinanceiroFuturo180Dias: IndicadorFinanceiroSaude;
  comprometimentoFinanceiroFuturo365Dias: IndicadorFinanceiroSaude;
  endividamento: IndicadorFinanceiroSaude;
  patrimonioLiquidoAtual: IndicadorFinanceiroSaude;
  percentualPatrimonioAlvo: IndicadorFinanceiroSaude;
  todos: IndicadorFinanceiroSaude[];
}

export interface PontoAtencaoSaudeFinanceira {
  nome: string;
  status: number;
  descricao: string;
  observacao: string;
}

export interface ResumoSaudeFinanceira {
  pontuacaoGeral: number;
  classificacao: string;
  mfScore: MfScoreFinanceiro;
  pontosAtencao: PontoAtencaoSaudeFinanceira[];
}

export interface SaudeFinanceiraData {
  resumo: ResumoSaudeFinanceira;
  indicadores: PainelIndicadoresFinanceirosSaude;
  leitura: LeituraSaudeFinanceira;
}

/** Explicação da nota, pronta para exibir. Os textos e as diferenças vêm calculados da API. */
export interface LeituraSaudeFinanceira {
  historico: { ano: number; mes: number; nota: number }[];
  anoReferencia: number;
  mesReferencia: number;
  variacao: number | null;
  areas: AreaSaudeFinanceira[];
  porOndeComecar: number[];
  descontos: { descricao: string; pontos: number }[];
  ajusteArredondamento: number;
  atraso: { dias: number; valor: number; pontos: number } | null;
  limiteRendaComprometida: number;
  rendaComprometida: RendaComprometidaNoPrazo[];
  possuiLancamentos: boolean;
  possuiBensOuDividas: boolean;
  perfilCompleto: boolean;
}

export interface AreaSaudeFinanceira {
  codigo: number;
  nome: string;
  peso: number;
  nota: number;
  situacao: string;
  pontosPerdidos: number;
  passo: string;
  frase: string;
  acao: string;
  destino: number;
  numeros: NumeroSaudeFinanceira[];
}

export interface NumeroSaudeFinanceira {
  nome: string;
  valor: string;
  nota: string;
  status: number | null;
  situacao: string;
  barra: number | null;
  marcador: number | null;
}

export interface RendaComprometidaNoPrazo {
  prazo: string;
  percentual: number | null;
  obrigacoes: number;
  receitaPrevista: number;
}
