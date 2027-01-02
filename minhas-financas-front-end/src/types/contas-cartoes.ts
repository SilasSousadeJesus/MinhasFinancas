export interface ContaItem {
  id: string;
  nomeConta: string;
  saldo: number;
  saldoInvestimento: number;
  descricao: string;
  instituicao: string;
  tipo: number;
  usuarioId?: string | null;
}

export interface CartaoItem {
  id: string;
  nomeCartao: string;
  saldo: number;
  bandeira: string;
  ultimos4Digitos: string;
  diaFechamento: string;
  diaVencimento: string;
  contaPadraoPagamento: string;
  contaPagamentoId: string | null;
  descricao: string;
  instituicao: string;
  tipo: number;
  usuarioId?: string | null;
}

export interface ContaPayload {
  nomeConta: string;
  saldo: number;
  saldoInvestimento: number;
  descricao: string;
  instituicao: string;
  tipo: number;
  usuarioId?: string;
}

export interface CartaoPayload {
  nomeCartao: string;
  saldo: number;
  bandeira: string;
  ultimos4Digitos: string;
  diaFechamento: string;
  diaVencimento: string;
  contaPadraoPagamento: string;
  contaPagamentoId: string | null;
  descricao: string;
  instituicao: string;
  tipo: number;
  usuarioId?: string;
}

export const TIPO_CARTAO = { credito: 0, debito: 1 } as const;

export interface FaturaCartao {
  dataVencimento: string;
  valor: number;
  atrasada: boolean;
  /** Não recebe mais compras e pode ser paga. */
  fechada: boolean;
  lancamentoIds: string[];
}

export interface CartaoComFaturas {
  cartao: CartaoItem;
  quantidadeLancamentos: number;
  /** Da mais antiga para a mais nova. */
  faturas: FaturaCartao[];
}

export interface ResumoContasCartoes {
  saldoContas: number;
  totalInvestido: number;
  faturasEmAberto: number;
  contas: { conta: ContaItem; quantidadeLancamentos: number }[];
  cartoes: CartaoComFaturas[];
}
