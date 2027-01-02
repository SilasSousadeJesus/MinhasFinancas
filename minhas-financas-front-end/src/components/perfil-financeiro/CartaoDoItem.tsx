import { Pencil } from "lucide-react";

import { campos } from "@/components/perfil-financeiro/campos";
import { BarraDoItem, SeloDoItem } from "@/components/perfil-financeiro/SituacaoDoItem";
import { Button } from "@/components/ui/button";
import { ItemPerfil } from "@/types/perfil-financeiro";

export function CartaoDoItem({ item, aoMudar }: { item: ItemPerfil; aoMudar: () => void }) {
  const { nome, tipo } = campos[item.codigo];

  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-xl border bg-card p-4 md:p-6">
      <div className="grid justify-items-start gap-2">
        <h3 className="font-sans text-base font-semibold leading-6">{nome}</h3>
        <SeloDoItem item={item} />
      </div>
      <div>
        <p className="break-words font-titulo text-2xl font-bold leading-[30px] tabular-nums">{item.resumo}</p>
        <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">{item.detalhe}</p>
      </div>
      <BarraDoItem item={item} />
      <div className="flex-1 text-sm text-muted-foreground">
        {item.hoje ? <p className="text-[15px] font-semibold tabular-nums text-foreground">Hoje: {item.hoje}</p> : null}
        <p className="break-words">{item.frase}</p>
      </div>
      <Button
        variant="outline"
        className="h-11 w-full gap-2 bg-card font-semibold sm:w-auto sm:self-start"
        aria-label={`${item.alvo > 0 ? "Mudar" : "Definir"} ${tipo}: ${nome}`}
        onClick={aoMudar}
      >
        <Pencil className="h-[18px] w-[18px]" aria-hidden />
        {item.alvo > 0 ? "Mudar" : "Definir"} {tipo}
      </Button>
    </article>
  );
}
