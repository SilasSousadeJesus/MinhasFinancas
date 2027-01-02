"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/types/api";
import { PlanoEstrategicoFinanceiroDetalhe, SalvarPlanoEstrategicoFinanceiroPayload } from "@/types/plano-estrategico-financeiro";

interface PlanoPainelProps {
  aberto: boolean;
  plano: PlanoEstrategicoFinanceiroDetalhe | null;
  aoFechar: () => void;
  aoSalvar: (mudanca: Partial<SalvarPlanoEstrategicoFinanceiroPayload>) => Promise<void>;
}

export function PlanoPainel({ aberto, plano, aoFechar, aoSalvar }: PlanoPainelProps) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [observacao, setObservacao] = useState("");
  const [semNome, setSemNome] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto && plano) {
      setNome(plano.nome);
      setDescricao(plano.descricao ?? "");
      setObservacao(plano.observacao ?? "");
      setSemNome(false);
      setErro("");
    }
  }, [aberto, plano]);

  async function enviar() {
    if (!nome.trim()) {
      setSemNome(true);
      document.getElementById("plano-nome")?.focus();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar({ nome: nome.trim(), descricao: descricao.trim() || null, observacao: observacao.trim() || null });
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o plano. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo="Editar plano"
      descricao="Nome do plano e o que orienta as suas decisões"
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      <div className="grid gap-2">
        <label htmlFor="plano-nome" className="font-semibold">
          Nome do plano
        </label>
        <Input
          id="plano-nome"
          maxLength={200}
          required
          aria-invalid={semNome}
          aria-describedby={semNome ? "plano-nome-erro" : undefined}
          value={nome}
          onChange={(evento) => {
            setNome(evento.target.value);
            setSemNome(false);
          }}
        />
        {semNome ? (
          <p id="plano-nome-erro" role="alert" className="text-sm font-semibold text-saida">
            Dê um nome ao plano.
          </p>
        ) : null}
      </div>
      <div className="grid gap-2">
        <label htmlFor="plano-descricao" className="font-semibold">
          O que orienta as suas decisões?
        </label>
        <Textarea
          id="plano-descricao"
          rows={5}
          maxLength={4000}
          className="text-[15px]"
          aria-describedby="plano-descricao-ajuda"
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
        />
        <p id="plano-descricao-ajuda" className="text-sm text-muted-foreground">
          Por exemplo, o que você não abre mão ou quer evitar.
        </p>
      </div>
      {/* Campo da tela antiga. Só aparece para quem já tinha escrito nele. */}
      {plano?.observacao ? (
        <div className="grid gap-2">
          <label htmlFor="plano-observacao" className="font-semibold">
            Outra anotação
          </label>
          <Textarea
            id="plano-observacao"
            rows={4}
            maxLength={4000}
            className="text-[15px]"
            value={observacao}
            onChange={(evento) => setObservacao(evento.target.value)}
          />
        </div>
      ) : null}
    </PainelFormulario>
  );
}
