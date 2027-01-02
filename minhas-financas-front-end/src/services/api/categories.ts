import {
  CadastrarCategoriaPayload,
  CadastrarSubCategoriaPayload,
  CategoriaComUso,
  CategoriaResumo,
  EditarCategoriaPayload,
  EditarSubCategoriaPayload,
} from "@/types/categories";
import { apiRequest } from "./http";

// A tela de Configurações já mostra a espera no próprio lugar.
const loading = { enabled: false };

export function buscarCategorias(usuarioId: string, token: string) {
  return apiRequest<CategoriaResumo[]>(`/Categoria/BuscarTodosAsCategorias/${usuarioId}`, {
    method: "GET",
    token,
  });
}

export function buscarCategoriasComUso(usuarioId: string, token: string) {
  return apiRequest<CategoriaComUso[]>(`/Categoria/BuscarCategoriasComUso/${usuarioId}`, {
    method: "GET",
    token,
    loading,
  });
}

export function cadastrarCategoria(payload: CadastrarCategoriaPayload, token: string) {
  return apiRequest<null>("/Categoria/CadastrarCategoria", {
    method: "POST",
    token,
    loading,
    body: JSON.stringify(payload),
  });
}

export function editarCategoria(
  usuarioId: string,
  categoriaId: string,
  payload: EditarCategoriaPayload,
  token: string
) {
  return apiRequest<null>(`/Categoria/EditarCategoria/${usuarioId}/${categoriaId}`, {
    method: "PUT",
    token,
    loading,
    body: JSON.stringify(payload),
  });
}

export function deletarCategoria(usuarioId: string, categoriaId: string, destinoId: string | undefined, token: string) {
  return apiRequest<null>(`/Categoria/DeletarCategoria/${usuarioId}/${categoriaId}${comDestino(destinoId)}`, {
    method: "DELETE",
    token,
    loading,
  });
}

export function cadastrarSubCategoria(
  usuarioId: string,
  categoriaId: string,
  payload: CadastrarSubCategoriaPayload,
  token: string
) {
  return apiRequest<null>(`/Categoria/CadastrarSubCategoria/${usuarioId}/${categoriaId}`, {
    method: "POST",
    token,
    loading,
    body: JSON.stringify(payload),
  });
}

export function editarSubCategoria(
  usuarioId: string,
  categoriaId: string,
  subCategoriaId: string,
  payload: EditarSubCategoriaPayload,
  token: string
) {
  return apiRequest<null>(
    `/Categoria/EditarSubCategoria/${usuarioId}/${categoriaId}/${subCategoriaId}`,
    {
      method: "PUT",
      token,
      loading,
      body: JSON.stringify(payload),
    }
  );
}

export function deletarSubCategoria(
  usuarioId: string,
  categoriaId: string,
  subCategoriaId: string,
  destinoId: string | undefined,
  token: string
) {
  return apiRequest<null>(
    `/Categoria/DeletarSubCategoria/${usuarioId}/${categoriaId}/${subCategoriaId}${comDestino(destinoId)}`,
    {
      method: "DELETE",
      token,
      loading,
    }
  );
}

/** Quem recebe os lançamentos da categoria ou subcategoria que vai sair. */
function comDestino(destinoId?: string) {
  return destinoId ? `?destinoId=${destinoId}` : "";
}
