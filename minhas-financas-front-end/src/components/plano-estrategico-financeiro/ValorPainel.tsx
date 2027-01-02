"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { lerValor, valorValido } from "@/components/plano-estrategico-financeiro/objetivos";
import { PreviaPorMes } from "@/components/plano-estrategico-financeiro/PreviaPorMes";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/types/api";
import { ObjetivoPlanoEstrategico, PreviaObjetivoPlano, SimularObjetivoPayload } from "@/types/plano-estrategico-financeiro";

interface ValorPainelProps {
  objetivo: ObjetivoPlanoEstrategico | null;
  aoFechar: () => void;
  aoSimular: (valores: SimularObjetivoPayload) => Promise<PreviaObjetivoPlano | null>;
  aoSalvar: (objetivo: ObjetivoPlanoEstrategico, valorAtual: number) => Promise<void>;
}

export function ValorPainel({ objetivo, aoFechar, aoSimular, aoSalvar }: ValorPainelProps) {
  // Mantém o conteúdo enquanto o painel desliza para fora.
  const [exibido, setExibido] = useState<ObjetivoPlanoEstrategico | null>(null);
  const [texto, setTexto] = useState("");
  const [problema, setProblema] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (objetivo) {
      setExibido(objetivo);
      setTexto(String(objetivo.valorAtual ?? 0));
      setProblema("");
      setErro("");
    }
  }, [objetivo]);

  const valido = texto.trim() !== "" && valorValido(texto);

  async function enviar() {
    if (!objetivo) {
      return;
    }

    if (!valido) {
      setProblema("Informe o valor até agora. Pode ser zero.");
      document.getElementById("valor-do-objetivo")?.focus();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(objetivo, Number(texto));
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o valor. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={objetivo !== null}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo="Atualizar valor"
      descricao="Quanto você já juntou ou pagou neste objetivo"
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      <p className="break-words text-muted-foreground">{exibido?.titulo}</p>
      <div className="grid gap-2">
        <label htmlFor="valor-do-objetivo" className="font-semibold">
          Valor até agora
        </label>
        <Input
          id="valor-do-objetivo"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          className="tabular-nums"
          aria-invalid={Boolean(problema)}
          aria-describedby={problema ? "valor-do-objetivo-erro" : undefined}
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setProblema("");
          }}
        />
        {problema ? (
          <p id="valor-do-objetivo-erro" role="alert" className="text-sm font-semibold text-saida">
            {problema}
          </p>
        ) : null}
      </div>
      <PreviaPorMes
        valores={objetivo && valido ? { valorAlvo: objetivo.valorAlvo, valorAtual: lerValor(texto), dataAlvo: objetivo.dataAlvo } : null}
        aoSimular={aoSimular}
      />
    </PainelFormulario>
  );
}
