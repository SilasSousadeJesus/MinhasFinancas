import { CategoriaComUso, SubCategoriaComUso, TipoCategoria } from "@/types/categories";

export const LIMITE_NOME = 20;

export const tiposDeCategoria: Array<{ valor: TipoCategoria; nome: string; singular: string; icone: string }> = [
  { valor: 0, nome: "Despesas", singular: "despesa", icone: "Despesa.png" },
  { valor: 1, nome: "Receitas", singular: "receita", icone: "Receita.png" },
  { valor: 2, nome: "Investimentos", singular: "investimento", icone: "Investimento.png" },
];

export type AlvoDaExclusao = { categoria: CategoriaComUso; subCategoria?: SubCategoriaComUso };

/** O que o painel lateral está mostrando. */
export type Edicao =
  | { modo: "categoria"; categoria?: CategoriaComUso }
  | { modo: "subcategoria"; categoria: CategoriaComUso; subCategoria?: SubCategoriaComUso }
  | ({ modo: "mover" } & AlvoDaExclusao);

export function semAcento(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function contarLancamentos(quantidade: number) {
  return quantidade === 0 ? "Sem lançamentos" : quantidade === 1 ? "1 lançamento" : `${quantidade.toLocaleString("pt-BR")} lançamentos`;
}

export function emOrdem<T>(itens: T[], nome: (item: T) => string) {
  return [...itens].sort((a, b) => nome(a).localeCompare(nome(b), "pt-BR"));
}

/** Devolve o problema do nome, ou vazio quando ele pode ser usado. */
export function conferirNome(nome: string, usados: string[], onde = "") {
  const limpo = nome.trim();
  if (limpo.length < 2) return "Digite um nome com pelo menos 2 letras.";
  if (limpo.length > LIMITE_NOME) return `Use até ${LIMITE_NOME} caracteres.`;
  const repetido = usados.find((usado) => semAcento(usado) === semAcento(limpo));
  return repetido ? `Você já tem ${repetido}${onde}. Escolha outro nome.` : "";
}

/** Separa por vírgula, sem vazios. */
export function separarNomes(texto: string) {
  return texto.split(",").map((nome) => nome.trim()).filter(Boolean);
}

export function conferirSubCategorias(texto: string) {
  const nomes = separarNomes(texto);
  const foraDoLimite = nomes.find((nome) => nome.length < 2 || nome.length > LIMITE_NOME);
  if (foraDoLimite) return `“${foraDoLimite}” precisa ter de 2 a ${LIMITE_NOME} caracteres.`;
  const repetido = nomes.find((nome, posicao) => nomes.findIndex((outro) => semAcento(outro) === semAcento(nome)) !== posicao);
  return repetido ? `${repetido} aparece mais de uma vez.` : "";
}
