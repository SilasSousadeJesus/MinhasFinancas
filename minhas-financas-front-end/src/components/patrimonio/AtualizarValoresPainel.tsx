"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { haQuantoTempo, quandoAtualizou } from "@/components/patrimonio/textos";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/types/api";
import { ItemPatrimonio } from "@/types/patrimonio";

interface AtualizarValoresPainelProps {
  aberto: boolean;
  itens: ItemPatrimonio[];
  temContas: boolean;
  aoFechar: () => void;
  aoSalvar: (valores: { id: string; valor: number }[]) => Promise<void>;
}

export function AtualizarValoresPainel({ aberto, itens, temContas, aoFechar, aoSalvar }: AtualizarValoresPainelProps) {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setValores(Object.fromEntries(itens.map(({ id, valor }) => [id, String(valor)])));
      setErro("");
    }
    // Os itens só mudam depois de salvar. Recarregar aqui apagaria o que a pessoa digitou.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  const invalido = (id: string) => !valores[id] || !(Number(valores[id]) >= 0);

  async function enviar() {
    const errado = itens.find(({ id }) => invalido(id));
    if (errado) {
      setErro(`Confira o valor de ${errado.nome}. Ele não pode ficar vazio nem negativo.`);
      document.getElementById(`valor-${errado.id}`)?.focus();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(itens.map(({ id }) => ({ id, valor: Number(valores[id]) })));
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar os valores. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo="Atualizar valores"
      descricao="Valores de hoje de cada bem e dívida"
      erro={erro}
      salvando={salvando}
      rotuloSalvar="Salvar valores"
      aoEnviar={enviar}
    >
      <p className="text-muted-foreground">
        Mude só o que for diferente. Ao salvar, todos ficam marcados como conferidos hoje.
        {temContas ? " O dinheiro em conta já acompanha as suas contas." : ""}
      </p>
      <ul>
        {itens.map((item) => (
          <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_140px] items-center gap-3 border-b py-3 last:border-b-0">
            <div className="min-w-0">
              <label htmlFor={`valor-${item.id}`} className="block break-words font-semibold">
                {item.nome}
              </label>
              <p id={`quando-${item.id}`} className="text-sm text-muted-foreground">
                {item.mesesSemAtualizar ? (
                  <span className="font-semibold text-atencao">{haQuantoTempo(item.mesesSemAtualizar)}</span>
                ) : item.atualizadoEm ? (
                  quandoAtualizou(item.atualizadoEm)
                ) : null}
              </p>
            </div>
            <Input
              id={`valor-${item.id}`}
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              className="text-right tabular-nums"
              aria-describedby={`quando-${item.id}`}
              aria-invalid={Boolean(erro) && invalido(item.id)}
              value={valores[item.id] ?? ""}
              onChange={(evento) => setValores((atuais) => ({ ...atuais, [item.id]: evento.target.value }))}
            />
          </li>
        ))}
      </ul>
    </PainelFormulario>
  );
}
