export interface DashboardReceita {
  receitaAnoCorrente: string;
  receitaMesCorrente: string;
  receitaMesPassado: string;
}

export interface DashboardDespesa {
  despesasAnoCorrente: string;
  despesasMesCorrente: string;
  despesasMesPassado: string;
}

export interface DashboardInvestimento {
  investimentoAnoCorrente: string;
  investimentoMesCorrente: string;
  investimentoMesPassado: string;
}

export interface DashboardResultado {
  resultadoAnoCorrente: string;
  resultadoMesCorrente: string;
  resultadoMesPassado: string;
}

export interface DashboardReceitaDespesaMensal {
  mesAno: string;
  receita: string;
  despesa: string;
}

export interface DashboardLancamentoCategoriaItem {
  valor: number;
}

export interface DashboardCategoriaDespesa {
  id: string;
  nome: string;
  icone: string;
  lancamentos: DashboardLancamentoCategoriaItem[];
}

export interface DashboardProximoVencimento {
  descricao: string;
  categoria: string;
  valor: string;
  dataVencimento: string;
  situacao: string;
}

export interface DashboardContaAtrasada {
  descricao: string;
  diasEmAtraso: number;
  valor: string;
}

export interface DashboardAlertaFinanceiro {
  codigo: string;
  titulo: string;
  descricao: string;
  severidade: string;
}

export interface DashboardFluxoCaixaTimelineItem {
  data: string;
  receita: string;
  despesa: string;
  saldo: string;
}

export interface DashboardFluxoCaixaProximos30Dias {
  receitasPrevistas: string;
  despesasPrevistas: string;
  saldoPrevisto: string;
  linhaDoTempo: DashboardFluxoCaixaTimelineItem[];
}

export interface DashboardRadarFinanceiro {
  proximosVencimentos: DashboardProximoVencimento[];
  contasAtrasadas: DashboardContaAtrasada[];
  alertasFinanceiros: DashboardAlertaFinanceiro[];
  fluxoCaixaProximos30Dias: DashboardFluxoCaixaProximos30Dias;
}

export interface DashboardIndicadorFinanceiro {
  codigo: number;
  nome: string;
  valorAtual: number;
  valorIdeal: number;
  percentual: number;
  status: number;
  descricao: string;
  observacao: string;
  formato: number;
}

export interface DashboardIndicadoresFinanceiros {
  economiaMensal: DashboardIndicadorFinanceiro;
  percentualEconomia: DashboardIndicadorFinanceiro;
  reservaEmergenciaAtual: DashboardIndicadorFinanceiro;
  reservaEmergenciaIdeal: DashboardIndicadorFinanceiro;
  comprometimentoRenda: DashboardIndicadorFinanceiro;
  endividamento: DashboardIndicadorFinanceiro;
  patrimonioLiquidoAtual: DashboardIndicadorFinanceiro;
  percentualPatrimonioAlvo: DashboardIndicadorFinanceiro;
  todos: DashboardIndicadorFinanceiro[];
}

export interface VisaoMensalMovimento {
  descricao: string;
  valor: number;
}

export interface VisaoMensalDia {
  data: string;
  saldo: number;
  previsto: boolean;
  movimentos: VisaoMensalMovimento[];
}

export interface VisaoMensalResumo {
  total: number;
  realizado: number;
  previsto: number;
}

export interface VisaoMensalContaAPagar {
  lancamentoIds: string[];
  descricao: string;
  dataVencimento: string;
  valor: number;
  atrasada: boolean;
  contaId: string | null;
}

export interface VisaoMensal {
  hoje: string;
  possuiContas: boolean;
  possuiLancamentos: boolean;
  saldoHoje: number;
  saldoPrevistoFimDoMes: number;
  pontoMaisBaixo: { data: string; saldo: number };
  dias: VisaoMensalDia[];
  receitas: VisaoMensalResumo;
  despesas: VisaoMensalResumo;
  investimentos: VisaoMensalResumo;
  despesasPagasPorCategoria: { nome: string; valor: number }[];
  contasAPagar: VisaoMensalContaAPagar[];
}

export interface DashboardData {
  visaoMensal: VisaoMensal;
  receita: DashboardReceita;
  despesa: DashboardDespesa;
  investimento: DashboardInvestimento;
  resultado: DashboardResultado;
  receitasDespesasMensais: DashboardReceitaDespesaMensal[];
  acumuloInvestimentoMensal: unknown[];
  lancamentosPorCategoriaDeDespesaDashboard: DashboardCategoriaDespesa[];
  contasApagarDashboard: unknown;
  radarFinanceiro: DashboardRadarFinanceiro;
  indicadoresFinanceiros: DashboardIndicadoresFinanceiros;
}
