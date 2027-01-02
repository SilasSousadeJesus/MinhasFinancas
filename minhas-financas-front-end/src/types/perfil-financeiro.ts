export interface ConfiguracaoPerfilFinanceiro {
  id: string;
  dataInicioVigencia: string;
  dataFimVigencia: string | null;
  percentualEconomiaMensalDesejado: number;
  percentualReservaEmergenciaDesejado: number;
  mesesReservaEmergenciaDesejados: number;
  percentualMaximoComprometimentoRenda: number;
  percentualMaximoEndividamento: number;
  percentualMinimoInvestimento: number;
  patrimonioLiquidoAlvo: number | null;
  observacao: string | null;
  origemPerfilFinanceiro: "PerfilInicialSistema" | "PersonalizadoPeloUsuario";
  vigente: boolean;
}

export enum CodigoItemPerfil {
  Economia = 1,
  Reserva = 2,
  Patrimonio = 3,
  Gastos = 4,
  Dividas = 5,
}

export enum SituacaoItemPerfil {
  EmDia = 1,
  EmAndamento = 2,
  Fora = 3,
  SemAlvo = 4,
  SemDados = 5,
}

/** Meta ou limite comparado com hoje. Os valores e os textos vêm calculados da API. */
export interface ItemPerfil {
  codigo: CodigoItemPerfil;
  alvo: number;
  resumo: string;
  detalhe: string;
  hoje: string | null;
  frase: string;
  situacao: SituacaoItemPerfil;
  rotulo: string;
  barra: number | null;
  marcador: number | null;
}

export interface LeituraPerfil {
  definidos: number;
  emDia: number;
  itens: ItemPerfil[];
}

export interface MudancaPerfil {
  id: string;
  data: string;
  textos: string[];
}

export interface VisaoGeralPerfilFinanceiro {
  perfilId: string | null;
  usaPerfilFinanceiroInicial: boolean;
  configuracaoVigente: ConfiguracaoPerfilFinanceiro | null;
  historico: ConfiguracaoPerfilFinanceiro[];
  mudancas: MudancaPerfil[];
  leitura: LeituraPerfil | null;
}

export type SalvarPerfilFinanceiroPayload = Pick<
  ConfiguracaoPerfilFinanceiro,
  | "percentualEconomiaMensalDesejado"
  | "percentualReservaEmergenciaDesejado"
  | "mesesReservaEmergenciaDesejados"
  | "percentualMaximoComprometimentoRenda"
  | "percentualMaximoEndividamento"
  | "percentualMinimoInvestimento"
  | "patrimonioLiquidoAlvo"
  | "observacao"
>;
