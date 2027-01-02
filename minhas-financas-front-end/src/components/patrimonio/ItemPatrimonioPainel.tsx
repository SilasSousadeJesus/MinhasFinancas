"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CampoTexto } from "@/components/contas-cartoes/CampoTexto";
import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { alturaDaBarra, Lado, mesCurto, nomeDoMes, quandoAtualizou, tiposParaEscolher } from "@/components/patrimonio/textos";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api";
import { ItemPatrimonio, ValorMensal } from "@/types/patrimonio";

const esquema = z.object({
  valor: z
    .string()
    .min(1, "Informe um valor.")
    .refine((valor) => Number(valor) >= 0, "Informe um valor positivo."),
  nome: z.string().trim().min(2, "Informe o nome.").max(100, "Use até 100 caracteres."),
  tipo: z.string(),
  data: z.string(),
  descricao: z.string(),
});

export interface DadosDoItem {
  nome: string;
  tipo: number;
  valor: number;
  data: string | null;
  descricao: string;
}

/** Sem `item`, o painel cadastra. Com `item`, edita. */
export interface ItemAberto {
  lado: Lado;
  item: ItemPatrimonio | null;
}

interface ItemPatrimonioPainelProps {
  aberto: ItemAberto | null;
  aoFechar: () => void;
  aoSalvar: (aberto: ItemAberto, dados: DadosDoItem) => Promise<void>;
  aoRemover: (item: ItemPatrimonio) => Promise<void>;
}

export function ItemPatrimonioPainel({ aberto, aoFechar, aoSalvar, aoRemover }: ItemPatrimonioPainelProps) {
  const [lado, setLado] = useState<Lado>("bem");
  const [erro, setErro] = useState("");
  const [removendo, setRemovendo] = useState(false);
  const item = aberto?.item ?? null;
  const form = useForm<z.infer<typeof esquema>>({ resolver: zodResolver(esquema), defaultValues: valoresIniciais(null, "bem") });

  useEffect(() => {
    if (aberto) {
      setLado(aberto.lado);
      form.reset(valoresIniciais(aberto.item, aberto.lado));
      setErro("");
    }
  }, [aberto, form]);

  function trocarLado(novo: Lado) {
    setLado(novo);
    form.setValue("tipo", "0");
    form.setValue("data", "");
  }

  const enviar = form.handleSubmit(async ({ valor, tipo, data, ...dados }) => {
    try {
      setErro("");
      await aoSalvar({ lado, item }, { ...dados, valor: Number(valor), tipo: Number(tipo), data: data || null });
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar. Tente de novo.");
    }
  });

  async function remover(alvo: ItemPatrimonio) {
    try {
      setErro("");
      setRemovendo(true);
      await aoRemover(alvo);
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível remover. Tente de novo.");
    } finally {
      setRemovendo(false);
    }
  }

  if (item?.automatico) {
    return <PainelAutomatico item={item} aoFechar={aoFechar} />;
  }

  const bem = lado === "bem";

  return (
    <Form {...form}>
      <PainelFormulario
        aberto={Boolean(aberto)}
        aoMudarAberto={(novo) => !novo && aoFechar()}
        titulo={item ? item.nome : "Adicionar ao patrimônio"}
        descricao={item ? "Dados do item" : "Dados do novo item"}
        erro={erro}
        salvando={form.formState.isSubmitting || removendo}
        rotuloSalvar={item ? "Salvar" : "Adicionar"}
        aoEnviar={enviar}
      >
        {item ? null : (
          <div role="group" aria-label="O que adicionar" className="flex w-fit max-w-full gap-1 rounded-md bg-muted p-1">
            {[
              { valor: "bem" as const, rotulo: "Algo que tenho" },
              { valor: "divida" as const, rotulo: "Algo que devo" },
            ].map(({ valor, rotulo }) => (
              <button
                key={valor}
                type="button"
                aria-pressed={lado === valor}
                className={cn(
                  "min-h-10 rounded px-4 text-[15px] font-semibold text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  lado === valor && "bg-card text-foreground shadow-sm"
                )}
                onClick={() => trocarLado(valor)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        )}
        {item ? (
          <CampoValor control={form.control} bem={bem} ajuda={item.atualizadoEm ? quandoAtualizou(item.atualizadoEm) : undefined} />
        ) : null}
        <FormField
          control={form.control}
          name="tipo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {tiposParaEscolher(lado, item?.tipo).map(({ nome, tipo }) => (
                    <SelectItem key={tipo} value={String(tipo)}>
                      {nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <CampoTexto
          control={form.control}
          name="nome"
          rotulo="Nome"
          maxLength={100}
          placeholder={bem ? "Por exemplo, Apartamento" : "Por exemplo, Empréstimo do banco"}
        />
        {item ? null : <CampoValor control={form.control} bem={bem} />}
        <CampoTexto
          control={form.control}
          name="data"
          rotulo={bem ? "Quando comprou, se quiser" : "Quando termina, se quiser"}
          type="date"
        />
        <CampoTexto control={form.control} name="descricao" rotulo="Observação, se quiser" />
        {item ? (
          <>
            <Historico meses={item.historico} />
            <Button
              type="button"
              variant="ghost"
              className="h-11 justify-self-start gap-2 font-semibold text-saida hover:text-saida"
              disabled={removendo || form.formState.isSubmitting}
              onClick={() => remover(item)}
            >
              <Trash2 className="h-[18px] w-[18px]" aria-hidden />
              {bem ? "Remover bem" : "Remover dívida"}
            </Button>
          </>
        ) : null}
      </PainelFormulario>
    </Form>
  );
}

function CampoValor({ control, bem, ajuda }: { control: ReturnType<typeof useForm<z.infer<typeof esquema>>>["control"]; bem: boolean; ajuda?: string }) {
  return (
    <CampoTexto
      control={control}
      name="valor"
      rotulo={bem ? "Quanto vale hoje (R$)" : "Quanto falta pagar (R$)"}
      ajuda={ajuda}
      type="number"
      step="0.01"
      min="0"
      inputMode="decimal"
      placeholder="0,00"
    />
  );
}

function PainelAutomatico({ item, aoFechar }: { item: ItemPatrimonio; aoFechar: () => void }) {
  return (
    <Sheet open onOpenChange={(novo) => !novo && aoFechar()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto bg-card p-0 sm:max-w-[440px] [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-11 [&>button]:w-11 [&>button]:place-items-center">
        <SheetHeader className="border-b py-5 pl-5 pr-16 text-left">
          <SheetTitle className="break-words text-[22px] leading-7">{item.nome}</SheetTitle>
          <SheetDescription className="sr-only">Valor calculado pelas suas contas</SheetDescription>
        </SheetHeader>
        <div className="grid gap-5 p-5">
          <p className="font-titulo text-[32px] font-bold leading-9 tabular-nums">{formatarReais(item.valor)}</p>
          <div className="flex gap-3 rounded-md bg-marca-suave p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Este valor vem das suas contas</p>
              <p>
                Ele é a soma dos saldos e muda sozinho.{" "}
                <Link href="/contas-e-cartoes" className="font-semibold text-primary underline underline-offset-4">
                  Ver contas e cartões
                </Link>
              </p>
            </div>
          </div>
          <Historico meses={item.historico} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

const curto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

function Historico({ meses }: { meses: ValorMensal[] }) {
  if (meses.length < 2) {
    return null;
  }

  const valores = meses.map(({ valor }) => valor);

  return (
    <div>
      <p className="mb-3 font-semibold">Últimos {meses.length} meses</p>
      <ol className="flex gap-2">
        {meses.map((mes) => (
          <li key={`${mes.ano}-${mes.mes}`} className="grid min-w-0 max-w-[72px] flex-1 gap-1 text-center text-[13px] leading-[18px]">
            <span aria-hidden className="flex h-20 items-end">
              <i
                className="min-h-[2px] w-full rounded-t bg-primary"
                style={{ height: `${alturaDaBarra(mes.valor, valores)}%` }}
              />
            </span>
            <b aria-hidden className="font-semibold tabular-nums">
              {curto.format(mes.valor)}
            </b>
            <span aria-hidden className="text-muted-foreground">
              {mesCurto(mes)}
            </span>
            <span className="sr-only">{`${nomeDoMes(mes, "long")} de ${mes.ano}, ${formatarReais(mes.valor)}`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function valoresIniciais(item: ItemPatrimonio | null, lado: Lado) {
  return {
    valor: item ? String(item.valor) : "",
    nome: item?.nome ?? "",
    tipo: String(item?.tipo ?? 0),
    data: (lado === "bem" ? item?.dataInicio : item?.dataFim)?.slice(0, 10) ?? "",
    descricao: item?.descricao ?? "",
  };
}
