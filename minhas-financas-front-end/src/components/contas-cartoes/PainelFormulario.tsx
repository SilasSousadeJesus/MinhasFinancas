"use client";

import { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface PainelFormularioProps {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  titulo: string;
  descricao: string;
  erro: string;
  salvando: boolean;
  rotuloSalvar?: string;
  rotuloSalvando?: string;
  aoEnviar: () => void;
  children: ReactNode;
}

/** Painel lateral com os campos no meio e as ações sempre visíveis no rodapé. */
export function PainelFormulario({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  erro,
  salvando,
  rotuloSalvar = "Salvar",
  rotuloSalvando = "Salvando...",
  aoEnviar,
  children,
}: PainelFormularioProps) {
  return (
    <Sheet open={aberto} onOpenChange={(novo) => !salvando && aoMudarAberto(novo)}>
      <SheetContent className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-[440px] [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-11 [&>button]:w-11 [&>button]:place-items-center">
        <SheetHeader className="border-b py-5 pl-5 pr-16 text-left">
          <SheetTitle className="break-words text-[22px] leading-7">{titulo}</SheetTitle>
          <SheetDescription className="sr-only">{descricao}</SheetDescription>
        </SheetHeader>
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(evento) => {
            evento.preventDefault();
            aoEnviar();
          }}
        >
          <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5 [&_input]:h-11 [&_input]:text-[15px] [&_button[role=combobox]]:h-11 [&_button[role=combobox]]:text-[15px]">
            {children}
          </div>
          <div className="grid gap-3 border-t px-5 py-4">
            {erro ? (
              <p role="alert" className="rounded-md bg-saida-suave p-3 text-sm">
                {erro}
              </p>
            ) : null}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="ghost"
                className="h-11 font-semibold text-primary"
                disabled={salvando}
                onClick={() => aoMudarAberto(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" className="h-11 flex-1 font-semibold" disabled={salvando}>
                {salvando ? rotuloSalvando : rotuloSalvar}
              </Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
