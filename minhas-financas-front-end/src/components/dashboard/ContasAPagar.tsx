"use client";

import Link from "next/link";
import { Check, Clock3, TriangleAlert } from "lucide-react";

import { AlvoEfetivacao } from "@/components/lancamentos/useEfetivacao";
import { Button } from "@/components/ui/button";
import { formatarDiaEMes, formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { VisaoMensalContaAPagar } from "@/types/dashboard";

interface ContasAPagarProps {
  contas: VisaoMensalContaAPagar[];
  pagas: VisaoMensalContaAPagar[];
  emAndamento: string | null;
  erro: string;
  aoPagar: (alvo: AlvoEfetivacao) => void;
  aoDesfazer: (alvo: AlvoEfetivacao) => void;
}

const estiloEtiqueta =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[13px] font-semibold leading-[18px]";

export function ContasAPagar({ contas, pagas, emAndamento, erro, aoPagar, aoDesfazer }: ContasAPagarProps) {
  const idsPagos = new Set(pagas.flatMap((conta) => conta.lancamentoIds));
  const itens = [
    ...contas.filter((conta) => !conta.lancamentoIds.some((id) => idsPagos.has(id))).map((conta) => ({ conta, paga: false })),
    ...pagas.map((conta) => ({ conta, paga: true })),
  ].sort((a, b) => a.conta.dataVencimento.localeCompare(b.conta.dataVencimento));

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold leading-6">Atrasadas e próximos 7 dias</h2>
        <Link href="/lancamentos" className="text-sm font-semibold text-primary underline underline-offset-[3px]">
          Ver lançamentos
        </Link>
      </div>

      {erro ? (
        <p role="alert" className="mt-4 rounded-md bg-saida-suave p-3 text-sm">
          {erro}
        </p>
      ) : null}

      {itens.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Nada atrasado e nada vence nos próximos 7 dias.</p>
      ) : (
        <ul className="mt-2 divide-y">
          {itens.map(({ conta, paga }) => {
            const alvo: AlvoEfetivacao = { ...conta, receita: false };
            const salvando = emAndamento === conta.lancamentoIds[0];

            return (
              <li
                key={conta.lancamentoIds.join()}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-4"
              >
                <div>
                  <p className="break-words font-semibold">{conta.descricao}</p>
                  <p className="text-sm text-muted-foreground">
                    {conta.atrasada ? "Venceu" : "Vence"} em {formatarDiaEMes(conta.dataVencimento)}
                  </p>
                </div>
                <p className="text-right font-semibold tabular-nums">{formatarReais(-conta.valor)}</p>
                <div>
                  <EtiquetaSituacao paga={paga} atrasada={conta.atrasada} />
                </div>
                <Button
                  variant={paga ? "ghost" : "outline"}
                  className={cn("h-11 min-w-[150px] justify-self-end px-3 font-semibold", paga && "text-primary")}
                  aria-label={`${paga ? "Desfazer pagamento" : "Marcar como pago"}: ${conta.descricao}`}
                  disabled={Boolean(emAndamento)}
                  onClick={() => (paga ? aoDesfazer(alvo) : aoPagar(alvo))}
                >
                  {salvando ? "Salvando..." : paga ? "Desfazer" : "Marcar como pago"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function EtiquetaSituacao({ paga, atrasada }: { paga: boolean; atrasada: boolean }) {
  if (paga) {
    return (
      <span className={cn(estiloEtiqueta, "bg-marca-suave")}>
        <Check className="h-3.5 w-3.5" aria-hidden />
        Pago
      </span>
    );
  }

  return atrasada ? (
    <span className={cn(estiloEtiqueta, "bg-saida-suave")}>
      <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
      Atrasado
    </span>
  ) : (
    <span className={cn(estiloEtiqueta, "shadow-[inset_0_0_0_1.5px_hsl(var(--linha-forte))]")}>
      <Clock3 className="h-3.5 w-3.5" aria-hidden />
      Pendente
    </span>
  );
}
