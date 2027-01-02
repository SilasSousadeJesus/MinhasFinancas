"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { contarMeses, lerCampoDeMes, MesDoAno, nomeCompleto, paraCampoDeMes, somarMeses } from "@/components/fluxo-caixa-simples/meses";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { ExportarFluxoCaixaSimplesParams } from "@/services/api/fluxo-caixa-simples";
import { ApiError } from "@/types/api";

const MAXIMO_DE_MESES = 12;

type Periodo = ExportarFluxoCaixaSimplesParams["tipoPeriodo"];

interface ExportarPainelProps {
  aberto: boolean;
  mes: MesDoAno;
  aoMudarAberto: (aberto: boolean) => void;
  aoExportar: (params: ExportarFluxoCaixaSimplesParams) => Promise<void>;
}

/** Escolhe os meses que vão para a planilha. */
export function ExportarPainel({ aberto, mes, aoMudarAberto, aoExportar }: ExportarPainelProps) {
  const [periodo, setPeriodo] = useState<Periodo>("mes-atual");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [erro, setErro] = useState("");
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setPeriodo("mes-atual");
      setDe(paraCampoDeMes(somarMeses(mes, -5)));
      setAte(paraCampoDeMes(mes));
      setErro("");
    }
    // O período só recomeça quando o painel abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  const opcoes: { valor: Periodo; nome: string; descricao: string }[] = [
    { valor: "mes-atual", nome: "Só um mês", descricao: nomeCompleto(mes) },
    { valor: "intervalo", nome: "Um período", descricao: `Escolha até ${MAXIMO_DE_MESES} meses` },
    { valor: "ano", nome: "O ano inteiro", descricao: `Janeiro a dezembro de ${mes.ano}` },
  ];

  function montarPedido(): ExportarFluxoCaixaSimplesParams | string {
    if (periodo === "ano") {
      return { tipoPeriodo: periodo, ano: mes.ano };
    }

    if (periodo === "mes-atual") {
      return { tipoPeriodo: periodo, ano: mes.ano, mes: mes.mes };
    }

    const inicio = lerCampoDeMes(de);
    const fim = lerCampoDeMes(ate);
    if (!inicio || !fim) {
      return "Informe o primeiro e o último mês.";
    }

    const quantidade = contarMeses(inicio, fim);
    if (quantidade < 1) {
      return "O último mês precisa ser igual ou posterior ao primeiro.";
    }

    return quantidade > MAXIMO_DE_MESES
      ? `O período tem ${quantidade} meses. Escolha até ${MAXIMO_DE_MESES}.`
      : { tipoPeriodo: periodo, anoInicial: inicio.ano, mesInicial: inicio.mes, anoFinal: fim.ano, mesFinal: fim.mes };
  }

  async function exportar() {
    const pedido = montarPedido();
    if (typeof pedido === "string") {
      setErro(pedido);
      return;
    }

    try {
      setErro("");
      setExportando(true);
      await aoExportar(pedido);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível gerar a planilha. Tente de novo.");
    } finally {
      setExportando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Exportar para Excel"
      descricao="Escolha os meses que vão para a planilha."
      erro={erro}
      salvando={exportando}
      rotuloSalvar="Exportar"
      rotuloSalvando="Exportando..."
      aoEnviar={exportar}
    >
      <p className="text-muted-foreground">A planilha sai com uma aba para cada mês.</p>
      <fieldset className="grid gap-2.5">
        <legend className="sr-only">Meses da planilha</legend>
        {opcoes.map(({ valor, nome, descricao }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={periodo === valor}
            onClick={() => {
              setPeriodo(valor);
              setErro("");
            }}
            className={cn(
              "grid gap-0.5 rounded-md border-[1.5px] border-linha-forte px-4 py-3.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              periodo === valor && "border-primary bg-accent shadow-[inset_0_0_0_1px_hsl(var(--marca))]"
            )}
          >
            <span className="font-semibold">{nome}</span>
            <span className="text-sm text-muted-foreground">{descricao}</span>
          </button>
        ))}
      </fieldset>
      {periodo === "intervalo" ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="grid min-w-0 grid-cols-1 gap-1.5">
            <Label htmlFor="exportar-de">Do mês</Label>
            <Input id="exportar-de" type="month" placeholder="AAAA-MM" value={de} onChange={(evento) => setDe(evento.target.value)} />
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-1.5">
            <Label htmlFor="exportar-ate">Até o mês</Label>
            <Input id="exportar-ate" type="month" placeholder="AAAA-MM" value={ate} onChange={(evento) => setAte(evento.target.value)} />
          </div>
        </div>
      ) : null}
    </PainelFormulario>
  );
}
