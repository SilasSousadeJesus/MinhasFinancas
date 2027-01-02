import { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SegmentosProps<T extends string | number> {
  rotulo: string;
  opcoes: Array<{ valor: T; nome: ReactNode }>;
  valor: T | undefined;
  aoEscolher: (valor: T) => void;
  className?: string;
}

/** Escolha única entre poucas opções, todas visíveis. */
export function Segmentos<T extends string | number>({ rotulo, opcoes, valor, aoEscolher, className }: SegmentosProps<T>) {
  return (
    <div role="group" aria-label={rotulo} className={cn("flex rounded-md border bg-muted p-1", className)}>
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          aria-pressed={opcao.valor === valor}
          onClick={() => aoEscolher(opcao.valor)}
          className={cn(
            "min-h-10 flex-1 whitespace-nowrap rounded-md px-1.5 text-sm font-semibold text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring min-[400px]:px-3.5 min-[400px]:text-[15px]",
            opcao.valor === valor && "bg-card text-foreground shadow-[0_0_0_1px_hsl(var(--linha-forte))]"
          )}
        >
          {opcao.nome}
        </button>
      ))}
    </div>
  );
}
