export interface GerarAnaliseAssistenteFinanceiroPayload {
  perguntaUsuario?: string;
}

export interface RespostaAssistenteFinanceiroIA {
  sucesso: boolean;
  provedor: string;
  modelo: string;
  analiseFinanceiraHistoricaId?: string | null;
  conteudo: string;
  sugestaoCompromissoFinanceiro?: string | null;
  foiSimulada: boolean;
  observacaoInfraestrutura: string;
  mensagemTecnica: string;
  mensagemAmigavel: string;
  origemErro: string;
  categoriaErro: number;
  statusHttpProvedor?: number | null;
  tentativasRealizadas: number;
  caracteresEntrada: number;
  tokensEntradaEstimados: number;
  tokensEntradaUtilizados: number;
  tokensSaidaUtilizados: number;
  tokensRaciocinioUtilizados: number;
  tokensTotaisUtilizados: number;
  tokensReaisDisponiveis: boolean;
  entradaFoiTruncada: boolean;
  tempoTotalMs: number;
  custoEstimadoUsd: number;
  precoEntradaPorMilhaoTokensUsd: number;
  precoSaidaPorMilhaoTokensUsd: number;
}

export interface AnaliseFinanceiraHistoricaLista {
  id: string;
  dataGeracao: string;
  periodoReferencia: string;
  pontuacaoSaudeFinanceira: number;
  classificacaoSaudeFinanceira: string;
  resumoExecutivoSistema: string;
  perguntaUsuario: string;
  provedorIA: string;
  modeloIA: string;
  sucesso: boolean;
  tempoTotalMs: number;
  custoEstimadoUsd: number;
  compromissoFinanceiroId?: string | null;
}

export interface AnaliseFinanceiraHistoricaDetalhe {
  id: string;
  usuarioId: string;
  dataGeracao: string;
  periodoReferencia: string;
  pontuacaoSaudeFinanceira: number;
  classificacaoSaudeFinanceira: string;
  resumoExecutivoSistema: string;
  contextoResumoFinanceiroIAJson: string;
  indicadoresResumidosJson: string;
  insightsResumidosJson: string;
  perfilFinanceiroVigenteJson: string;
  principaisRiscosJson: string;
  principaisPontosPositivosJson: string;
  principaisRecomendacoesJson: string;
  prioridadesJson: string;
  perguntaUsuario: string;
  respostaIA: string;
  provedorIA: string;
  modeloIA: string;
  versaoPrompt: string;
  versaoSistema: string;
  tokensEntrada: number;
  tokensSaida: number;
  tokensTotais: number;
  custoEstimadoUsd: number;
  tempoTotalMs: number;
  sucesso: boolean;
  mensagemErro: string;
  compromissoFinanceiroId?: string | null;
  ativa: boolean;
}

export interface AnaliseAssistenteExibida {
  /** Vazio quando a resposta chegou, mas não foi guardada no histórico. */
  id?: string | null;
  perguntaUsuario: string;
  /** Vazio quando a IA não respondeu. */
  conteudo: string;
  sugestaoCompromisso?: string | null;
  compromissoFinanceiroId?: string | null;
  dataGeracao: string;
}

export interface ResultadoPaginadoAnaliseFinanceiraHistorica {
  itens: AnaliseFinanceiraHistoricaLista[];
  paginaAtual: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
}
