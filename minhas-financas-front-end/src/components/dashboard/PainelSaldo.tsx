"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { formatarComSinal, formatarDiaEMes, formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { VisaoMensal } from "@/types/dashboard";

const numeroDoDia = (data: string) => new Date(data).getDate();

export function PainelSaldo({ visao }: { visao: VisaoMensal }) {
  const { dias, pontoMaisBaixo } = visao;
  const diaDeHoje = numeroDoDia(visao.hoje);
  const diaMaisBaixo = numeroDoDia(pontoMaisBaixo.data);
  const [dia, setDia] = useState(diaMaisBaixo);

  // A escala inclui o zero, para que saldo negativo apareça abaixo da linha de base.
  const maximo = Math.max(0, ...dias.map((item) => item.saldo));
  const minimo = Math.min(0, ...dias.map((item) => item.saldo));
  const amplitude = maximo - minimo || 1;
  const selecionado = dias[dia - 1];
  const ultimoDia = dias[dias.length - 1].data;

  const textoPontoMaisBaixo =
    diaMaisBaixo === diaDeHoje && pontoMaisBaixo.saldo === visao.saldoHoje
      ? "Este é o ponto mais baixo até o fim do mês."
      : `O ponto mais baixo será no dia ${diaMaisBaixo}, com ${formatarReais(pontoMaisBaixo.saldo)}.`;

  return (
    <section className="painel-profundo" aria-labelledby="saldo-previsto">
      <h2 id="saldo-previsto" className="font-sans text-base text-sobre-profundo-suave">
        Saldo previsto para {formatarDiaEMes(ultimoDia)}
      </h2>
      <p className="font-titulo text-[clamp(36px,7vw,52px)] font-bold leading-[1.04] tabular-nums">
        {formatarReais(visao.saldoPrevistoFimDoMes)}
      </p>
      <p className="mt-2 max-w-[58ch] text-sobre-profundo-suave">
        Hoje você tem {formatarReais(visao.saldoHoje)}. {textoPontoMaisBaixo}
      </p>

      <div className="mt-11 flex h-[180px] gap-px sm:gap-[3px]" role="group" aria-label="Saldo de cada dia do mês">
        {dias.map((item, indice) => {
          const numero = indice + 1;
          const ehHoje = numero === diaDeHoje;
          const topo = ((maximo - Math.max(item.saldo, 0)) / amplitude) * 100;

          return (
            <button
              key={item.data}
              type="button"
              // Pelo teclado, os botões de dia anterior e próximo evitam 31 paradas.
              tabIndex={-1}
              aria-label={`Dia ${numero}, saldo ${item.previsto ? "previsto " : ""}${formatarReais(item.saldo)}`}
              aria-pressed={numero === dia}
              onClick={() => setDia(numero)}
              className={cn(
                "relative h-full min-w-0 flex-1 text-sobre-profundo-suave",
                numero === dia &&
                  "text-white after:absolute after:inset-x-0 after:-bottom-[7px] after:h-1 after:rounded-sm after:bg-white"
              )}
            >
              {ehHoje ? (
                <span
                  className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-[calc(100%+6px)] rounded-full bg-sol px-2.5 py-0.5 text-[13px] font-semibold leading-[18px] text-sobre-sol"
                  style={{ top: `${topo}%` }}
                >
                  Hoje
                </span>
              ) : null}
              <span
                className={cn(
                  "absolute inset-x-0 min-h-[2px]",
                  item.saldo < 0 ? "rounded-b" : "rounded-t",
                  ehHoje ? "bg-sol" : item.previsto ? "hachura" : "bg-current"
                )}
                style={{ top: `${topo}%`, height: `${(Math.abs(item.saldo) / amplitude) * 100}%` }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-[13px] leading-[18px] text-sobre-profundo-suave">
        <span>{formatarDiaEMes(dias[0].data)}</span>
        <span>{formatarDiaEMes(ultimoDia)}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] leading-[18px]">
        <span className="inline-flex items-center gap-2">
          <i className="h-3 w-[18px] rounded-[3px] bg-sobre-profundo-suave" />
          Aconteceu
        </span>
        <span className="inline-flex items-center gap-2">
          <i className="hachura h-3 w-[18px] rounded-[3px] text-sobre-profundo-suave" />
          Previsto
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-5">
        <div aria-live="polite" className="min-w-0">
          <p className="text-sm text-sobre-profundo-suave">
            {dia === diaDeHoje ? "Hoje, dia" : "Dia"} {dia}
            {selecionado.previsto ? ", previsto" : ""}
          </p>
          <p className="font-titulo text-[22px] font-semibold leading-7 tabular-nums">
            {formatarReais(selecionado.saldo)}
          </p>
          <p className="text-sm text-sobre-profundo-suave">
            {selecionado.movimentos.length > 0
              ? descreverMovimentos(selecionado.movimentos)
              : "Sem movimentação neste dia"}
          </p>
        </div>
        <div className="flex gap-3">
          <BotaoDia rotulo="Dia anterior" desabilitado={dia === 1} aoClicar={() => setDia(dia - 1)}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </BotaoDia>
          <BotaoDia rotulo="Próximo dia" desabilitado={dia === dias.length} aoClicar={() => setDia(dia + 1)}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </BotaoDia>
        </div>
      </div>
    </section>
  );
}

function descreverMovimentos(movimentos: VisaoMensal["dias"][number]["movimentos"]) {
  const visiveis = movimentos.slice(0, 3).map((item) => `${item.descricao} ${formatarComSinal(item.valor)}`);
  const restantes = movimentos.length - visiveis.length;
  return visiveis.join(", ") + (restantes > 0 ? ` e mais ${restantes}` : "");
}

function BotaoDia({
  rotulo,
  desabilitado,
  aoClicar,
  children,
}: {
  rotulo: string;
  desabilitado: boolean;
  aoClicar: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={aoClicar}
      className="grid h-11 w-11 place-items-center rounded-md border-[1.5px] border-sobre-profundo-suave outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45"
    >
      {children}
    </button>
  );
}
