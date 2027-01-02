import { Check, CircleDashed, Clock3, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { ItemPerfil, SituacaoItemPerfil } from "@/types/perfil-financeiro";

const visual = {
  [SituacaoItemPerfil.EmDia]: { icone: Check, classe: "bg-accent" },
  [SituacaoItemPerfil.EmAndamento]: { icone: Clock3, classe: "ring-[1.5px] ring-inset ring-input" },
  [SituacaoItemPerfil.Fora]: { icone: TriangleAlert, classe: "bg-saida-suave" },
  [SituacaoItemPerfil.SemAlvo]: { icone: CircleDashed, classe: "ring-[1.5px] ring-inset ring-input" },
  [SituacaoItemPerfil.SemDados]: { icone: CircleDashed, classe: "ring-[1.5px] ring-inset ring-input" },
};

export function SeloDoItem({ item }: { item: ItemPerfil }) {
  const { icone: Icone, classe } = visual[item.situacao];

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[13px] font-semibold leading-[18px]", classe)}>
      <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {item.rotulo}
    </span>
  );
}

/** Barra com a situação de hoje. O traço marca a meta ou o limite. */
export function BarraDoItem({ item }: { item: ItemPerfil }) {
  return (
    <div aria-hidden className="relative my-0.5 h-3 rounded-full bg-secondary ring-1 ring-inset ring-border">
      {item.barra === null ? null : (
        <i
          className={cn("block h-full rounded-full", item.situacao === SituacaoItemPerfil.Fora ? "bg-saida" : "bg-primary")}
          style={{ width: `${item.barra}%` }}
        />
      )}
      {item.marcador === null ? null : (
        <i className="absolute -top-[5px] h-[22px] w-1 -translate-x-full rounded-sm bg-foreground" style={{ left: `${item.marcador}%` }} />
      )}
    </div>
  );
}
