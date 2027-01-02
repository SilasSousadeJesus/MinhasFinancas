import { CategoriaResumo, SubCategoriaResumo } from "./categories";

export interface LancamentoResumo {
  id: string;
  valor: number;
  descricao: string;
  observacao: string;
  dataVencimento: string;
  dataLancamento: string;
  dataEfetivacao: string | null;
  grupoParcelamentoId: string | null;
  numeroParcela: number | null;
  totalParcelas: number | null;
  grupoLancamentoProgramadoId: string | null;
  tipoProgramacao: number | null;
  numeroDiaUtil: number | null;
  statusLancamento: number;
  frequenciaLancamento: number;
  tipo: number;
  vinculo: number;
  contaId: string | null;
  cartaoId: string | null;
  usuarioId: string | null;
  categoriaId: string | null;
  subCategoriaId: string | null;
  categoria?: CategoriaResumo | null;
  subCategoria?: SubCategoriaResumo | null;
}

export interface FiltroLancamentosParams {
  buscaDescricao?: string;
  tipo?: string;
  categoriaId?: string;
  contaId?: string;
  cartaoId?: string;
  statusLancamento?: string;
  atrasados?: boolean;
  dataInicialLancamento?: string;
  dataFinalLancamento?: string;
  dataInicialVencimento?: string;
  dataFinalVencimento?: string;
  dataInicialEfetivacao?: string;
  dataFinalEfetivacao?: string;
  ordenarPor?: "data" | "valor";
  direcao?: "asc" | "desc";
  pagina?: number;
  tamanhoPagina?: number;
}

export interface ResultadoPaginado<T> {
  itens: T[];
  paginaAtual: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
}

/** Somas de todos os lançamentos filtrados, sem os cancelados. */
export interface TotaisLancamentos {
  receitas: number;
  despesas: number;
  diferenca: number;
}

export interface RespostaLancamentos extends ResultadoPaginado<LancamentoResumo> {
  totais: TotaisLancamentos;
}

export interface ResultadoImportacaoLancamentos {
  totalLinhas: number;
  totalImportados: number;
  erros: Array<{
    linha: number;
    mensagem: string;
  }>;
}

export interface EditarLancamentoPayload {
  id: string;
  valor: number;
  descricao: string;
  observacao: string;
  dataVencimento: string;
  dataLancamento: string;
  dataEfetivacao: string | null;
  grupoParcelamentoId: string | null;
  numeroParcela: number | null;
  totalParcelas: number | null;
  grupoLancamentoProgramadoId: string | null;
  tipoProgramacao: number | null;
  numeroDiaUtil: number | null;
  statusLancamento: number;
  frequenciaLancamento: number;
  tipo: number;
  vinculo: number;
  contaId: string | null;
  cartaoId: string | null;
  usuarioId: string;
  categoriaId: string | null;
  subCategoriaId: string | null;
}

export interface ParcelaDetalhe {
  id: string;
  descricao: string;
  numeroParcela: number;
  totalParcelas: number;
  valor: number;
  dataVencimento: string;
  statusLancamento: number;
  dataEfetivacao: string | null;
}

export interface DetalheParcelamento {
  grupoParcelamentoId: string;
  descricaoBase: string;
  observacao: string;
  contaId: string | null;
  cartaoId: string | null;
  categoriaId: string | null;
  subCategoriaId: string | null;
  dataInicialParcelamento: string;
  totalParcelas: number;
  possuiParcelasEfetivadas: boolean;
  quantidadeParcelasEfetivadas: number;
  tipo: number;
  parcelas: ParcelaDetalhe[];
}

export interface EditarParcelamentoEmLotePayload {
  descricaoBase: string;
  observacao: string;
  contaId: string | null;
  cartaoId: string | null;
  categoriaId: string | null;
  subCategoriaId: string | null;
  dataInicialParcelamento: string;
  alterarParcelasEfetivadas: boolean;
}

export interface OpcaoVinculoLancamento {
  id: string;
  nome: string;
}

export interface PropostaLancamento {
  textoOriginal: string;
  chaveConfirmacao: string;
  tipo: number | null;
  descricao: string | null;
  valorTotal: number | null;
  parcelado: boolean | null;
  quantidadeParcelas: number | null;
  dataLancamento: string | null;
  dataVencimento: string | null;
  dataEfetivacao: string | null;
  statusLancamento: number | null;
  cartaoMencionado: string | null;
  contaMencionada: string | null;
  opcoesCartao: OpcaoVinculoLancamento[];
  opcoesConta: OpcaoVinculoLancamento[];
  categoriaSugeridaId: string | null;
  categoriaSugerida: string | null;
  usaCartao: boolean;
  usaConta: boolean;
  pendencias: string[];
}

export interface PreviaLancamento {
  valorTotal: number;
  cartao: string | null;
  primeiroVencimento: string;
  parcelas: { numero: number; valor: number; vencimento: string }[];
}
