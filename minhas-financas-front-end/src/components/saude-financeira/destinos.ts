/** Rota e texto de cada ação sugerida. A ordem segue `DestinoAcaoSaudeFinanceira` da API. */
export const destinos = [
  { rota: "/lancamentos", texto: "Ver lançamentos" },
  { rota: "/lancamentos?situacao=atrasado&desde=2000-01-01", texto: "Ver contas atrasadas" },
  { rota: "/fluxo-de-caixa-simples", texto: "Ver fluxo de caixa" },
  { rota: "/patrimonio", texto: "Ver patrimônio" },
  { rota: "/perfil-financeiro", texto: "Ver perfil financeiro" },
  { rota: "/plano-estrategico-financeiro", texto: "Ver plano estratégico" },
];
