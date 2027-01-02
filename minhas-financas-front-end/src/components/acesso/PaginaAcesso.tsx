import { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Barra = "aconteceu" | "hoje" | "futuro";

interface PaginaAcessoProps {
  frase: string;
  apoio: string;
  /** Altura de cada barra, em porcentagem, e o momento que ela representa. */
  barras: [altura: number, momento: Barra][];
  children: ReactNode;
}

const estiloBarra: Record<Barra, string> = {
  aconteceu: "bg-current",
  hoje: "bg-sol",
  futuro: "hachura",
};

const legenda: [Barra, string][] = [
  ["aconteceu", "O que já aconteceu"],
  ["hoje", "Hoje"],
  ["futuro", "O que vem pela frente"],
];

/** Estrutura das telas de entrada: a identidade de um lado e o formulário do outro. No celular, ela vira uma faixa no topo. */
export function PaginaAcesso({ frase, apoio, barras, children }: PaginaAcessoProps) {
  const momentos = new Set(barras.map(([, momento]) => momento));

  return (
    <div className="grid min-h-screen grid-rows-[auto_1fr] bg-background text-foreground lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:grid-rows-1">
      <section className="flex flex-col justify-between gap-5 bg-profundo px-5 pt-6 text-sobre-profundo lg:gap-10 lg:px-14 lg:py-12">
        <p className="font-titulo text-[22px] font-bold leading-7">Minhas Finanças</p>
        <div>
          <p className="text-balance font-titulo text-[26px] font-bold leading-[33px] lg:max-w-[15ch] lg:text-[46px] lg:leading-[54px]">
            {frase}
          </p>
          <p className="mt-4 hidden max-w-[42ch] text-lg leading-7 text-sobre-profundo-suave lg:block">{apoio}</p>
        </div>
        <div className="grid gap-[18px] text-sobre-profundo-suave" aria-hidden>
          <div className="flex h-16 items-end gap-[5px] border-white/35 lg:h-[190px] lg:gap-2.5 lg:border-b-[1.5px]">
            {barras.map(([altura, momento], indice) => (
              <i key={indice} className={cn("flex-1 rounded-t-[5px]", estiloBarra[momento])} style={{ height: `${altura}%` }} />
            ))}
          </div>
          <p className="hidden flex-wrap gap-x-6 gap-y-1.5 text-sm lg:flex">
            {legenda
              .filter(([momento]) => momentos.has(momento))
              .map(([momento, texto]) => (
                <span key={momento} className="inline-flex items-center gap-2">
                  <i className={cn("h-3 w-[18px] rounded-[3px]", estiloBarra[momento])} />
                  {texto}
                </span>
              ))}
          </p>
        </div>
      </section>
      <main className="grid content-start justify-items-center px-5 pb-8 pt-7 lg:content-center lg:px-8 lg:py-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}
