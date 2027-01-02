"use client";

import { ReactNode } from "react";
import { Ban, BrainCircuit, CalendarDays, Check, EllipsisVertical, Pencil, Trash2 } from "lucide-react";

import { formatarData, haQuantoTempo } from "@/components/compromissos-financeiros/datas";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { CompromissoFinanceiroItem, OrigemCompromissoFinanceiro, StatusCompromissoFinanceiro } from "@/types/compromissos-financeiros";

const estiloItem = "min-h-11 gap-3 px-3 text-[15px] [&>svg]:h-[18px] [&>svg]:w-[18px]";

interface ItemProps {
  compromisso: CompromissoFinanceiroItem;
  ocupado: boolean;
  aoEditar: () => void;
  aoExcluir: () => void;
}

interface EmAndamentoProps extends ItemProps {
  aoCumprir: () => void;
  aoCancelar: () => void;
}

export function CompromissoEmAndamento({ compromisso, ocupado, aoCumprir, aoEditar, aoCancelar, aoExcluir }: EmAndamentoProps) {
  const { descricao, observacoes, dataCriacao, origem } = compromisso;

  return (
    <li className="grid grid-cols-1 items-center gap-x-6 gap-y-3 rounded-xl border bg-card p-4 md:grid-cols-[minmax(0,1fr)_auto] md:px-6 md:py-5">
      <div className="min-w-0">
        <h3 className="break-words text-[19px] font-semibold leading-[26px]">{descricao}</h3>
        {observacoes ? <p className="mt-1 whitespace-pre-line break-words text-muted-foreground">{observacoes}</p> : null}
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <Detalhe icone={<CalendarDays aria-hidden />}>
            Assumido em {formatarData(dataCriacao)}, <span className="whitespace-nowrap">{haQuantoTempo(dataCriacao)}</span>
          </Detalhe>
          {origem === OrigemCompromissoFinanceiro.IA ? (
            <Detalhe icone={<BrainCircuit aria-hidden />}>Sugerido pelo assistente</Detalhe>
          ) : null}
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-11 flex-1 gap-2 bg-card font-semibold"
          aria-label={`Marcar como cumprido: ${descricao}`}
          disabled={ocupado}
          onClick={aoCumprir}
        >
          <Check className="h-[18px] w-[18px]" aria-hidden />
          Marcar como cumprido
        </Button>
        <MaisAcoes descricao={descricao} ocupado={ocupado} aoEditar={aoEditar} aoCancelar={aoCancelar} aoExcluir={aoExcluir} />
      </div>
    </li>
  );
}

export function CompromissoEncerrado({ compromisso, ocupado, aoRetomar, aoEditar, aoExcluir }: ItemProps & { aoRetomar: () => void }) {
  const { descricao, observacoes, status, dataConclusao, dataCancelamento } = compromisso;
  const cumprido = status === StatusCompromissoFinanceiro.Concluido;
  const data = cumprido ? dataConclusao : dataCancelamento;
  const Icone = cumprido ? Check : Ban;

  return (
    <li className="grid grid-cols-1 items-center gap-x-5 gap-y-1 border-t py-3.5 first:border-t-0 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="break-words font-semibold">{descricao}</p>
        {observacoes ? <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{observacoes}</p> : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-[18px]", cumprido ? "bg-accent" : "bg-muted")}>
          <Icone className="h-4 w-4 shrink-0" aria-hidden />
          {cumprido ? "Cumprido" : "Cancelado"}
          {data ? ` em ${formatarData(data)}` : ""}
        </span>
        <span className="ml-auto flex">
          <Button
            variant="ghost"
            className="h-11 px-3 font-semibold text-primary"
            aria-label={`Retomar: ${descricao}`}
            disabled={ocupado}
            onClick={aoRetomar}
          >
            Retomar
          </Button>
          <MaisAcoes descricao={descricao} ocupado={ocupado} aoEditar={aoEditar} aoExcluir={aoExcluir} />
        </span>
      </div>
    </li>
  );
}

function Detalhe({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex gap-1.5 leading-5 [&>svg]:mt-0.5 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0">
      {icone}
      <span>{children}</span>
    </span>
  );
}

interface MaisAcoesProps {
  descricao: string;
  ocupado: boolean;
  aoEditar: () => void;
  aoCancelar?: () => void;
  aoExcluir: () => void;
}

function MaisAcoes({ descricao, ocupado, aoEditar, aoCancelar, aoExcluir }: MaisAcoesProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Mais ações: ${descricao}`} disabled={ocupado}>
          <EllipsisVertical className="h-5 w-5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem className={estiloItem} onSelect={aoEditar}>
          <Pencil aria-hidden />
          Editar
        </DropdownMenuItem>
        {aoCancelar ? (
          <DropdownMenuItem className={estiloItem} onSelect={aoCancelar}>
            <Ban aria-hidden />
            Cancelar compromisso
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem className={cn(estiloItem, "text-destructive focus:text-destructive")} onSelect={aoExcluir}>
          <Trash2 aria-hidden />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
