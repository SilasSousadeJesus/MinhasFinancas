"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { mesCurto, mesNaFrase, mesPorExtenso } from "@/components/projecao/situacao";
import { Button } from "@/components/ui/button";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { LinhaResultadoProjecao } from "@/types/projecao";

const MESES_VISIVEIS = 12;
const soNoComputador = "hidden md:table-cell";

interface MesAMesProps {
  linhas: LinhaResultadoProjecao[];
  ocupado: boolean;
  aoAjustar: (linha: LinhaResultadoProjecao) => void;
}

export function MesAMes({ linhas, ocupado, aoAjustar }: MesAMesProps) {
  const [todos, setTodos] = useState(false);
  const objetivo = linhas.find(({ objetivoAtingidoNoMes }) => objetivoAtingidoNoMes)?.mesReferencia;

  return (
    <section className="grid min-w-0 grid-cols-1 gap-3">
      <h2 className="text-[22px] font-semibold leading-7">Mês a mês</h2>
      <div className="relative overflow-x-auto rounded-xl border bg-card px-2 py-1 md:px-4">
        <table className="w-full text-left text-sm tabular-nums md:text-[15px]">
          <thead>
            <tr className="text-sm text-muted-foreground [&>th]:px-2 [&>th]:py-3 [&>th]:font-semibold">
              <th scope="col">Mês</th>
              <th scope="col" className={cn(soNoComputador, "text-right")}>
                Entra
              </th>
              <th scope="col" className={cn(soNoComputador, "text-right")}>
                Despesas
              </th>
              <th scope="col" className="text-right">
                Sobra
              </th>
              <th scope="col" className="text-right">
                Acumulado
              </th>
              <th scope="col" className="w-11">
                <span className="sr-only">Ajustar</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(todos ? linhas : linhas.slice(0, MESES_VISIVEIS)).map((linha) => {
              const { mesReferencia, sobraDoMes, acumuladoProjetado } = linha;
              const nota = [mesReferencia === objetivo && "Objetivo alcançado", linha.rendaExtraMensal > 0 && "Renda extra"]
                .filter(Boolean)
                .join(", ");

              return (
                <tr
                  key={mesReferencia}
                  className={cn("border-t [&>*]:px-2 [&>*]:py-1.5", mesReferencia === objetivo && "bg-accent font-semibold")}
                >
                  <th scope="row" className="font-semibold">
                    <span className="hidden md:inline">{mesPorExtenso(mesReferencia)}</span>
                    <span className="md:hidden">{mesCurto(mesReferencia)}</span>
                    {nota ? <span className="block text-[13px] font-normal leading-[18px] text-muted-foreground">{nota}</span> : null}
                  </th>
                  <td className={cn(soNoComputador, "text-right")}>{formatarReais(linha.receitaTotalMes)}</td>
                  <td className={cn(soNoComputador, "text-right", linha.semDespesasLancadas && "text-muted-foreground")}>
                    {linha.semDespesasLancadas ? "Nenhuma lançada" : formatarReais(linha.dividasTotais)}
                  </td>
                  <td className={cn("text-right", sobraDoMes < 0 && "text-saida")}>{formatarReais(sobraDoMes)}</td>
                  <td className={cn("text-right", acumuladoProjetado < 0 && "text-saida")}>{formatarReais(acumuladoProjetado)}</td>
                  <td className="!px-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11"
                      aria-label={`Ajustar ${mesNaFrase(mesReferencia)}`}
                      disabled={ocupado}
                      onClick={() => aoAjustar(linha)}
                    >
                      <Pencil className="h-[18px] w-[18px]" aria-hidden />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {linhas.length > MESES_VISIVEIS ? (
          <Button
            variant="ghost"
            className="my-1 h-11 px-2 font-semibold text-primary hover:bg-transparent hover:underline"
            aria-expanded={todos}
            onClick={() => setTodos(!todos)}
          >
            {todos ? "Mostrar só os primeiros meses" : `Ver os ${linhas.length} meses`}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
