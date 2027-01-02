"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { mesNaFrase, mesPorExtenso } from "@/components/projecao/situacao";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { LinhaResultadoProjecao, ResultadoProjecao } from "@/types/projecao";

const MAXIMO_DE_BARRAS = 24;
const MESES_DEPOIS_DO_OBJETIVO = 2;

interface GraficoProjecaoProps {
  resultado: ResultadoProjecao;
  ocupado: boolean;
  aoAjustar: (linha: LinhaResultadoProjecao) => void;
}

/** O acumulado mês a mês até o objetivo e a conta do mês escolhido. Fica dentro do painel de destaque. */
export function GraficoProjecao({ resultado, ocupado, aoAjustar }: GraficoProjecaoProps) {
  const { linhas, mesObjetivo, quantidadeMesesParaObjetivo, valorObjetivo } = resultado;
  const [mesEscolhido, setMesEscolhido] = useState<string | null>(null);
  const visiveis = linhas.slice(0, quantidadeMesesParaObjetivo ? quantidadeMesesParaObjetivo + MESES_DEPOIS_DO_OBJETIVO : linhas.length);
  const barras = agrupar(visiveis, mesObjetivo);
  const ultima = barras[barras.length - 1];
  const escolhida =
    visiveis.find(({ mesReferencia }) => mesReferencia === mesEscolhido) ??
    visiveis.find(({ mesReferencia }) => mesReferencia === mesObjetivo) ??
    ultima;

  // A escala inclui o zero, para que o acumulado negativo apareça abaixo da linha.
  const valores = barras.map(({ acumuladoProjetado }) => acumuladoProjetado);
  const maximo = Math.max(valorObjetivo, ...valores);
  const minimo = Math.min(0, ...valores);
  const amplitude = maximo - minimo;
  const posicao = (valor: number) => ((maximo - valor) / amplitude) * 100;
  const semDespesas = visiveis.some((linha) => linha.semDespesasLancadas);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div>
        <div className="flex flex-wrap justify-between gap-x-5 gap-y-1 text-sm text-sobre-profundo-suave">
          <p>Quanto você teria guardado em cada mês</p>
          {semDespesas ? (
            <p className="inline-flex items-center gap-2">
              <i className="h-3 w-[18px] rounded-[3px] border-[1.5px] border-dashed border-current" />
              Sem despesas lançadas
            </p>
          ) : null}
        </div>
        <div className="relative mt-9 h-[150px] sm:h-[190px]">
          <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-sol" style={{ top: `${posicao(valorObjetivo)}%` }}>
            <span className="absolute bottom-1 left-0 whitespace-nowrap rounded bg-profundo px-1 text-sm font-semibold tabular-nums">
              Objetivo: {formatarReais(valorObjetivo)}
            </span>
          </div>
          <div className="absolute inset-x-0 h-px bg-white/35" style={{ top: `${posicao(0)}%` }} />
          <div className="flex h-full gap-0.5 sm:gap-1.5" role="group" aria-label="Meses da projeção">
            {barras.map((linha) => {
              const { mesReferencia, acumuladoProjetado } = linha;
              const ativa = mesReferencia === escolhida.mesReferencia;
              return (
                <button
                  key={mesReferencia}
                  type="button"
                  aria-pressed={ativa}
                  aria-label={`${mesPorExtenso(mesReferencia)}: ${formatarReais(acumuladoProjetado)}`}
                  className={cn(
                    "relative min-w-0 flex-1 rounded-md outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring",
                    ativa && "bg-white/15 hover:bg-white/15"
                  )}
                  onClick={() => setMesEscolhido(mesReferencia)}
                >
                  <span
                    className={cn(
                      "absolute inset-x-[10%] min-h-[2px] rounded-sm",
                      mesReferencia === mesObjetivo
                        ? "bg-sol"
                        : linha.semDespesasLancadas
                          ? "border-[1.5px] border-dashed border-sobre-profundo-suave"
                          : "bg-sobre-profundo-suave"
                    )}
                    style={{
                      top: `${posicao(Math.max(acumuladoProjetado, 0))}%`,
                      height: `${(Math.abs(acumuladoProjetado) / amplitude) * 100}%`,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex justify-between gap-4 text-sm text-sobre-profundo-suave" aria-hidden>
          <span>{mesPorExtenso(visiveis[0].mesReferencia)}</span>
          {barras.length > 1 ? <span className="text-right">{mesPorExtenso(ultima.mesReferencia)}</span> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 rounded-xl bg-white/10 p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div aria-live="polite" className="min-w-0">
          <p className="font-titulo text-lg font-semibold leading-6">{mesPorExtenso(escolhida.mesReferencia)}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
            <Numero rotulo="Entra" valor={formatarReais(escolhida.receitaTotalMes)} />
            <Numero
              rotulo="Despesas"
              valor={escolhida.semDespesasLancadas ? "Nenhuma lançada" : formatarReais(escolhida.dividasTotais)}
            />
            <Numero rotulo={escolhida.sobraDoMes < 0 ? "Falta" : "Sobra"} valor={formatarReais(Math.abs(escolhida.sobraDoMes))} />
            <Numero rotulo="Acumulado" valor={formatarReais(escolhida.acumuladoProjetado)} />
          </dl>
        </div>
        <button
          type="button"
          aria-label={`Ajustar este mês: ${mesNaFrase(escolhida.mesReferencia)}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md border-[1.5px] border-sobre-profundo-suave px-4 text-[15px] font-semibold outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
          disabled={ocupado}
          onClick={() => aoAjustar(escolhida)}
        >
          <Pencil className="h-4 w-4" aria-hidden />
          Ajustar este mês
        </button>
      </div>
    </div>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-sobre-profundo-suave">{rotulo}</dt>
      <dd className="break-words font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}

/** Em prazos longos, cada barra representa alguns meses: o do objetivo, se estiver no grupo, ou o último. */
function agrupar(linhas: LinhaResultadoProjecao[], mesObjetivo?: string | null) {
  const tamanho = Math.ceil(linhas.length / MAXIMO_DE_BARRAS);
  const grupos = Array.from({ length: Math.ceil(linhas.length / tamanho) }, (_, i) => linhas.slice(i * tamanho, (i + 1) * tamanho));
  return grupos.map((grupo) => grupo.find(({ mesReferencia }) => mesReferencia === mesObjetivo) ?? grupo[grupo.length - 1]);
}
