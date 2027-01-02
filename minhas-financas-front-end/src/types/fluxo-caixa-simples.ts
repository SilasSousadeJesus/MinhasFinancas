export enum MomentoMes {
  Passado = 1,
  Atual = 2,
  Futuro = 3,
}

export interface ItemFluxoCaixa {
  id: string;
  descricao: string;
  dataVencimento: string;
  valor: number;
  realizado: boolean;
  atrasado: boolean;
}

export interface CategoriaFluxoCaixa {
  nome: string;
  total: number;
  /** Percentual do total de receitas ou de despesas. */
  parte: number;
  detalhe: string;
  itens: ItemFluxoCaixa[];
}

export interface LadoFluxoCaixa {
  total: number;
  /** Percentual já pago ou recebido. */
  parteRealizada: number;
  nota: string;
  categorias: CategoriaFluxoCaixa[];
}

export interface MesFluxoCaixa {
  ano: number;
  mes: number;
  momento: MomentoMes;
  sobra: number;
  frase: string;
  apoio: string | null;
  receitas: LadoFluxoCaixa;
  despesas: LadoFluxoCaixa;
}

export interface LeituraFluxoCaixa {
  meses: MesFluxoCaixa[];
}
