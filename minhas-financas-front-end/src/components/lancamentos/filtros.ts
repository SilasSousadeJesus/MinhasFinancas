import { FiltroLancamentosParams } from "@/types/lancamentos";

export const TODOS = "todos";

export interface FiltrosLancamentos {
  /** Primeiro dia do mês, no formato AAAA-MM-DD. Vale quando não há período de vencimento. */
  mes: string;
  busca: string;
  tipo: string;
  situacao: string;
  categoriaId: string;
  /** `conta:<id>` ou `cartao:<id>`. */
  origem: string;
  vencimentoDe: string;
  vencimentoAte: string;
  lancamentoDe: string;
  lancamentoAte: string;
  efetivacaoDe: string;
  efetivacaoAte: string;
}

export interface ConsultaLancamentos {
  filtros: FiltrosLancamentos;
  ordenarPor: "data" | "valor";
  direcao: "asc" | "desc";
  pagina: number;
  tamanhoPagina: number;
}

export interface Opcao {
  valor: string;
  nome: string;
}

export const opcoesTipo: Opcao[] = [
  { valor: "0", nome: "Despesa" },
  { valor: "1", nome: "Receita" },
  { valor: "2", nome: "Investimento" },
  { valor: "4", nome: "Transferência" },
];

export const opcoesSituacao: Opcao[] = [
  { valor: "0", nome: "Pendente" },
  { valor: "atrasado", nome: "Atrasado" },
  { valor: "1", nome: "Pago" },
  { valor: "2", nome: "Recebido" },
  { valor: "3", nome: "Cancelado" },
];

export const periodos = [
  { de: "vencimentoDe", ate: "vencimentoAte", titulo: "Vencimento", etiqueta: "Vencimento" },
  { de: "lancamentoDe", ate: "lancamentoAte", titulo: "Data do lançamento", etiqueta: "Lançado" },
  { de: "efetivacaoDe", ate: "efetivacaoAte", titulo: "Pagamento ou recebimento", etiqueta: "Pago ou recebido" },
] as const;

const semFiltros: Omit<FiltrosLancamentos, "mes"> = {
  busca: "",
  tipo: TODOS,
  situacao: TODOS,
  categoriaId: TODOS,
  origem: TODOS,
  vencimentoDe: "",
  vencimentoAte: "",
  lancamentoDe: "",
  lancamentoAte: "",
  efetivacaoDe: "",
  efetivacaoAte: "",
};

function paraDataIso(data: Date) {
  return [data.getFullYear(), data.getMonth() + 1, data.getDate()].map((parte) => String(parte).padStart(2, "0")).join("-");
}

function deslocarMes(mes: string, meses: number, dia = 1) {
  const [ano, numero] = mes.split("-").map(Number);
  return paraDataIso(new Date(ano, numero - 1 + meses, dia));
}

export function criarConsultaInicial(filtros?: Partial<FiltrosLancamentos>): ConsultaLancamentos {
  return {
    filtros: { ...semFiltros, mes: deslocarMes(paraDataIso(new Date()), 0), ...filtros },
    ordenarPor: "data",
    direcao: "asc",
    pagina: 1,
    tamanhoPagina: 20,
  };
}

/** Mantém o mês escolhido. */
export function limparFiltros({ mes }: FiltrosLancamentos): FiltrosLancamentos {
  return { ...semFiltros, mes };
}

export function mudarMes(filtros: FiltrosLancamentos, meses: number): FiltrosLancamentos {
  return { ...filtros, mes: deslocarMes(filtros.mes, meses), vencimentoDe: "", vencimentoAte: "" };
}

export function temPeriodoDeVencimento(filtros: FiltrosLancamentos) {
  return Boolean(filtros.vencimentoDe || filtros.vencimentoAte);
}

export function nomeDoMes(mes: string) {
  const [ano, numero] = mes.split("-").map(Number);
  const nome = new Date(ano, numero - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${ano}`;
}

export function converterParaBusca(consulta: ConsultaLancamentos): FiltroLancamentosParams {
  const { filtros, ...paginacao } = consulta;
  const escolhido = (valor: string) => (valor === TODOS ? undefined : valor);
  const origem = (prefixo: string) =>
    filtros.origem.startsWith(prefixo) ? filtros.origem.slice(prefixo.length) : undefined;
  const periodoLivre = temPeriodoDeVencimento(filtros);
  const atrasados = filtros.situacao === "atrasado";

  return {
    ...paginacao,
    buscaDescricao: filtros.busca.trim() || undefined,
    tipo: escolhido(filtros.tipo),
    categoriaId: escolhido(filtros.categoriaId),
    contaId: origem("conta:"),
    cartaoId: origem("cartao:"),
    statusLancamento: atrasados ? undefined : escolhido(filtros.situacao),
    atrasados: atrasados || undefined,
    dataInicialVencimento: periodoLivre ? filtros.vencimentoDe || undefined : filtros.mes,
    dataFinalVencimento: periodoLivre ? filtros.vencimentoAte || undefined : deslocarMes(filtros.mes, 1, 0),
    dataInicialLancamento: filtros.lancamentoDe || undefined,
    dataFinalLancamento: filtros.lancamentoAte || undefined,
    dataInicialEfetivacao: filtros.efetivacaoDe || undefined,
    dataFinalEfetivacao: filtros.efetivacaoAte || undefined,
  };
}

export interface FiltroEmUso {
  nome: string;
  remover: Partial<FiltrosLancamentos>;
}

export function listarFiltrosEmUso(
  filtros: FiltrosLancamentos,
  categorias: Opcao[],
  origens: Opcao[]
): FiltroEmUso[] {
  const escolhas = [
    { campo: "tipo", opcoes: opcoesTipo },
    { campo: "situacao", opcoes: opcoesSituacao },
    { campo: "categoriaId", opcoes: categorias },
    { campo: "origem", opcoes: origens },
  ] as const;
  const curta = (data: string) => data.split("-").reverse().join("/");

  return [
    ...escolhas
      .filter(({ campo }) => filtros[campo] !== TODOS)
      .map(({ campo, opcoes }) => ({
        nome: opcoes.find((opcao) => opcao.valor === filtros[campo])?.nome ?? "Item não encontrado",
        remover: { [campo]: TODOS },
      })),
    ...periodos
      .filter(({ de, ate }) => filtros[de] || filtros[ate])
      .map(({ de, ate, etiqueta }) => ({
        nome: [etiqueta, filtros[de] && `desde ${curta(filtros[de])}`, filtros[ate] && `até ${curta(filtros[ate])}`]
          .filter(Boolean)
          .join(" "),
        remover: { [de]: "", [ate]: "" },
      })),
  ];
}
