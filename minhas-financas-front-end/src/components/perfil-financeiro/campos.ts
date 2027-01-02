import {
  CodigoItemPerfil,
  ConfiguracaoPerfilFinanceiro,
  ItemPerfil,
  LeituraPerfil,
  SalvarPerfilFinanceiroPayload,
} from "@/types/perfil-financeiro";

export interface CampoDoPerfil {
  nome: string;
  tipo: "meta" | "limite";
  pergunta: string;
  explicacao: string;
  unidade: string;
  /** Maior valor aceito no campo. */
  maximo: number;
  /** Fim da régua. Sem ele, só há o campo de texto. */
  regua?: number;
  inteiro?: boolean;
  aplicar: (valor: number) => Partial<SalvarPerfilFinanceiroPayload>;
}

export const campos: Record<CodigoItemPerfil, CampoDoPerfil> = {
  [CodigoItemPerfil.Economia]: {
    nome: "Guardar todo mês",
    tipo: "meta",
    pergunta: "Quanto da renda você quer guardar?",
    explicacao: "É a parte da renda que sobra depois das despesas do mês.",
    unidade: "% da renda",
    maximo: 100,
    regua: 60,
    aplicar: (valor) => ({ percentualEconomiaMensalDesejado: valor }),
  },
  [CodigoItemPerfil.Reserva]: {
    nome: "Reserva de emergência",
    tipo: "meta",
    pergunta: "Quantos meses de despesas você quer ter guardados?",
    explicacao: "Conta o dinheiro nas contas e os investimentos do seu patrimônio.",
    unidade: "meses",
    maximo: 120,
    regua: 24,
    inteiro: true,
    // A tela trata só os meses. O percentual antigo fica em 100% para não reduzir a meta.
    aplicar: (valor) => ({ mesesReservaEmergenciaDesejados: valor, percentualReservaEmergenciaDesejado: 100 }),
  },
  [CodigoItemPerfil.Patrimonio]: {
    nome: "Patrimônio que quero ter",
    tipo: "meta",
    pergunta: "Quanto você quer ter?",
    explicacao: "É a soma do que você tem, menos o que você deve.",
    unidade: "reais",
    maximo: 999_999_999,
    aplicar: (valor) => ({ patrimonioLiquidoAlvo: valor }),
  },
  [CodigoItemPerfil.Gastos]: {
    nome: "Gastos do mês",
    tipo: "limite",
    pergunta: "Até quanto da renda pode ir para despesas?",
    explicacao: "Soma as despesas do mês. O mesmo limite vale para as contas dos próximos meses.",
    unidade: "% da renda",
    maximo: 200,
    regua: 100,
    aplicar: (valor) => ({ percentualMaximoComprometimentoRenda: valor }),
  },
  [CodigoItemPerfil.Dividas]: {
    nome: "Dívidas",
    tipo: "limite",
    pergunta: "Até quanto as dívidas podem chegar?",
    explicacao:
      "Compara o que você deve com o que você tem no patrimônio. Financiamentos pesam menos do que empréstimos e parcelamentos.",
    unidade: "% do que você tem",
    maximo: 200,
    regua: 100,
    aplicar: (valor) => ({ percentualMaximoEndividamento: valor }),
  },
};

export function montarPayload(
  atual: ConfiguracaoPerfilFinanceiro,
  mudanca: Partial<SalvarPerfilFinanceiroPayload> = {}
): SalvarPerfilFinanceiroPayload {
  return {
    percentualEconomiaMensalDesejado: atual.percentualEconomiaMensalDesejado,
    percentualReservaEmergenciaDesejado: atual.percentualReservaEmergenciaDesejado,
    mesesReservaEmergenciaDesejados: atual.mesesReservaEmergenciaDesejados,
    percentualMaximoComprometimentoRenda: atual.percentualMaximoComprometimentoRenda,
    percentualMaximoEndividamento: atual.percentualMaximoEndividamento,
    percentualMinimoInvestimento: atual.percentualMinimoInvestimento,
    patrimonioLiquidoAlvo: atual.patrimonioLiquidoAlvo,
    observacao: atual.observacao,
    ...mudanca,
  };
}

/** Mensagem de erro do campo ou texto vazio. Campo vazio vale zero, que remove a meta ou o limite. */
export function conferirValor(texto: string, { maximo, inteiro }: CampoDoPerfil) {
  const valor = Number(texto);

  if (!(valor >= 0)) {
    return "Informe um valor positivo.";
  }

  if (valor > maximo) {
    return `Use um valor de até ${maximo.toLocaleString("pt-BR")}.`;
  }

  return inteiro && !Number.isInteger(valor) ? "Use um número inteiro." : "";
}

export function descreverPlano({ itens }: LeituraPerfil) {
  const frases: Partial<Record<CodigoItemPerfil, (item: ItemPerfil) => string>> = {
    [CodigoItemPerfil.Economia]: ({ resumo }) => `guardar ${resumo}`,
    [CodigoItemPerfil.Reserva]: ({ resumo }) => `ter ${resumo.replace("de despesas", "de reserva").replace(" ", "\u00a0")}`,
    [CodigoItemPerfil.Patrimonio]: ({ resumo }) => `chegar a ${resumo}`,
  };
  const partes = itens.flatMap((item) => (item.alvo > 0 ? frases[item.codigo]?.(item) ?? [] : []));

  if (partes.length === 0) {
    return "Defina suas metas para acompanhar o seu avanço.";
  }

  const texto = new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(partes);
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`;
}
