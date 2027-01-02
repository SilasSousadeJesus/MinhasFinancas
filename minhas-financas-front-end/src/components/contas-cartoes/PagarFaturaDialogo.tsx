"use client";

import { useEffect, useState } from "react";

import { nomeDaFatura } from "@/components/contas-cartoes/faturas";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { ApiError } from "@/types/api";
import { CartaoItem, ContaItem, FaturaCartao } from "@/types/contas-cartoes";

const SEM_CONTA = "sem-conta";
const estiloOpcao =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-input px-3 py-2 text-[15px] has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent";

export interface FaturaParaPagar {
  cartao: CartaoItem;
  fatura: FaturaCartao;
}

interface PagarFaturaDialogoProps {
  alvo: FaturaParaPagar | null;
  contas: ContaItem[];
  aoFechar: () => void;
  aoPagar: (alvo: FaturaParaPagar, contaId: string | null, usarSempre: boolean) => Promise<void>;
}

export function PagarFaturaDialogo({ alvo, contas, aoFechar, aoPagar }: PagarFaturaDialogoProps) {
  const [escolha, setEscolha] = useState("");
  const [usarSempre, setUsarSempre] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (alvo) {
      setEscolha(alvo.cartao.contaPagamentoId ?? (contas.length === 0 ? SEM_CONTA : ""));
      setUsarSempre(false);
      setErro("");
    }
    // A escolha só recomeça quando outra fatura é aberta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo]);

  async function confirmar() {
    if (!alvo || !escolha) {
      return;
    }

    try {
      setSalvando(true);
      setErro("");
      await aoPagar(alvo, escolha === SEM_CONTA ? null : escolha, podeSalvarConta && usarSempre);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível registrar. Confira sua conexão e tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  const podeSalvarConta = Boolean(escolha) && escolha !== SEM_CONTA && escolha !== alvo?.cartao.contaPagamentoId;
  const compras = alvo?.fatura.lancamentoIds.length ?? 0;

  return (
    <Dialog open={Boolean(alvo)} onOpenChange={(aberto) => !aberto && !salvando && aoFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader className="text-left">
          <DialogTitle className="text-[22px] leading-7">
            {alvo ? `Pagar a ${nomeDaFatura(alvo.fatura.dataVencimento).toLowerCase()}?` : ""}
          </DialogTitle>
          <DialogDescription className="text-[15px]">
            {alvo
              ? `${alvo.cartao.nomeCartao}, ${formatarReais(alvo.fatura.valor)}. ${
                  compras === 1 ? "A compra fica como paga" : `As ${compras} compras ficam como pagas`
                }${contas.length > 0 ? " e o saldo da conta escolhida diminui" : ""}.`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={escolha} onValueChange={setEscolha} aria-label="Conta que paga" className="gap-2">
          {contas.map((conta) => (
            <Label key={conta.id} className={estiloOpcao}>
              <RadioGroupItem value={conta.id} />
              <span className="min-w-0 flex-1 truncate">{conta.nomeConta}</span>
              <span className="tabular-nums">{formatarReais(conta.saldo)}</span>
            </Label>
          ))}
          <Label className={estiloOpcao}>
            <RadioGroupItem value={SEM_CONTA} />
            <span>Não alterar saldo de nenhuma conta</span>
          </Label>
        </RadioGroup>

        {podeSalvarConta ? (
          <Label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-normal">
            <Checkbox checked={usarSempre} onCheckedChange={(marcado) => setUsarSempre(marcado === true)} />
            Usar sempre esta conta neste cartão
          </Label>
        ) : null}

        <p className="text-sm text-muted-foreground">
          Isso registra o pagamento no Minhas Finanças. O pagamento no banco é feito por você.
        </p>

        {erro ? (
          <p role="alert" className="rounded-md bg-saida-suave p-3 text-sm">
            {erro}
          </p>
        ) : null}

        <DialogFooter className="gap-3 sm:space-x-0">
          <Button variant="outline" className="h-11 font-semibold" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button className="h-11 font-semibold" onClick={confirmar} disabled={!escolha || salvando}>
            {salvando ? "Registrando..." : "Registrar pagamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
