"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert, Download, Plus, RefreshCw } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { Agrupamento, CartaoDoLado } from "@/components/fluxo-caixa-simples/CartaoDoLado";
import { ExportarPainel } from "@/components/fluxo-caixa-simples/ExportarPainel";
import { MesDoAno, paraCampoDeMes } from "@/components/fluxo-caixa-simples/meses";
import { PainelMeses, temLancamentos } from "@/components/fluxo-caixa-simples/PainelMeses";
import { NovoLancamentoModal } from "@/components/lancamentos/NovoLancamentoModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { buscarFluxoCaixa, exportarFluxoCaixaSimplesExcel, ExportarFluxoCaixaSimplesParams } from "@/services/api/fluxo-caixa-simples";
import { MesFluxoCaixa, MomentoMes } from "@/types/fluxo-caixa-simples";

const agrupamentos: { valor: Agrupamento; nome: string }[] = [
  { valor: "categoria", nome: "Por categoria" },
  { valor: "data", nome: "Por data" },
];

export function FluxoCaixaSimplesManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const [meses, setMeses] = useState<MesFluxoCaixa[]>([]);
  const [selecionado, setSelecionado] = useState<MesFluxoCaixa | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [agrupamento, setAgrupamento] = useState<Agrupamento>("categoria");
  const [exportar, setExportar] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  /** O último mês pedido, para tentar de novo depois de uma falha. */
  const pedido = useRef<MesDoAno | undefined>(undefined);

  const carregar = useCallback(
    async (mes?: MesDoAno) => {
      if (!token) {
        return;
      }

      pedido.current = mes;
      try {
        setErro(false);
        setCarregando(true);
        const recebidos = (await buscarFluxoCaixa(token, mes)).dados?.meses ?? [];
        setMeses(recebidos);
        setSelecionado(
          recebidos.find((item) => (mes ? item.ano === mes.ano && item.mes === mes.mes : item.momento === MomentoMes.Atual)) ?? null
        );
      } catch {
        setErro(true);
      } finally {
        setCarregando(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function escolher({ ano, mes }: MesDoAno) {
    // Os botões continuam ativos durante a busca, para não perder o foco do teclado.
    if (carregando) {
      return;
    }

    const carregado = meses.find((item) => item.ano === ano && item.mes === mes);
    if (carregado) {
      setSelecionado(carregado);
      setErro(false);
    } else {
      void carregar({ ano, mes });
    }
  }

  async function baixar(params: ExportarFluxoCaixaSimplesParams) {
    if (!usuarioId || !token) {
      return;
    }

    const endereco = URL.createObjectURL(await exportarFluxoCaixaSimplesExcel(usuarioId, params, token));
    const link = document.createElement("a");
    link.href = endereco;
    link.download = "fluxo-caixa.xlsx";
    link.click();
    URL.revokeObjectURL(endereco);
    setExportar(false);
    setAviso({ texto: "Planilha exportada." });
  }

  const comLancamentos = selecionado ? temLancamentos(selecionado) : false;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-9">Fluxo de caixa</h1>
          {meses.some(temLancamentos) ? (
            <Button variant="outline" className="h-11 gap-2 bg-card font-semibold" onClick={() => setExportar(true)}>
              <Download className="h-[18px] w-[18px]" aria-hidden />
              Exportar
            </Button>
          ) : null}
        </div>

        {erro ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Não foi possível carregar o fluxo de caixa</p>
              <p>Seus lançamentos estão guardados. Confira a conexão e tente de novo.</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={() => carregar(pedido.current)}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        {!selecionado ? (
          carregando && !erro ? <Carregando /> : null
        ) : (
          <>
            <PainelMeses
              meses={meses}
              selecionado={selecionado}
              carregando={carregando}
              aoEscolher={escolher}
              vazio={
                <div className="grid justify-items-start gap-4">
                  <p className="text-sobre-profundo-suave">
                    Registre um lançamento para ver quanto entra, quanto sai e quanto sobra.
                  </p>
                  <NovoLancamentoModal
                    onCreated={() => carregar(selecionado)}
                    gatilho={
                      <Button className="h-11 gap-2 bg-white font-semibold text-[#07343c] hover:bg-white/90">
                        <Plus className="h-5 w-5" aria-hidden />
                        Novo lançamento
                      </Button>
                    }
                  />
                </div>
              }
            />

            {comLancamentos ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[22px] font-semibold leading-7">O que entrou e o que saiu</h2>
                  <div role="group" aria-label="Como mostrar" className="flex w-full rounded-xl border bg-superficie-suave p-1 sm:w-auto">
                    {agrupamentos.map(({ valor, nome }) => (
                      <button
                        key={valor}
                        type="button"
                        aria-pressed={agrupamento === valor}
                        onClick={() => setAgrupamento(valor)}
                        className={cn(
                          "min-h-11 flex-1 whitespace-nowrap rounded-lg px-4 text-[15px] font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:flex-none",
                          agrupamento === valor && "bg-card shadow-[0_0_0_1.5px_hsl(var(--marca))]"
                        )}
                      >
                        {nome}
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  key={paraCampoDeMes(selecionado)}
                  className="grid grid-cols-1 items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
                >
                  <CartaoDoLado lado="receitas" dados={selecionado.receitas} agrupamento={agrupamento} mes={paraCampoDeMes(selecionado)} />
                  <CartaoDoLado lado="despesas" dados={selecionado.despesas} agrupamento={agrupamento} mes={paraCampoDeMes(selecionado)} />
                </div>
              </>
            ) : null}
          </>
        )}
      </div>

      {selecionado ? <ExportarPainel aberto={exportar} mes={selecionado} aoMudarAberto={setExportar} aoExportar={baixar} /> : null}
      <AvisoFlutuante aviso={aviso} aoFechar={() => setAviso(null)} />
    </main>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid grid-cols-1 gap-5">
        <p role="status" className="text-sobre-profundo-suave">
          Carregando o fluxo de caixa…
        </p>
        <Skeleton className="h-10 w-[70%] bg-white/15" />
        <Skeleton className="h-[190px] w-full bg-white/15" />
      </div>
      <div aria-hidden className="grid grid-cols-1 items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {[2, 5].map((linhas) => (
          <div key={linhas} className="grid gap-4 rounded-xl border bg-card p-4 md:p-6">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-8 w-3/5" />
            {Array.from({ length: linhas }, (_, posicao) => (
              <Skeleton key={posicao} className="h-11 w-full" />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
