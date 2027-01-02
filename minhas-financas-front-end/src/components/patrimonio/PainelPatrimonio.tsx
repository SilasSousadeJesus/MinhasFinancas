"use client";

import { useState } from "react";

import { alturaDaBarra, mesCurto, nomeDoMes } from "@/components/patrimonio/textos";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { LeituraPatrimonio } from "@/types/patrimonio";

function descreverVariacao({ variacao, meses }: LeituraPatrimonio) {
  const anterior = meses[meses.length - 2];

  if (variacao === null || !anterior) {
    return "";
  }

  const mes = nomeDoMes(anterior, "long");
  return variacao === 0
    ? `Igual ao fim de ${mes}.`
    : `${variacao > 0 ? "Subiu" : "Caiu"} ${formatarReais(Math.abs(variacao))} desde o fim de ${mes}.`;
}

export function PainelPatrimonio({ leitura }: { leitura: LeituraPatrimonio }) {
  const { meses, meta } = leitura;
  const atual = meses.length - 1;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const chave = ({ ano, mes }: { ano: number; mes: number }) => `${ano}-${mes}`;
  const indice = meses.findIndex((mes) => chave(mes) === escolhido);
  const selecionado = indice < 0 ? atual : indice;
  const liquido = formatarReais(leitura.liquido);
  const valores = meses.map(({ valor }) => valor);

  return (
    <section
      aria-label="Patrimônio líquido"
      className="painel-profundo grid items-end gap-x-12 gap-y-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]"
    >
      <div className="min-w-0">
        <p className="text-sobre-profundo-suave">Patrimônio líquido hoje</p>
        <p
          className={cn(
            "break-words font-titulo font-bold tabular-nums",
            // A partir de um milhão, o número menor continua em uma linha.
            liquido.length > 13
              ? "text-[32px] leading-9 sm:text-[44px] sm:leading-[48px]"
              : "text-[40px] leading-[44px] sm:text-[56px] sm:leading-[60px]"
          )}
        >
          {liquido}
        </p>
        <p className="mt-2">{descreverVariacao(leitura)}</p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
          {[
            { nome: "Você tem", valor: leitura.totalTem },
            { nome: "Você deve", valor: leitura.totalDeve },
          ].map(({ nome, valor }) => (
            <div key={nome}>
              <dt className="text-sm text-sobre-profundo-suave">{nome}</dt>
              <dd className="font-titulo text-xl font-semibold leading-[26px] tabular-nums">{formatarReais(valor)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="min-w-0">
        {meses.length > 1 ? (
          <>
            <p aria-live="polite" className="flex min-h-6 flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm text-sobre-profundo-suave">
                {selecionado === atual
                  ? `Últimos ${meses.length} meses`
                  : `Fim de ${nomeDoMes(meses[selecionado], "long")} de ${meses[selecionado].ano}`}
              </span>
              {selecionado === atual ? null : (
                <b className="font-titulo text-lg font-semibold leading-6 tabular-nums">
                  {formatarReais(meses[selecionado].valor)}
                </b>
              )}
            </p>
            <div role="group" aria-label="Patrimônio líquido por mês" className="mt-3 flex gap-1">
              {meses.map((mes, posicao) => (
                <button
                  key={chave(mes)}
                  type="button"
                  aria-pressed={posicao === selecionado}
                  aria-label={`${nomeDoMes(mes, "long")} de ${mes.ano}, ${formatarReais(mes.valor)}`}
                  className={cn(
                    "grid min-w-0 max-w-[72px] flex-1 gap-1.5 rounded-t border-b-[3px] border-transparent pb-1 text-xs leading-4 text-sobre-profundo-suave hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol",
                    posicao === selecionado && "border-white text-white"
                  )}
                  onClick={() => setEscolhido(chave(mes))}
                >
                  <span className="flex h-28 items-end">
                    <i
                      className={cn("min-h-[3px] w-full rounded-t", posicao === atual ? "bg-sol" : "bg-current")}
                      style={{ height: `${alturaDaBarra(mes.valor, valores)}%` }}
                    />
                  </span>
                  <span className={cn(meses.length > 6 && (atual - posicao) % 2 === 1 && "invisible sm:visible")}>
                    {mesCurto(mes)}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-sobre-profundo-suave">A evolução aparece aqui a partir do segundo mês.</p>
        )}
      </div>

      {meta ? (
        <div className="grid gap-2 border-t border-white/20 pt-5 xl:col-span-2">
          <p className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 text-sm">
            <span>
              {meta.falta > 0
                ? `${meta.percentual.toLocaleString("pt-BR")}% da sua meta de ${formatarReais(meta.alvo)}`
                : `Você alcançou a sua meta de ${formatarReais(meta.alvo)}`}
            </span>
            {meta.falta > 0 ? (
              <span className="text-sobre-profundo-suave">Faltam {formatarReais(meta.falta)}</span>
            ) : null}
          </p>
          <div aria-hidden className="h-3 overflow-hidden rounded-full bg-white/20">
            <i className="block h-full rounded-full bg-sobre-profundo-suave" style={{ width: `${meta.percentual}%` }} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
