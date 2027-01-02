import { ComponentProps, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface CampoNomeProps extends Omit<ComponentProps<typeof Input>, "value" | "onChange"> {
  rotulo?: string;
  valor: string;
  erro: string;
  ajuda: string;
  aoMudar: (valor: string) => void;
}

/** Campo de texto com uma linha de ajuda, que dá lugar ao erro. */
export function CampoNome({ rotulo = "Nome", valor, erro, ajuda, aoMudar, ...entrada }: CampoNomeProps) {
  const id = useId();

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        {...entrada}
        id={id}
        value={valor}
        aria-invalid={Boolean(erro)}
        aria-describedby={`${id}-ajuda`}
        className={cn(erro && "border-destructive")}
        onChange={(evento) => aoMudar(evento.target.value)}
      />
      <p id={`${id}-ajuda`} role={erro ? "alert" : undefined} className={cn("text-sm", erro ? "font-medium text-destructive" : "text-muted-foreground")}>
        {erro || ajuda}
      </p>
    </div>
  );
}
