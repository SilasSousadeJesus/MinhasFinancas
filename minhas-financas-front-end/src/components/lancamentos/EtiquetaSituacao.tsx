import { Ban, Check, Clock3, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

export type Situacao = "concluido" | "pendente" | "atrasado" | "cancelado";

const aparencia = {
  concluido: { Icone: Check, classe: "bg-marca-suave" },
  pendente: { Icone: Clock3, classe: "shadow-[inset_0_0_0_1.5px_hsl(var(--linha-forte))]" },
  atrasado: { Icone: TriangleAlert, classe: "bg-saida-suave" },
  cancelado: { Icone: Ban, classe: "bg-superficie-suave text-muted-foreground" },
};

export function EtiquetaSituacao({ situacao, children }: { situacao: Situacao; children: string }) {
  const { Icone, classe } = aparencia[situacao];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[13px] font-semibold leading-[18px]",
        classe
      )}
    >
      <Icone className="h-3.5 w-3.5" aria-hidden />
      {children}
    </span>
  );
}
