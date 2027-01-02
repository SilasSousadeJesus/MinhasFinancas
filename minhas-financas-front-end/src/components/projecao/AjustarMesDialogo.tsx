"use client";

import { FormEvent, useEffect, useState } from "react";

import { CampoValor, lerValor } from "@/components/projecao/ProjecaoPainel";
import { mesNaFrase } from "@/components/projecao/situacao";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/types/api";
import { LinhaResultadoProjecao } from "@/types/projecao";

export interface AjusteDoMes {
  rendaExtra: number;
  /** Ausente quando a projeção usa as despesas lançadas. */
  despesas?: number;
}

interface AjustarMesDialogoProps {
  linha: LinhaResultadoProjecao | null;
  aoFechar: () => void;
  aoSalvar: (linha: LinhaResultadoProjecao, ajuste: AjusteDoMes) => Promise<void>;
}

export function AjustarMesDialogo({ linha, aoFechar, aoSalvar }: AjustarMesDialogoProps) {
  // O último mês continua no diálogo enquanto ele fecha.
  const [mes, setMes] = useState(linha);
  const [rendaExtra, setRendaExtra] = useState("");
  const [despesas, setDespesas] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (linha) {
      setMes(linha);
      setRendaExtra(linha.rendaExtraMensal ? String(linha.rendaExtraMensal) : "");
      setDespesas(String(linha.dividasTotais));
      setErro("");
    }
  }, [linha]);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const extra = lerValor(rendaExtra);
    const saida = lerValor(despesas);
    if (!linha || extra === null || saida === null) {
      setErro("Confira os valores. Eles não podem ser negativos.");
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(linha, { rendaExtra: extra, despesas: linha.dividasEditaveis ? saida : undefined });
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível ajustar o mês. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={linha !== null} onOpenChange={(aberto) => !aberto && !salvando && aoFechar()}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-xl bg-card sm:max-w-[440px]">
        <DialogHeader className="text-left">
          <DialogTitle className="pr-6 text-[22px] leading-7">Ajustar {mes ? mesNaFrase(mes.mesReferencia) : "o mês"}</DialogTitle>
          <DialogDescription className="text-[15px]">A mudança vale só para este mês.</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={enviar}>
          <div className="grid gap-2">
            <Label htmlFor="ajuste-renda" className="text-[15px] font-semibold">
              Renda extra no mês (R$)
            </Label>
            <CampoValor
              id="ajuste-renda"
              className="h-11 text-[15px] tabular-nums"
              aria-describedby="ajuste-renda-ajuda"
              value={rendaExtra}
              onChange={(evento) => setRendaExtra(evento.target.value)}
            />
            <p id="ajuste-renda-ajuda" className="text-sm text-muted-foreground">
              Ex.: décimo terceiro, férias ou uma venda.
            </p>
          </div>
          {mes?.dividasEditaveis ? (
            <div className="grid gap-2">
              <Label htmlFor="ajuste-despesas" className="text-[15px] font-semibold">
                Despesas no mês (R$)
              </Label>
              <CampoValor
                id="ajuste-despesas"
                className="h-11 text-[15px] tabular-nums"
                value={despesas}
                onChange={(evento) => setDespesas(evento.target.value)}
              />
            </div>
          ) : (
            <p className="rounded-md bg-muted p-3 text-sm">As despesas deste mês vêm dos seus lançamentos.</p>
          )}
          {erro ? (
            <p role="alert" className="rounded-md bg-saida-suave p-3 text-sm">
              {erro}
            </p>
          ) : null}
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button type="button" variant="ghost" className="h-11 font-semibold text-primary" disabled={salvando} onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type="submit" className="h-11 font-semibold" disabled={salvando}>
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
