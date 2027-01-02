"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CircleAlert, Copy, Handshake, RefreshCw, Trash2 } from "lucide-react";

import { quandoFoi, tituloDaPergunta } from "@/components/assistente-financeiro/analises";
import { TextoDaIa } from "@/components/assistente-financeiro/TextoDaIa";
import { Button } from "@/components/ui/button";
import { lerAnalise } from "@/lib/analise-assistente";
import { AnaliseAssistenteExibida } from "@/types/assistente-financeiro";

/** Números em sequência, mesmo quando a IA quebra o plano em mais de uma lista. */
const estiloPlano =
  "max-w-[760px] gap-0 [&>p:not(:first-child)]:pt-3 [&>p]:pb-2 [counter-reset:passo] [&>ol>li]:relative [&>ol>li]:border-t [&>ol>li]:py-3 [&>ol>li]:pl-11 [&>ol>li]:[counter-increment:passo] [&>ol>li]:before:absolute [&>ol>li]:before:left-0 [&>ol>li]:before:top-[11px] [&>ol>li]:before:grid [&>ol>li]:before:h-7 [&>ol>li]:before:w-7 [&>ol>li]:before:place-items-center [&>ol>li]:before:rounded-full [&>ol>li]:before:bg-marca-suave [&>ol>li]:before:text-[15px] [&>ol>li]:before:font-semibold [&>ol>li]:before:content-[counter(passo)] [&>ol]:list-none [&>ol]:gap-0 [&>ol]:pl-0 [&>ol:first-child>li:first-child]:border-t-0";

interface AnaliseAbertaProps {
  analise: AnaliseAssistenteExibida;
  ocupado: boolean;
  aoCopiar: () => void;
  aoExcluir?: () => void;
  aoPerguntarDeNovo: () => void;
  aoCriarCompromisso: (sugestao: string) => void;
}

export function AnaliseAberta({ analise, ocupado, aoCopiar, aoExcluir, aoPerguntarDeNovo, aoCriarCompromisso }: AnaliseAbertaProps) {
  const [completa, setCompleta] = useState(false);
  const { conclusao, plano, detalhes, sugestao } = useMemo(
    () => lerAnalise(analise.conteudo, analise.sugestaoCompromisso),
    [analise.conteudo, analise.sugestaoCompromisso]
  );
  const temResumo = Boolean(conclusao || plano);

  useEffect(() => setCompleta(false), [analise.conteudo]);

  return (
    <section aria-labelledby="analise-titulo" className="grid grid-cols-1 gap-5 rounded-xl border bg-card px-4 py-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="analise-titulo" tabIndex={-1} className="break-words text-[22px] font-semibold leading-7 outline-none">
            {tituloDaPergunta(analise.perguntaUsuario)}
          </h2>
          <p className="text-sm text-muted-foreground">{quandoFoi(analise.dataGeracao)}</p>
        </div>
        <div className="-mr-2 flex shrink-0">
          {analise.conteudo ? (
            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Copiar a resposta" onClick={aoCopiar}>
              <Copy className="h-5 w-5" aria-hidden />
            </Button>
          ) : null}
          {aoExcluir ? (
            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Excluir esta análise" disabled={ocupado} onClick={aoExcluir}>
              <Trash2 className="h-5 w-5" aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>

      {!analise.conteudo ? (
        <>
          <div className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Esta pergunta ficou sem resposta</p>
              <p>A IA não respondeu naquele momento.</p>
            </div>
          </div>
          <Button variant="outline" className="h-11 gap-2 justify-self-start bg-card font-semibold" disabled={ocupado} onClick={aoPerguntarDeNovo}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Perguntar de novo
          </Button>
        </>
      ) : (
        <>
          {conclusao ? <TextoDaIa className="max-w-[68ch] text-lg leading-7 md:text-xl md:leading-[31px]">{conclusao}</TextoDaIa> : null}
          {plano ? (
            <div>
              <h3 className="text-[19px] font-semibold leading-[26px]">O que fazer, em ordem</h3>
              <TextoDaIa className={estiloPlano}>{plano}</TextoDaIa>
            </div>
          ) : null}
          {sugestao ? (
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-md bg-marca-suave px-4 py-4 md:px-5">
              <p className="min-w-0 flex-[1_1_260px] [overflow-wrap:anywhere]">
                <b className="block font-semibold">Sugestão de compromisso</b>
                {sugestao}
              </p>
              {analise.compromissoFinanceiroId ? (
                <Link href="/compromissos-financeiros" className="flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">
                  Ver em Compromissos
                </Link>
              ) : (
                <Button className="h-11 w-full gap-2 font-semibold sm:w-auto" disabled={ocupado} onClick={() => aoCriarCompromisso(sugestao)}>
                  <Handshake className="h-[18px] w-[18px]" aria-hidden />
                  Criar compromisso
                </Button>
              )}
            </div>
          ) : null}
          {temResumo && detalhes ? (
            <Button
              variant="outline"
              className="h-11 justify-self-start bg-card font-semibold"
              aria-expanded={completa}
              onClick={() => setCompleta(!completa)}
            >
              {completa ? "Mostrar menos" : "Ler a análise completa"}
            </Button>
          ) : null}
          {detalhes && (completa || !temResumo) ? <TextoDaIa className="max-w-[68ch]">{detalhes}</TextoDaIa> : null}
          <p className="text-sm text-muted-foreground">A IA pode errar. Confira os números antes de decidir.</p>
        </>
      )}
    </section>
  );
}
