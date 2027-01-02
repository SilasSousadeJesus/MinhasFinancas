import { Check, CircleCheck, Pencil, TriangleAlert } from "lucide-react";

import { nomeDaPrioridade } from "@/components/plano-estrategico-financeiro/objetivos";
import { Button } from "@/components/ui/button";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { LeituraObjetivoPlano, ObjetivoPlanoEstrategico, SituacaoObjetivoPlano } from "@/types/plano-estrategico-financeiro";

interface CartaoDoObjetivoProps {
  posicao: number;
  objetivo: ObjetivoPlanoEstrategico;
  leitura: LeituraObjetivoPlano;
  ocupado: boolean;
  aoAtualizarValor: () => void;
  aoConcluir: () => void;
  aoEditar: () => void;
}

export function CartaoDoObjetivo({ posicao, objetivo, leitura, ocupado, aoAtualizarValor, aoConcluir, aoEditar }: CartaoDoObjetivoProps) {
  const { titulo, valorAlvo, valorAtual } = objetivo;
  const { percentual, prazo, valorPorMes, aviso, situacao } = leitura;
  const atingido = situacao === SituacaoObjetivoPlano.ValorAtingido;
  const IconeDoAviso = atingido ? CircleCheck : TriangleAlert;

  return (
    <li className="grid grid-cols-1 items-start gap-x-4 gap-y-4 rounded-xl border bg-card p-4 md:grid-cols-[36px_minmax(0,1fr)_auto] md:p-6">
      <span aria-hidden className="hidden h-9 w-9 place-items-center rounded-full bg-accent font-titulo text-[17px] font-bold md:grid">
        {posicao}
      </span>

      <div className="grid min-w-0 grid-cols-1 gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 md:min-h-9">
          <h3 className="min-w-0 break-words text-lg font-semibold leading-6">{titulo}</h3>
          <span className="rounded-full bg-secondary px-2.5 py-[3px] text-[13px] font-semibold leading-[18px]">
            Prioridade {nomeDaPrioridade[objetivo.prioridade].toLowerCase()}
          </span>
        </div>
        {objetivo.descricao ? <p className="line-clamp-3 whitespace-pre-line break-words text-muted-foreground">{objetivo.descricao}</p> : null}

        {valorAlvo && percentual !== null ? (
          <>
            <div role="img" aria-label={`${percentual}% do valor`} className="h-3 rounded-full bg-secondary ring-1 ring-inset ring-border">
              <i className="block h-full rounded-full bg-primary" style={{ width: `${percentual}%` }} />
            </div>
            <dl className="flex flex-wrap gap-x-8 gap-y-2 tabular-nums">
              <Numero rotulo="Até agora">
                <b className="font-semibold">{formatarReais(valorAtual ?? 0)}</b> de {formatarReais(valorAlvo)}
              </Numero>
              <Numero rotulo="Prazo">{prazo ? <b className="font-semibold">{prazo}</b> : "Sem prazo definido"}</Numero>
              {valorPorMes ? (
                <Numero rotulo="Para chegar no prazo">
                  <b className="font-semibold">{formatarReais(valorPorMes)} por mês</b>
                </Numero>
              ) : null}
            </dl>
          </>
        ) : (
          <p className="text-muted-foreground">{prazo ? `Até ${prazo}. Sem valor definido.` : "Sem valor e sem prazo definidos."}</p>
        )}

        {aviso ? (
          <p className={cn("flex gap-3 rounded-md px-4 py-3", atingido ? "bg-accent" : "bg-atencao-suave")}>
            <IconeDoAviso className={cn("mt-0.5 h-5 w-5 shrink-0", atingido ? "text-primary" : "text-atencao")} aria-hidden />
            <span className="min-w-0">{aviso}</span>
          </p>
        ) : null}
      </div>

      <div className="flex gap-2">
        {valorAlvo && !atingido ? (
          <Button variant="outline" className="h-11 flex-1 bg-card font-semibold" aria-label={`Atualizar valor: ${titulo}`} disabled={ocupado} onClick={aoAtualizarValor}>
            Atualizar valor
          </Button>
        ) : (
          <Button variant="outline" className="h-11 flex-1 gap-2 bg-card font-semibold" aria-label={`Concluir: ${titulo}`} disabled={ocupado} onClick={aoConcluir}>
            <Check className="h-[18px] w-[18px]" aria-hidden />
            Concluir
          </Button>
        )}
        <Button variant="outline" size="icon" className="h-11 w-11 shrink-0 bg-card" aria-label={`Editar: ${titulo}`} disabled={ocupado} onClick={aoEditar}>
          <Pencil className="h-[18px] w-[18px]" aria-hidden />
        </Button>
      </div>
    </li>
  );
}

function Numero({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{rotulo}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
