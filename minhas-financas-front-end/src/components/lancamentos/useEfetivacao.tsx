"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatarReais } from "@/lib/formatos";
import { useAuth } from "@/providers/auth-provider";
import { buscarContas } from "@/services/api/contas-cartoes";
import { desfazerEfetivacao, efetivarLancamentos } from "@/services/api/lancamentos";
import { ApiError } from "@/types/api";
import { ContaItem } from "@/types/contas-cartoes";

export interface AlvoEfetivacao {
  lancamentoIds: string[];
  descricao: string;
  valor: number;
  receita: boolean;
  contaId: string | null;
}

const SEM_CONTA = "sem-conta";

/**
 * Marca lançamentos como pagos ou recebidos. Quando falta a conta, abre o diálogo de escolha.
 * Quem usa precisa renderizar `dialogo`.
 */
export function useEfetivacao(aoConcluir: (alvo: AlvoEfetivacao, desfeito: boolean) => void | Promise<void>) {
  const { session } = useAuth();
  const [emAndamento, setEmAndamento] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [escolha, setEscolha] = useState<{ alvo: AlvoEfetivacao; contas: ContaItem[] } | null>(null);
  const [contaEscolhida, setContaEscolhida] = useState("");

  async function executar(alvo: AlvoEfetivacao, acao: (token: string) => Promise<boolean>, desfeito = false) {
    if (!session?.token || emAndamento) {
      return;
    }

    try {
      setEmAndamento(alvo.lancamentoIds[0]);
      setErro("");

      if (await acao(session.token)) {
        setEscolha(null);
        await aoConcluir(alvo, desfeito);
      }
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar. Confira sua conexão e tente de novo.");
    } finally {
      setEmAndamento(null);
    }
  }

  function efetivar(alvo: AlvoEfetivacao) {
    return executar(alvo, async (token) => {
      if (!alvo.contaId) {
        const contas = (await buscarContas(session!.usuario.id, token)).dados ?? [];

        if (contas.length > 0) {
          setContaEscolhida(contas.length === 1 ? contas[0].id : "");
          setEscolha({ alvo, contas });
          return false;
        }
      }

      await efetivarLancamentos({ lancamentoIds: alvo.lancamentoIds, contaId: alvo.contaId }, token);
      return true;
    });
  }

  function confirmarEscolha() {
    if (!escolha || !contaEscolhida) {
      return;
    }

    const semConta = contaEscolhida === SEM_CONTA;

    return executar(escolha.alvo, async (token) => {
      await efetivarLancamentos(
        { lancamentoIds: escolha.alvo.lancamentoIds, contaId: semConta ? null : contaEscolhida, semConta },
        token
      );
      return true;
    });
  }

  function desfazer(alvo: AlvoEfetivacao) {
    return executar(alvo, async (token) => {
      await desfazerEfetivacao(alvo.lancamentoIds, token);
      return true;
    }, true);
  }

  const receita = escolha?.alvo.receita;
  const dialogo = (
    <Dialog open={Boolean(escolha)} onOpenChange={(aberto) => !aberto && !emAndamento && setEscolha(null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{receita ? "Em qual conta entrou?" : "De qual conta saiu?"}</DialogTitle>
          <DialogDescription>
            {escolha
              ? `${escolha.alvo.descricao}, ${formatarReais(escolha.alvo.valor)}. O saldo da conta escolhida será atualizado.`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={contaEscolhida} onValueChange={setContaEscolhida} className="gap-2">
          {escolha?.contas.map((conta) => (
            <Label
              key={conta.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
            >
              <RadioGroupItem value={conta.id} />
              <span className="min-w-0 flex-1 truncate">{conta.nomeConta}</span>
              <span className="tabular-nums">{formatarReais(conta.saldo)}</span>
            </Label>
          ))}
          <Label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
            <RadioGroupItem value={SEM_CONTA} />
            <span>Nenhuma destas, não alterar saldo</span>
          </Label>
        </RadioGroup>

        {erro ? (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        ) : null}

        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="outline" onClick={() => setEscolha(null)} disabled={Boolean(emAndamento)}>
            Cancelar
          </Button>
          <Button onClick={confirmarEscolha} disabled={!contaEscolhida || Boolean(emAndamento)}>
            {emAndamento ? "Salvando..." : receita ? "Marcar como recebido" : "Marcar como pago"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { efetivar, desfazer, dialogo, emAndamento, erro: escolha ? "" : erro };
}
