"use client";

import { FormEvent } from "react";
import { CircleAlert, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const SUGESTOES = ["Quais são meus maiores riscos?", "Onde posso cortar gastos?", "Como aumento minha reserva?", "Posso assumir uma nova parcela?"];

interface FormularioPerguntaProps {
  pergunta: string;
  /** Falta de texto no campo. */
  erroDoCampo: string;
  /** Motivo de a IA não ter respondido. */
  erroDaIa: string;
  esperando: boolean;
  aoMudar: (pergunta: string) => void;
  aoPerguntar: () => void;
}

export function FormularioPergunta({ pergunta, erroDoCampo, erroDaIa, esperando, aoMudar, aoPerguntar }: FormularioPerguntaProps) {
  function enviar(evento: FormEvent) {
    evento.preventDefault();
    aoPerguntar();
  }

  return (
    <form noValidate onSubmit={enviar} className="grid grid-cols-1 gap-3.5 rounded-xl border bg-card px-4 py-5 md:p-6">
      <label htmlFor="pergunta" className="font-titulo text-[22px] font-bold leading-7">
        O que você quer saber?
      </label>
      <div className="grid gap-1.5">
        <Textarea
          id="pergunta"
          rows={3}
          maxLength={1000}
          placeholder="Por exemplo: posso assumir uma parcela de R$ 400,00?"
          className={cn("min-h-[92px] bg-card text-[17px] leading-[26px]", erroDoCampo && "border-destructive")}
          aria-invalid={Boolean(erroDoCampo)}
          aria-describedby={erroDoCampo ? "pergunta-erro" : undefined}
          disabled={esperando}
          value={pergunta}
          onChange={(evento) => aoMudar(evento.target.value)}
        />
        {erroDoCampo ? (
          <p id="pergunta-erro" role="alert" className="text-sm font-medium text-destructive">
            {erroDoCampo}
          </p>
        ) : null}
      </div>
      {erroDaIa ? (
        <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
          <div className="min-w-0">
            <p className="break-words font-semibold">{erroDaIa}</p>
            <p>A sua pergunta continua aqui.</p>
          </div>
        </div>
      ) : null}
      <div role="group" aria-label="Sugestões de perguntas" className="flex flex-wrap gap-2">
        {SUGESTOES.map((sugestao) => (
          <button
            key={sugestao}
            type="button"
            disabled={esperando}
            onClick={() => aoMudar(sugestao)}
            className="min-h-11 rounded-full border bg-muted px-4 py-2 text-left text-[15px] leading-5 outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
          >
            {sugestao}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <p className="max-w-[62ch] flex-[1_1_260px] text-sm text-muted-foreground">
          A resposta usa o resumo das suas finanças e as últimas análises. Esses dados são enviados à OpenAI.
        </p>
        <Button type="submit" className="h-11 w-full gap-2 font-semibold sm:w-auto" disabled={esperando}>
          <Send className="h-[18px] w-[18px]" aria-hidden />
          {esperando ? "Analisando..." : "Perguntar"}
        </Button>
      </div>
    </form>
  );
}
