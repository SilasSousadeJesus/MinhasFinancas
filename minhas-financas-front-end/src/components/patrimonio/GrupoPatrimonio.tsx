import { ChevronRight, Clock3 } from "lucide-react";

import { descreverItem, haQuantoTempo, Lado } from "@/components/patrimonio/textos";
import { formatarReais } from "@/lib/formatos";
import { ItemPatrimonio } from "@/types/patrimonio";

const CORES = 6;
/** As dívidas começam em outra cor para não repetir as dos primeiros bens. */
const PRIMEIRA_COR: Record<Lado, number> = { bem: 0, divida: 3 };

interface GrupoPatrimonioProps {
  lado: Lado;
  titulo: string;
  total: number;
  itens: ItemPatrimonio[];
  vazio: string;
  aoAbrir: (item: ItemPatrimonio) => void;
}

export function GrupoPatrimonio({ lado, titulo, total, itens, vazio, aoAbrir }: GrupoPatrimonioProps) {
  const cor = (indice: number) => `hsl(var(--categoria-${((indice + PRIMEIRA_COR[lado]) % CORES) + 1}))`;

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="grid gap-4 px-4 py-5 md:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-lg font-semibold leading-6">{titulo}</h2>
          <span className="font-titulo text-[22px] font-semibold leading-7 tabular-nums">{formatarReais(total)}</span>
        </div>
        {total > 0 ? (
          <div aria-hidden className="flex h-3 gap-[3px]">
            {itens.map((item, indice) =>
              item.percentual > 0 ? (
                <i
                  key={item.id}
                  className="min-w-1 rounded-[3px]"
                  style={{ flex: `${item.percentual} 1 0`, background: cor(indice) }}
                />
              ) : null
            )}
          </div>
        ) : null}
      </div>
      {itens.length === 0 ? <p className="border-t px-4 py-5 text-muted-foreground md:px-6">{vazio}</p> : null}
      <ul>
        {itens.map((item, indice) => (
          <li key={item.id} className="border-t">
            <button
              type="button"
              className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-6"
              onClick={() => aoAbrir(item)}
            >
              <i aria-hidden className="mt-1.5 h-3 w-3 shrink-0 rounded-[3px]" style={{ background: cor(indice) }} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap justify-between gap-x-3">
                  <b className="min-w-0 break-words font-semibold">{item.nome}</b>
                  <span className="ml-auto font-titulo text-lg font-semibold leading-6 tabular-nums">
                    {formatarReais(item.valor)}
                  </span>
                </span>
                <span className="block text-sm text-muted-foreground">{descreverItem(item, lado)}</span>
                {item.mesesSemAtualizar ? (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-atencao-suave px-2.5 py-1 text-[13px] font-semibold leading-[18px]">
                    <Clock3 className="h-4 w-4 shrink-0 text-atencao" aria-hidden />
                    {haQuantoTempo(item.mesesSemAtualizar)}
                  </span>
                ) : null}
              </span>
              <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
