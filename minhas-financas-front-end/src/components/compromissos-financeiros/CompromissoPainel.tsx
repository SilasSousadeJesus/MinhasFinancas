"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/types/api";
import { CompromissoFinanceiroItem } from "@/types/compromissos-financeiros";

const IDEIAS = ["Guardar uma parte do salário todo mês", "Não fazer novas dívidas este ano", "Quitar um empréstimo antes do prazo"];

export interface TextosDoCompromisso {
  descricao: string;
  observacoes: string | null;
}

interface CompromissoPainelProps {
  aberto: boolean;
  /** Sem compromisso, o painel registra um novo. */
  compromisso: CompromissoFinanceiroItem | null;
  /** Texto inicial de um compromisso novo, que a pessoa pode mudar. */
  sugestao?: string;
  aoFechar: () => void;
  aoSalvar: (textos: TextosDoCompromisso) => Promise<void>;
}

export function CompromissoPainel({ aberto, compromisso, sugestao = "", aoFechar, aoSalvar }: CompromissoPainelProps) {
  const [descricao, setDescricao] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setDescricao(compromisso?.descricao ?? sugestao);
      setObservacoes(compromisso?.observacoes ?? "");
      setErro("");
    }
  }, [aberto, compromisso, sugestao]);

  async function enviar() {
    const textos = { descricao: descricao.trim(), observacoes: observacoes.trim() || null };
    if (!textos.descricao) {
      setErro("Escreva o que você decidiu fazer.");
      return;
    }

    if (compromisso && textos.descricao === compromisso.descricao && textos.observacoes === (compromisso.observacoes ?? null)) {
      aoFechar();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(textos);
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o compromisso. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo={compromisso ? "Editar compromisso" : "Novo compromisso"}
      descricao="O que você decidiu fazer e uma anotação opcional"
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      <div className="grid gap-2">
        <label htmlFor="compromisso-descricao" className="font-semibold">
          O que você decidiu fazer?
        </label>
        <Textarea
          id="compromisso-descricao"
          rows={3}
          maxLength={1000}
          required
          className="text-[15px]"
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
        />
      </div>
      {compromisso || sugestao ? null : (
        <div className="grid gap-2">
          <p className="text-sm text-muted-foreground">Algumas ideias</p>
          {IDEIAS.map((ideia) => (
            <button
              key={ideia}
              type="button"
              className="min-h-11 rounded-md border border-input px-3.5 py-2 text-left text-[15px] leading-[22px] outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring"
              onClick={() => setDescricao(ideia)}
            >
              {ideia}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2">
        <label htmlFor="compromisso-anotacao" className="font-semibold">
          Anotação (opcional)
        </label>
        <Textarea
          id="compromisso-anotacao"
          rows={4}
          maxLength={4000}
          aria-describedby="compromisso-anotacao-ajuda"
          className="text-[15px]"
          value={observacoes}
          onChange={(evento) => setObservacoes(evento.target.value)}
        />
        <p id="compromisso-anotacao-ajuda" className="text-sm text-muted-foreground">
          Use para lembrar o motivo ou até quando vale.
        </p>
      </div>
    </PainelFormulario>
  );
}
