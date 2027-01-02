import { CircleAlert, CircleCheck, Info } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ConteudoAviso {
  tipo: "erro" | "sucesso" | "informacao";
  titulo: string;
  texto: string;
}

const icones = { erro: CircleAlert, sucesso: CircleCheck, informacao: Info };

export function AvisoAcesso({ tipo, titulo, texto }: ConteudoAviso) {
  const Icone = icones[tipo];
  const erro = tipo === "erro";

  return (
    <div role={erro ? "alert" : "status"} className={cn("flex gap-3 rounded-md p-4", erro ? "bg-saida-suave" : "bg-entrada-suave")}>
      <Icone className={cn("mt-0.5 h-5 w-5 shrink-0", erro ? "text-saida" : "text-entrada")} aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold">{titulo}</p>
        <p>{texto}</p>
      </div>
    </div>
  );
}
