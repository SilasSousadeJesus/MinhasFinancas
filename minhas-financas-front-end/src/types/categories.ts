export type TipoCategoria = 0 | 1 | 2 | 3;

export interface SubCategoriaResumo {
  id: string;
  nomeSubCategoria: string;
  categoriaId: string;
}

export interface CategoriaResumo {
  id: string;
  nomeCategoria: string;
  icone: string;
  tipo: TipoCategoria;
  usuarioId?: string | null;
  subCategorias?: SubCategoriaResumo[] | null;
}

export interface SubCategoriaComUso {
  id: string;
  nomeSubCategoria: string;
  quantidadeLancamentos: number;
}

export interface CategoriaComUso {
  id: string;
  nomeCategoria: string;
  icone: string;
  tipo: TipoCategoria;
  quantidadeLancamentos: number;
  subCategorias: SubCategoriaComUso[];
}

export interface EditarCategoriaPayload {
  nomeCategoria: string;
  icone: string;
  tipo: TipoCategoria;
  usuarioId: string;
}

export interface CadastrarCategoriaPayload extends EditarCategoriaPayload {
  subCategorias: string[];
}

export interface CadastrarSubCategoriaPayload {
  nomeSubCategoria: string;
  categoriaId: string;
}

export interface EditarSubCategoriaPayload extends CadastrarSubCategoriaPayload {
  id: string;
}
