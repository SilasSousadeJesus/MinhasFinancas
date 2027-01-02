import { Mudanca } from "@/types/mudanca";

export enum PrioridadeObjetivoPlanoEstrategico {
  Baixa = 0,
  Media = 1,
  Alta = 2,
  Critica = 3,
}

export enum StatusObjetivoPlanoEstrategico {
  Planejado = 0,
  EmAndamento = 1,
  Concluido = 2,
  Cancelado = 3,
}

export enum SituacaoObjetivoPlano {
  Aberto = 1,
  ValorAtingido = 2,
  PrazoVencido = 3,
  Concluido = 4,
  Cancelado = 5,
}

export interface ObjetivoPlanoEstrategico {
  /** Muda a cada gravação do plano. Vazio em um objetivo novo. */
  id?: string | null;
  titulo: string;
  descricao?: string | null;
  prioridade: PrioridadeObjetivoPlanoEstrategico;
  status: StatusObjetivoPlanoEstrategico;
  ordem: number;
  dataAlvo?: string | null;
  valorAlvo?: number | null;
  valorAtual?: number | null;
  observacao?: string | null;
}

export interface SalvarPlanoEstrategicoFinanceiroPayload {
  nome: string;
  descricao?: string | null;
  observacao?: string | null;
  objetivos: ObjetivoPlanoEstrategico[];
}

export interface PlanoEstrategicoFinanceiroDetalhe extends SalvarPlanoEstrategicoFinanceiroPayload {
  id: string;
}

export interface LeituraObjetivoPlano {
  id: string;
  situacao: SituacaoObjetivoPlano;
  percentual: number | null;
  valorPorMes: number | null;
  prazo: string | null;
  aviso: string | null;
}

export interface LeituraPlanoEstrategico {
  frase: string;
  apoio: string;
  mes: string;
  pedePorMes: number;
  /** Nula quando não há renda registrada no mês. */
  sobraDoMes: number | null;
  /** Abertos primeiro, por prioridade e prazo. */
  objetivos: LeituraObjetivoPlano[];
}

export interface VisaoGeralPlanoEstrategico {
  plano: PlanoEstrategicoFinanceiroDetalhe | null;
  leitura: LeituraPlanoEstrategico | null;
  mudancas: Mudanca[];
}

export type SimularObjetivoPayload = Pick<ObjetivoPlanoEstrategico, "valorAlvo" | "valorAtual" | "dataAlvo">;

export interface PreviaObjetivoPlano {
  valorPorMes: number | null;
  frase: string | null;
}
