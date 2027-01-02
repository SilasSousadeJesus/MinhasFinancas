"use client";

import { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { MesDoAno, nomeCompleto, nomeDoMes, somarMeses } from "@/components/fluxo-caixa-simples/meses";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { MesFluxoCaixa, MomentoMes } from "@/types/fluxo-caixa-simples";

interface PainelMesesProps {
  meses: MesFluxoCaixa[];
  selecionado: MesFluxoCaixa;
  carregando: boolean;
  aoEscolher: (mes: MesDoAno) => void;
  /** Aparece no lugar da comparação quando o mês não tem lançamentos. */
  vazio: ReactNode;
}

/** O mês escolhido em palavras e quanto sobra em cada um dos 12 meses. */
export function PainelMeses({ meses, selecionado, carregando, aoEscolher, vazio }: PainelMesesProps) {
  // A escala inclui o zero, para que o mês em que falta dinheiro apareça abaixo da linha.
  const maximo = Math.max(0, ...meses.map(({ sobra }) => sobra));
  const minimo = Math.min(0, ...meses.map(({ sobra }) => sobra));
  const amplitude = maximo - minimo || 1;
  const zero = (maximo / amplitude) * 100;
  const temDados = meses.some(temLancamentos);

  return (
    <section className="painel-profundo grid grid-cols-1 gap-5" aria-label="Resumo do mês" aria-busy={carregando}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
          <BotaoMes rotulo="Mês anterior" aoClicar={() => aoEscolher(somarMeses(selecionado, -1))}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </BotaoMes>
          <p className="min-w-[190px] text-center font-titulo text-lg font-semibold leading-6">{nomeCompleto(selecionado)}</p>
          <BotaoMes rotulo="Próximo mês" aoClicar={() => aoEscolher(somarMeses(selecionado, 1))}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </BotaoMes>
        </div>
        {temDados ? (
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-sobre-profundo-suave">
            <span className="inline-flex items-center gap-2">
              <i className="h-3 w-[18px] rounded-[3px] bg-current" />
              Realizado
            </span>
            <span className="inline-flex items-center gap-2">
              <i className="h-3 w-[18px] rounded-[3px] bg-sol" />
              Mês atual
            </span>
            <span className="inline-flex items-center gap-2">
              <i className="hachura h-3 w-[18px] rounded-[3px]" />
              Previsto
            </span>
          </div>
        ) : null}
      </div>

      <div aria-live="polite" className="min-w-0">
        <h2 className="break-words text-[26px] font-bold leading-[33px] tabular-nums sm:text-[34px] sm:leading-[42px]">
          {selecionado.frase}
        </h2>
        {selecionado.apoio ? <p className="mt-1.5 text-sobre-profundo-suave">{selecionado.apoio}</p> : null}
      </div>
      {temLancamentos(selecionado) ? null : vazio}

      {temDados ? (
        <div className={cn("transition-opacity", carregando && "opacity-50")}>
          <p className="text-sm text-sobre-profundo-suave">Quanto sobra em cada mês, em reais</p>
          <div className="mt-2 grid grid-cols-12 gap-0.5 sm:gap-2" role="group" aria-label="Quanto sobra em cada mês">
            {meses.map((item) => {
              const topo = ((maximo - Math.max(item.sobra, 0)) / amplitude) * 100;
              const altura = (Math.abs(item.sobra) / amplitude) * 100;
              const negativo = item.sobra < 0;
              const escolhido = item === selecionado;

              return (
                <button
                  key={`${item.ano}-${item.mes}`}
                  type="button"
                  aria-pressed={escolhido}
                  aria-label={`${nomeCompleto(item)}: ${formatarReais(item.sobra)}`}
                  onClick={() => aoEscolher(item)}
                  className={cn(
                    "grid min-w-0 gap-2 rounded-md pb-2 text-sobre-profundo-suave outline-none hover:bg-white/5 focus-visible:ring-[3px] focus-visible:ring-ring",
                    escolhido && "bg-white/10 font-semibold text-white hover:bg-white/10"
                  )}
                >
                  <span className="relative mb-1 mt-2 block h-[110px] lg:mb-5 lg:mt-7 lg:h-[150px]">
                    <span className="absolute -inset-x-px h-px bg-white/35 sm:-inset-x-1" style={{ top: `${zero}%` }} />
                    <span
                      className={cn(
                        "absolute inset-x-[12%]",
                        item.sobra !== 0 && "min-h-[2px]",
                        negativo ? "rounded-b" : "rounded-t",
                        item.momento === MomentoMes.Atual ? "bg-sol" : item.momento === MomentoMes.Futuro ? "hachura" : "bg-current"
                      )}
                      style={{ top: `${topo}%`, height: `${altura}%` }}
                    />
                    <span
                      className="absolute -inset-x-2 hidden text-center text-[13px] font-semibold leading-[18px] tabular-nums lg:block"
                      style={{ top: negativo ? `calc(${topo + altura}% + 2px)` : `calc(${topo}% - 22px)` }}
                    >
                      {formatarCurto(item.sobra)}
                    </span>
                  </span>
                  <span className="text-xs sm:text-sm">{nomeDoMes(item).slice(0, 3)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function temLancamentos({ receitas, despesas }: MesFluxoCaixa) {
  return receitas.categorias.length + despesas.categorias.length > 0;
}

/** Cabe sobre a barra: sem centavos e, a partir de cem mil, abreviado. */
function formatarCurto(valor: number) {
  const opcoes: Intl.NumberFormatOptions =
    Math.abs(valor) >= 100000 ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 0 };
  return `${valor < 0 ? "−" : ""}${Math.abs(valor).toLocaleString("pt-BR", opcoes)}`;
}

function BotaoMes({ rotulo, aoClicar, children }: { rotulo: string; aoClicar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={aoClicar}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-md border-[1.5px] border-sobre-profundo-suave outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}
