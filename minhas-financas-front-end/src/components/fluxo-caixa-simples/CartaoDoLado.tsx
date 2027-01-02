"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { EtiquetaSituacao } from "@/components/lancamentos/EtiquetaSituacao";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { ItemFluxoCaixa, LadoFluxoCaixa } from "@/types/fluxo-caixa-simples";

export type Agrupamento = "categoria" | "data";

const lados = {
  receitas: { titulo: "Receitas", tipo: 1, cor: "text-entrada", feito: "Recebido", falta: "A receber" },
  despesas: { titulo: "Despesas", tipo: 0, cor: "text-saida", feito: "Pago", falta: "Pendente" },
};

interface CartaoDoLadoProps {
  lado: keyof typeof lados;
  dados: LadoFluxoCaixa;
  agrupamento: Agrupamento;
  /** AAAA-MM, para abrir Lançamentos no mesmo mês. */
  mes: string;
}

/** As receitas ou as despesas do mês, por categoria ou por data. */
export function CartaoDoLado({ lado, dados, agrupamento, mes }: CartaoDoLadoProps) {
  const { titulo, tipo, cor } = lados[lado];
  const { total, parteRealizada, nota, categorias } = dados;
  const [abertas, setAbertas] = useState(() => (lado === "despesas" ? categorias.slice(0, 1).map(({ nome }) => nome) : []));
  const porData = categorias
    .flatMap(({ nome, itens }) => itens.map((item) => ({ item, categoria: nome })))
    .sort((a, b) => a.item.dataVencimento.localeCompare(b.item.dataVencimento) || a.item.descricao.localeCompare(b.item.descricao));

  return (
    <section className="grid min-w-0 grid-cols-1 gap-4 rounded-xl border bg-card p-4 md:p-6" aria-label={titulo}>
      <header className="grid grid-cols-1 gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h3 className="text-lg font-semibold leading-6">{titulo}</h3>
          <Link
            href={`/lancamentos?mes=${mes}&tipo=${tipo}`}
            aria-label={`Ver ${titulo.toLowerCase()} em Lançamentos`}
            className="inline-flex min-h-11 items-center rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Ver em Lançamentos
          </Link>
        </div>
        <p className="break-words font-titulo text-[28px] font-bold leading-[34px] tabular-nums">{formatarReais(total)}</p>
        {categorias.length > 0 ? (
          <>
            <div aria-hidden className={cn("flex h-3 overflow-hidden rounded-full bg-superficie-suave", cor)}>
              <i className="bg-current" style={{ width: `${parteRealizada}%` }} />
              {parteRealizada < 100 ? <i className="hachura flex-1" /> : null}
            </div>
            <p className="text-sm tabular-nums text-muted-foreground">{nota}</p>
          </>
        ) : null}
      </header>

      {categorias.length === 0 ? (
        <p className="border-t pt-4 text-muted-foreground">{nota}</p>
      ) : agrupamento === "data" ? (
        <ul>
          {porData.map(({ item, categoria }) => (
            <Lancamento key={item.id} item={item} lado={lado} categoria={categoria} />
          ))}
        </ul>
      ) : (
        <ul>
          {categorias.map(({ nome, total: valor, parte, detalhe, itens }) => {
            const aberta = abertas.includes(nome);

            return (
              <li key={nome} className="border-t">
                <button
                  type="button"
                  aria-expanded={aberta}
                  onClick={() => setAbertas(aberta ? abertas.filter((outra) => outra !== nome) : [...abertas, nome])}
                  className="grid min-h-[60px] w-full grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5 rounded-sm py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <ChevronRight className={cn("h-[18px] w-[18px] transition-transform", aberta && "rotate-90")} aria-hidden />
                  <span className="break-words font-semibold">{nome}</span>
                  <span className="font-semibold tabular-nums">{formatarReais(valor)}</span>
                  <span aria-hidden className={cn("col-span-2 col-start-2 h-1.5 overflow-hidden rounded-full bg-superficie-suave", cor)}>
                    <i className="block h-full rounded-full bg-current" style={{ width: `${parte}%` }} />
                  </span>
                  <span className="col-span-2 col-start-2 text-sm text-muted-foreground">{detalhe}</span>
                </button>
                {aberta ? (
                  <ul className="mb-3 ml-[30px]">
                    {itens.map((item) => (
                      <Lancamento key={item.id} item={item} lado={lado} />
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Lancamento({ item, lado, categoria }: { item: ItemFluxoCaixa; lado: keyof typeof lados; categoria?: string }) {
  const { descricao, dataVencimento, valor, realizado, atrasado } = item;
  const dia = new Date(dataVencimento).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t py-3">
      <span className="break-words font-semibold">{descricao}</span>
      <span className="justify-self-end font-semibold tabular-nums">{formatarReais(valor)}</span>
      <span className="min-w-0 break-words text-sm text-muted-foreground">
        Dia {dia}
        {categoria ? `, ${categoria}` : ""}
      </span>
      <span className="justify-self-end">
        {realizado ? (
          <EtiquetaSituacao situacao="concluido">{lados[lado].feito}</EtiquetaSituacao>
        ) : atrasado ? (
          <EtiquetaSituacao situacao="atrasado">Atrasado</EtiquetaSituacao>
        ) : (
          <EtiquetaSituacao situacao="pendente">{lados[lado].falta}</EtiquetaSituacao>
        )}
      </span>
    </li>
  );
}
