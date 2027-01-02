"use client";

import { useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { lerMes, lerValor, mesValido, montarPrazo, nomeDaPrioridade, valorValido } from "@/components/plano-estrategico-financeiro/objetivos";
import { PreviaPorMes } from "@/components/plano-estrategico-financeiro/PreviaPorMes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/types/api";
import {
  ObjetivoPlanoEstrategico,
  PreviaObjetivoPlano,
  PrioridadeObjetivoPlanoEstrategico as Prioridade,
  SimularObjetivoPayload,
  StatusObjetivoPlanoEstrategico as Status,
} from "@/types/plano-estrategico-financeiro";

interface ObjetivoPainelProps {
  aberto: boolean;
  /** Sem objetivo, o painel cria um novo. */
  objetivo: ObjetivoPlanoEstrategico | null;
  sugestao: string;
  aoFechar: () => void;
  aoSimular: (valores: SimularObjetivoPayload) => Promise<PreviaObjetivoPlano | null>;
  aoSalvar: (objetivo: ObjetivoPlanoEstrategico) => Promise<void>;
  aoExcluir: () => Promise<void>;
}

const vazio = { titulo: "", alvo: "", atual: "", mes: "", prioridade: Prioridade.Alta, anotacao: "", observacao: "" };

type Campo = "titulo" | "alvo" | "atual" | "mes";

export function ObjetivoPainel({ aberto, objetivo, sugestao, aoFechar, aoSimular, aoSalvar, aoExcluir }: ObjetivoPainelProps) {
  const [campos, setCampos] = useState(vazio);
  const [conferir, setConferir] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setCampos(
        objetivo
          ? {
              titulo: objetivo.titulo,
              alvo: objetivo.valorAlvo ? String(objetivo.valorAlvo) : "",
              atual: objetivo.valorAtual ? String(objetivo.valorAtual) : "",
              mes: lerMes(objetivo.dataAlvo),
              prioridade: objetivo.prioridade,
              anotacao: objetivo.descricao ?? "",
              observacao: objetivo.observacao ?? "",
            }
          : { ...vazio, titulo: sugestao }
      );
      setConferir(false);
      setErro("");
    }
  }, [aberto, objetivo, sugestao]);

  const mudar = (mudanca: Partial<typeof vazio>) => setCampos((atuais) => ({ ...atuais, ...mudanca }));
  const valoresValidos = valorValido(campos.alvo) && valorValido(campos.atual) && mesValido(campos.mes);
  const problemas: Record<Campo, string> = {
    titulo: campos.titulo.trim() ? "" : "Escreva o que você quer alcançar.",
    alvo: valorValido(campos.alvo) ? "" : "Informe um valor positivo, de até R$ 999.999.999,99.",
    atual: valorValido(campos.atual) ? "" : "Informe um valor positivo, de até R$ 999.999.999,99.",
    mes: mesValido(campos.mes) ? "" : "Informe o mês e o ano, como 2030-12.",
  };
  const problema = (campo: Campo) => (conferir ? problemas[campo] : "");

  async function executar(acao: () => Promise<void>) {
    try {
      setErro("");
      setSalvando(true);
      await acao();
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o objetivo. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  function enviar(status = objetivo?.status ?? Status.Planejado) {
    const errado = (Object.keys(problemas) as Campo[]).find((campo) => problemas[campo]);
    if (errado) {
      setConferir(true);
      document.getElementById(`objetivo-${errado}`)?.focus();
      return;
    }

    void executar(() =>
      aoSalvar({
        id: objetivo?.id ?? null,
        titulo: campos.titulo.trim(),
        descricao: campos.anotacao.trim() || null,
        observacao: campos.observacao.trim() || null,
        prioridade: campos.prioridade,
        status,
        ordem: objetivo?.ordem ?? 0,
        valorAlvo: lerValor(campos.alvo),
        valorAtual: lerValor(campos.atual),
        dataAlvo: montarPrazo(campos.mes, objetivo?.dataAlvo),
      })
    );
  }

  const entrada = (campo: Campo) => ({
    id: `objetivo-${campo}`,
    value: campos[campo],
    "aria-invalid": Boolean(problema(campo)),
    "aria-describedby": problema(campo) ? `objetivo-${campo}-erro` : undefined,
    onChange: (evento: { target: { value: string } }) => mudar({ [campo]: evento.target.value }),
  });
  const aviso = (campo: Campo) =>
    problema(campo) ? (
      <p id={`objetivo-${campo}-erro`} role="alert" className="text-sm font-semibold text-saida">
        {problema(campo)}
      </p>
    ) : null;

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo={objetivo ? "Editar objetivo" : "Novo objetivo"}
      descricao="O que você quer alcançar, com valor, prazo e prioridade"
      erro={erro}
      salvando={salvando}
      rotuloSalvar={objetivo ? "Salvar" : "Criar objetivo"}
      aoEnviar={() => enviar()}
    >
      <div className="grid gap-2">
        <label htmlFor="objetivo-titulo" className="font-semibold">
          O que você quer alcançar?
        </label>
        <Input {...entrada("titulo")} maxLength={200} required />
        {aviso("titulo")}
      </div>

      <div className="grid grid-cols-2 items-start gap-4">
        <div className="grid min-w-0 gap-2">
          <label htmlFor="objetivo-alvo" className="font-semibold">
            Valor (opcional)
          </label>
          <Input {...entrada("alvo")} type="number" step="0.01" min="0" inputMode="decimal" placeholder="0,00" className="tabular-nums" />
          {aviso("alvo")}
        </div>
        <div className="grid min-w-0 gap-2">
          <label htmlFor="objetivo-atual" className="font-semibold">
            Até agora
          </label>
          <Input {...entrada("atual")} type="number" step="0.01" min="0" inputMode="decimal" placeholder="0,00" className="tabular-nums" />
          {aviso("atual")}
        </div>
      </div>

      <div className="grid gap-2">
        <label htmlFor="objetivo-mes" className="font-semibold">
          Até quando? (opcional)
        </label>
        <Input {...entrada("mes")} type="month" placeholder="AAAA-MM" />
        {aviso("mes")}
      </div>

      <PreviaPorMes
        valores={valoresValidos ? { valorAlvo: lerValor(campos.alvo), valorAtual: lerValor(campos.atual), dataAlvo: montarPrazo(campos.mes, objetivo?.dataAlvo) } : null}
        aoSimular={aoSimular}
      />

      <div className="grid gap-2">
        <label htmlFor="objetivo-prioridade" className="font-semibold">
          Prioridade
        </label>
        <Select value={String(campos.prioridade)} onValueChange={(valor) => mudar({ prioridade: Number(valor) })}>
          <SelectTrigger id="objetivo-prioridade">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[Prioridade.Critica, Prioridade.Alta, Prioridade.Media, Prioridade.Baixa].map((prioridade) => (
              <SelectItem key={prioridade} value={String(prioridade)} className="min-h-11">
                {nomeDaPrioridade[prioridade]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <label htmlFor="objetivo-anotacao" className="font-semibold">
          Anotação (opcional)
        </label>
        <Textarea
          id="objetivo-anotacao"
          rows={3}
          maxLength={4000}
          className="text-[15px]"
          value={campos.anotacao}
          onChange={(evento) => mudar({ anotacao: evento.target.value })}
        />
      </div>

      {/* Campo da tela antiga. Só aparece para quem já tinha escrito nele. */}
      {objetivo?.observacao ? (
        <div className="grid gap-2">
          <label htmlFor="objetivo-observacao" className="font-semibold">
            Outra anotação
          </label>
          <Textarea
            id="objetivo-observacao"
            rows={3}
            maxLength={4000}
            className="text-[15px]"
            value={campos.observacao}
            onChange={(evento) => mudar({ observacao: evento.target.value })}
          />
        </div>
      ) : null}

      {objetivo ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-11 gap-2 bg-card font-semibold" disabled={salvando} onClick={() => enviar(Status.Concluido)}>
            <Check className="h-[18px] w-[18px]" aria-hidden />
            Concluir objetivo
          </Button>
          <Button type="button" variant="ghost" className="h-11 gap-2 font-semibold text-primary" disabled={salvando} onClick={() => executar(aoExcluir)}>
            <Trash2 className="h-[18px] w-[18px]" aria-hidden />
            Excluir
          </Button>
        </div>
      ) : null}
    </PainelFormulario>
  );
}
