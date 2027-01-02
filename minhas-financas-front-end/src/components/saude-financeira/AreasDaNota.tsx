"use client";

import { useState } from "react";
import { Check, ChevronDown, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatarReais } from "@/lib/formatos";
import {
  AreaSaudeFinanceira,
  LeituraSaudeFinanceira,
  MfScoreFinanceiro,
  NumeroSaudeFinanceira,
} from "@/types/saude-financeira";

const AREA_DIVIDAS = 2;
const STATUS_ATENCAO = 2;
const STATUS_CRITICO = 3;
const percentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function AreasDaNota({ score, leitura }: { score: MfScoreFinanceiro; leitura: LeituraSaudeFinanceira }) {
  const [aberta, setAberta] = useState<number | null>(null);
  const descontos = [
    ...leitura.descontos.map(({ descricao, pontos }) => ({ descricao, pontos: -pontos })),
    { descricao: "Arredondamento", pontos: leitura.ajusteArredondamento },
  ].filter(({ pontos }) => pontos !== 0);

  return (
    <section aria-label="De onde vem a nota" className="overflow-hidden rounded-xl border bg-card">
      <div className="px-4 pb-4 pt-5 md:px-6">
        <h2 className="text-lg font-semibold leading-6">De onde vem a nota</h2>
        <p className="text-sm text-muted-foreground">Abra uma área para ver os números dela</p>
      </div>

      {leitura.areas.map((area) => (
        <Area
          key={area.codigo}
          area={area}
          aberta={aberta === area.codigo}
          aoAlternar={() => setAberta((atual) => (atual === area.codigo ? null : area.codigo))}
          leitura={leitura}
        />
      ))}

      {descontos.length > 0 ? (
        <dl className="grid gap-2 border-t px-4 pb-5 pt-4 md:px-6">
          <Parcela nome="Soma das áreas" valor={score.pontuacaoBase} />
          {descontos.map(({ descricao, pontos }) => (
            <Parcela key={descricao} nome={descricao} valor={pontos} comSinal />
          ))}
          <div className="border-t pt-2">
            <Parcela nome="Sua nota" valor={score.pontuacaoFinal} forte />
          </div>
        </dl>
      ) : null}
    </section>
  );
}

function Parcela({ nome, valor, comSinal, forte }: { nome: string; valor: number; comSinal?: boolean; forte?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={cn("min-w-0", forte ? "font-semibold" : "text-muted-foreground")}>{nome}</dt>
      <dd className="whitespace-nowrap font-semibold tabular-nums">
        {comSinal ? `${valor < 0 ? "−" : "+"}\u00a0` : ""}
        {percentual.format(Math.abs(valor))}
      </dd>
    </div>
  );
}

function Area({
  area,
  aberta,
  aoAlternar,
  leitura,
}: {
  area: AreaSaudeFinanceira;
  aberta: boolean;
  aoAlternar: () => void;
  leitura: LeituraSaudeFinanceira;
}) {
  const id = `area-${area.codigo}`;

  return (
    <div className={cn("border-t", aberta && "bg-background")}>
      <h3 className="font-sans">
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={id}
          onClick={aoAlternar}
          className="grid w-full grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-4 gap-y-0.5 px-4 py-4 text-left text-base font-normal leading-6 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-6"
        >
          <span className="font-semibold">{area.nome}</span>
          <span className="font-titulo text-[22px] font-semibold leading-7 tabular-nums">
            {area.nota} <span className="font-sans text-[13px] font-normal text-muted-foreground">de 100</span>
          </span>
          <ChevronDown className={cn("h-5 w-5 motion-safe:transition-transform", aberta && "rotate-180")} aria-hidden />
          <span className="col-span-full mb-1.5 mt-2 block h-2.5 overflow-hidden rounded-full bg-superficie-suave shadow-[inset_0_0_0_1px_hsl(var(--border))]">
            <span className="block h-full bg-marca" style={{ width: `${area.nota}%` }} />
          </span>
          <span className="col-span-full flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground">
            <span>{area.situacao}</span>
            <span>Vale {area.peso}% da nota</span>
          </span>
        </button>
      </h3>

      <div id={id} hidden={!aberta} className="px-4 pb-5 md:px-6">
        <p className="pb-4">{area.frase}</p>
        <ul>
          {area.numeros.map((numero) => (
            <Numero key={numero.nome} numero={numero} />
          ))}
        </ul>
        {area.codigo === AREA_DIVIDAS ? <RendaComprometida leitura={leitura} /> : null}
      </div>
    </div>
  );
}

function Numero({ numero }: { numero: NumeroSaudeFinanceira }) {
  const alerta = numero.status === STATUS_ATENCAO || numero.status === STATUS_CRITICO;
  const Icone = alerta ? TriangleAlert : Check;

  return (
    <li className="grid gap-1 border-t py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-semibold">{numero.nome}</span>
        <span className="ml-auto font-titulo text-xl font-semibold leading-6 tabular-nums">{numero.valor}</span>
      </div>
      {numero.barra !== null ? (
        <div aria-hidden className="relative mb-1 mt-2 h-3 rounded-full bg-superficie-suave shadow-[inset_0_0_0_1px_hsl(var(--border))]">
          <span className="block h-full rounded-full bg-marca" style={{ width: `${numero.barra}%` }} />
          {numero.marcador !== null ? (
            <span
              className="absolute -top-[5px] h-[22px] w-[3px] -translate-x-1/2 rounded-sm bg-foreground"
              style={{ left: `${numero.marcador}%` }}
            />
          ) : null}
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">{numero.nota}</p>
      {numero.status !== null ? (
        <span
          className={cn(
            "mt-1 inline-flex items-center gap-1.5 justify-self-start rounded-full px-2.5 py-[3px] text-[13px] font-semibold leading-[18px]",
            numero.status === STATUS_CRITICO ? "bg-saida-suave" : alerta ? "bg-atencao-suave" : "bg-marca-suave"
          )}
        >
          <Icone className="h-3.5 w-3.5" aria-hidden />
          {numero.situacao}
        </span>
      ) : null}
    </li>
  );
}

function RendaComprometida({ leitura: { rendaComprometida, limiteRendaComprometida: limite } }: { leitura: LeituraSaudeFinanceira }) {
  const topo = Math.max(100, limite, ...rendaComprometida.map((item) => item.percentual ?? 0));
  const texto = (item: (typeof rendaComprometida)[number]) =>
    item.percentual === null ? "Sem receita" : `${percentual.format(item.percentual)}%`;

  return (
    <div className="border-t pt-4">
      <h4 className="font-sans font-semibold">Renda prevista que já tem destino</h4>
      <p className="text-sm text-muted-foreground">
        {limite > 0 ? `A linha tracejada é o seu limite, de ${percentual.format(limite)}%.` : "Sem limite definido no perfil."}
      </p>
      <div aria-hidden className="relative mt-3 grid h-[120px] grid-cols-4 items-end gap-3 border-b border-linha-forte text-marca">
        {rendaComprometida.map((item) => (
          <i
            key={item.prazo}
            className="hachura rounded-t"
            style={{ height: `${((item.percentual ?? 0) / topo) * 100}%`, visibility: item.percentual ? "visible" : "hidden" }}
          />
        ))}
        {limite > 0 ? (
          <span
            className="absolute inset-x-0 border-t-2 border-dashed border-foreground"
            style={{ bottom: `${(limite / topo) * 100}%` }}
          />
        ) : null}
      </div>
      <dl className="mt-2 grid grid-cols-4 gap-3 text-center">
        {rendaComprometida.map((item) => (
          <div key={item.prazo} className="flex min-w-0 flex-col-reverse justify-end">
            <dt className="text-[13px] leading-[18px] text-muted-foreground">{item.prazo}</dt>
            <dd className="text-[15px] font-semibold leading-5 tabular-nums">
              {texto(item)}
              <span className="sr-only">
                {`, ${formatarReais(item.obrigacoes)} a pagar para ${formatarReais(item.receitaPrevista)} de receita prevista`}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
