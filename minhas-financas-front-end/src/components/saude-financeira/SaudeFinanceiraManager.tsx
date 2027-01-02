"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, CircleAlert, Clock3, RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/auth-provider";
import { buscarSaudeFinanceira } from "@/services/api/saude-financeira";
import { formatarReais } from "@/lib/formatos";
import { ApiError } from "@/types/api";
import { LeituraSaudeFinanceira, SaudeFinanceiraData } from "@/types/saude-financeira";

import { AreasDaNota } from "./AreasDaNota";
import { destinos } from "./destinos";
import { PainelNota } from "./PainelNota";

export function SaudeFinanceiraManager() {
  const { session } = useAuth();
  const [dados, setDados] = useState<SaudeFinanceiraData | null>(null);
  const [erro, setErro] = useState("");
  const usuarioId = session?.usuario.id;
  const token = session?.token;

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    setErro("");

    try {
      const resposta = await buscarSaudeFinanceira(usuarioId, token, { enabled: false });
      setDados(resposta.dados);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Confira a conexão e tente de novo.");
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] gap-4 md:gap-5">
        <h1 className="text-[32px] font-bold leading-9">Saúde financeira</h1>

        {erro ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Não foi possível calcular a sua nota</p>
              <p className="break-words">{erro}</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={() => void carregar()}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : !dados ? (
          <Carregando />
        ) : dados.resumo.mfScore.dadosEssenciaisInsuficientes ? (
          <FaltamDados leitura={dados.leitura} />
        ) : (
          <>
            <PainelNota score={dados.resumo.mfScore} leitura={dados.leitura} />
            <AvisoDeAtraso atraso={dados.leitura.atraso} />
            <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <PorOndeComecar leitura={dados.leitura} />
              <AreasDaNota score={dados.resumo.mfScore} leitura={dados.leitura} />
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function AvisoDeAtraso({ atraso }: Pick<LeituraSaudeFinanceira, "atraso">) {
  if (!atraso) {
    return null;
  }

  return (
    <div role="status" className="flex gap-3 rounded-md bg-atencao-suave p-4">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-atencao" aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold">Contas atrasadas descontam {atraso.pontos} pontos da sua nota</p>
        <p>
          São {formatarReais(atraso.valor)} em atraso. A conta mais antiga venceu há{" "}
          {atraso.dias === 1 ? "1 dia" : `${atraso.dias} dias`}. Depois de pagar, a nota volta a subir aos poucos.{" "}
          <Link href={destinos[1].rota} className="font-semibold text-primary underline underline-offset-[3px]">
            {destinos[1].texto}
          </Link>
        </p>
      </div>
    </div>
  );
}

function PorOndeComecar({ leitura }: { leitura: LeituraSaudeFinanceira }) {
  const passos = leitura.porOndeComecar.flatMap((codigo) => leitura.areas.find((area) => area.codigo === codigo) ?? []);

  return (
    <section aria-label="Por onde começar" className="rounded-xl border bg-card">
      <div className="px-4 pb-4 pt-5 md:px-6">
        <h2 className="text-lg font-semibold leading-6">Por onde começar</h2>
        <p className="text-sm text-muted-foreground">
          {passos.length > 0 ? "O que mais pesa na sua nota agora" : "Nenhuma área pede atenção agora"}
        </p>
      </div>
      {passos.length > 0 ? (
        <ol>
          {passos.map((area) => (
            <li key={area.codigo} className="grid gap-1.5 border-t px-4 py-[18px] md:px-6">
              <h3 className="text-base font-semibold leading-[22px]">{area.passo}</h3>
              <p className="text-sm">{area.frase}</p>
              <p className="text-sm text-muted-foreground">{area.acao}</p>
              <Link
                href={destinos[area.destino].rota}
                className="inline-flex min-h-10 items-center justify-self-start text-sm font-semibold text-primary underline underline-offset-[3px]"
              >
                {destinos[area.destino].texto}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="border-t px-4 py-6 text-sm md:px-6">
          Todas as áreas estão com nota 80 ou mais. Abra uma delas para ver os números.
        </p>
      )}
    </section>
  );
}

function FaltamDados({ leitura }: { leitura: LeituraSaudeFinanceira }) {
  const itens = [
    { nome: "Receitas e despesas", pronto: leitura.possuiLancamentos, rota: "/lancamentos", acao: "Registrar lançamentos" },
    { nome: "Bens e dívidas no patrimônio", pronto: leitura.possuiBensOuDividas, rota: "/patrimonio", acao: "Cadastrar bens e dívidas" },
    { nome: "Metas e limites no perfil financeiro", pronto: leitura.perfilCompleto, rota: "/perfil-financeiro", acao: "Preencher perfil" },
  ];

  return (
    <section className="grid justify-items-center gap-3 rounded-xl border bg-card px-4 py-12 text-center md:px-6">
      <h2 className="text-[22px] font-semibold leading-7">Ainda faltam dados para a sua nota</h2>
      <p className="max-w-[52ch] text-muted-foreground">
        Com estas informações, o cálculo mostra a sua situação de verdade.
      </p>
      <ul className="mt-3 w-full max-w-[520px] text-left">
        {itens.map(({ nome, pronto }) => (
          <li key={nome} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t py-3.5">
            <span className="font-semibold">{nome}</span>
            <span className="inline-flex items-center gap-1.5 text-sm">
              {pronto ? <Check className="h-4 w-4 text-primary" aria-hidden /> : <Clock3 className="h-4 w-4" aria-hidden />}
              {pronto ? "Pronto" : "Falta preencher"}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {itens
          .filter((item) => !item.pronto)
          .map(({ rota, acao }, indice) => (
            <Button key={rota} asChild variant={indice === 0 ? "default" : "outline"} className="h-11 font-semibold">
              <Link href={rota}>{acao}</Link>
            </Button>
          ))}
      </div>
    </section>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid gap-3">
        <p role="status" className="text-sobre-profundo-suave">
          Calculando sua nota…
        </p>
        <Skeleton className="h-[72px] w-60 max-w-full bg-white/15" />
        <Skeleton className="h-5 w-80 max-w-full bg-white/15" />
      </div>
      <div aria-hidden className="grid items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {[
          { titulo: "Por onde começar", linhas: 3 },
          { titulo: "De onde vem a nota", linhas: 5 },
        ].map(({ titulo, linhas }) => (
          <div key={titulo} className="rounded-xl border bg-card">
            <p className="px-4 py-5 font-titulo text-lg font-semibold leading-6 md:px-6">{titulo}</p>
            {Array.from({ length: linhas }, (_, indice) => (
              <div key={indice} className="grid gap-3 border-t px-4 py-5 md:px-6">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3 w-11/12" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
