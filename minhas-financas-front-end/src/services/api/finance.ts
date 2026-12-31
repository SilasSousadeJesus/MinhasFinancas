import { PreviaLancamento, PropostaLancamento } from "@/types/lancamentos";
import {
  CadastrarLancamentoPayload,
  CartaoResumo,
  ContaResumo,
} from "@/types/finance";
import { CategoriaResumo } from "@/types/categories";
import { apiRequest } from "./http";

export function buscarContas(usuarioId: string, token: string) {
  return apiRequest<ContaResumo[]>(`/Conta/BuscarTodosAsContas/${usuarioId}`, {
    method: "GET",
    token,
  });
}

export function buscarCartoes(usuarioId: string, token: string) {
  return apiRequest<CartaoResumo[]>(`/Cartao/BuscarTodosOsCartoes/${usuarioId}`, {
    method: "GET",
    token,
  });
}

export function buscarCategorias(usuarioId: string, token: string) {
  return apiRequest<CategoriaResumo[]>(`/Categoria/BuscarTodosAsCategorias/${usuarioId}`, {
    method: "GET",
    token,
  });
}

export function cadastrarLancamento(
  payload: CadastrarLancamentoPayload,
  token: string,
  chaveConfirmacao?: string
) {
  return apiRequest<null>("/Lancamento/CadastrarLancamento", {
    method: "POST",
    token,
    headers: chaveConfirmacao ? { "X-Confirmacao-Lancamento": chaveConfirmacao } : undefined,
    body: JSON.stringify(payload),
  });
}


export function interpretarLancamento(texto: string, token: string, signal: AbortSignal) {
  return apiRequest<PropostaLancamento>("/Lancamento/InterpretarTexto", {
    method: "POST",
    token,
    signal,
    body: JSON.stringify({ texto }),
  });
}

export function preverLancamento(
  payload: string,
  chaveConfirmacao: string,
  token: string,
  signal: AbortSignal
) {
  return apiRequest<PreviaLancamento>("/Lancamento/PreverLancamentoPorTexto", {
    method: "POST",
    token,
    headers: { "X-Confirmacao-Lancamento": chaveConfirmacao },
    signal,
    body: payload,
    loading: { enabled: false },
  });
}