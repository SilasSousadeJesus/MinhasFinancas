"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/types/api";

interface AnotacaoPainelProps {
  aberto: boolean;
  anotacao: string;
  aoFechar: () => void;
  aoSalvar: (anotacao: string) => Promise<void>;
}

export function AnotacaoPainel({ aberto, anotacao, aoFechar, aoSalvar }: AnotacaoPainelProps) {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setTexto(anotacao);
      setErro("");
    }
  }, [aberto, anotacao]);

  async function enviar() {
    if (texto.trim() === anotacao) {
      aoFechar();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(texto.trim());
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar a anotação. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo="Anotação"
      descricao="Anotação livre sobre o seu plano"
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      <label htmlFor="anotacao-do-perfil" className="font-semibold">
        O que você quer lembrar sobre este plano?
      </label>
      <Textarea
        id="anotacao-do-perfil"
        rows={6}
        maxLength={1000}
        className="text-[15px]"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
      />
    </PainelFormulario>
  );
}
