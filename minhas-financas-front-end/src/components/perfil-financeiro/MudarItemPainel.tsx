"use client";

import { useEffect, useState } from "react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { campos, conferirValor } from "@/components/perfil-financeiro/campos";
import { BarraDoItem, SeloDoItem } from "@/components/perfil-financeiro/SituacaoDoItem";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api";
import { ItemPerfil, SalvarPerfilFinanceiroPayload } from "@/types/perfil-financeiro";

const ESPERA_MS = 300;

interface MudarItemPainelProps {
  item: ItemPerfil | null;
  aoFechar: () => void;
  aoSimular: (item: ItemPerfil, mudanca: Partial<SalvarPerfilFinanceiroPayload>) => Promise<ItemPerfil | null>;
  aoSalvar: (item: ItemPerfil, mudanca: Partial<SalvarPerfilFinanceiroPayload>) => Promise<void>;
}

export function MudarItemPainel({ item, aoFechar, aoSimular, aoSalvar }: MudarItemPainelProps) {
  // Mantém o conteúdo enquanto o painel desliza para fora.
  const [exibido, setExibido] = useState<ItemPerfil | null>(null);
  const [texto, setTexto] = useState("");
  const [previa, setPrevia] = useState<ItemPerfil | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [semPrevia, setSemPrevia] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (item) {
      setExibido(item);
      setTexto(item.alvo > 0 ? String(item.alvo) : "");
      setPrevia(item);
      setErro("");
      setSemPrevia(false);
    }
  }, [item]);

  const campo = exibido ? campos[exibido.codigo] : null;
  const problema = campo ? conferirValor(texto, campo) : "";

  useEffect(() => {
    if (!item || !campo || problema) {
      setCalculando(false);
      return;
    }

    if (Number(texto) === item.alvo) {
      setPrevia(item);
      setCalculando(false);
      setSemPrevia(false);
      return;
    }

    // Só a resposta do último valor digitado vale.
    let atual = true;
    setCalculando(true);
    const espera = setTimeout(async () => {
      try {
        const nova = await aoSimular(item, campo.aplicar(Number(texto)));
        if (atual) {
          setPrevia(nova);
          setSemPrevia(!nova);
        }
      } catch {
        if (atual) {
          setSemPrevia(true);
        }
      } finally {
        if (atual) {
          setCalculando(false);
        }
      }
    }, ESPERA_MS);

    return () => {
      atual = false;
      clearTimeout(espera);
    };
    // `aoSimular` muda a cada renderização e não deve repetir o cálculo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, item, problema]);

  async function enviar() {
    if (!item || !campo) {
      return;
    }

    if (problema) {
      document.getElementById("valor-do-perfil")?.focus();
      return;
    }

    if (Number(texto) === item.alvo) {
      aoFechar();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(item, campo.aplicar(Number(texto)));
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <PainelFormulario
      aberto={item !== null}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo={campo?.nome ?? ""}
      descricao={campo?.pergunta ?? ""}
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      {campo ? (
        <>
          <div className="grid gap-1.5">
            <label htmlFor="valor-do-perfil" className="font-semibold">
              {campo.pergunta}
            </label>
            <p className="text-muted-foreground">{campo.explicacao}</p>
          </div>

          <div>
            <div className="flex items-center gap-3">
              <Input
                id="valor-do-perfil"
                type="number"
                min="0"
                step={campo.inteiro ? "1" : "0.01"}
                inputMode="decimal"
                className={cn("tabular-nums", campo.regua ? "w-[120px]" : "w-[200px]")}
                aria-invalid={Boolean(problema)}
                aria-describedby="ajuda-do-perfil"
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
              />
              <span className="text-muted-foreground">{campo.unidade}</span>
            </div>
            {campo.regua ? (
              <input
                type="range"
                aria-label={campo.pergunta}
                min={0}
                max={campo.regua}
                step={1}
                className="mt-1 h-11 w-full cursor-pointer accent-primary"
                value={Math.min(Number(texto) || 0, campo.regua)}
                onChange={(evento) => setTexto(evento.target.value)}
              />
            ) : null}
            <p id="ajuda-do-perfil" role={problema ? "alert" : undefined} className={cn("mt-1 text-sm", problema ? "font-semibold text-saida" : "text-muted-foreground")}>
              {problema || `Deixe vazio para ficar sem ${campo.tipo}.`}
            </p>
          </div>

          {problema || !previa ? null : semPrevia ? (
            <p className="rounded-md bg-secondary p-4 text-sm">
              Não deu para calcular como fica agora. Você ainda pode salvar.
            </p>
          ) : (
            <div aria-live="polite" aria-busy={calculando} className={cn("grid gap-4 transition-opacity", calculando && "opacity-50")}>
              <div className="grid gap-1 rounded-md bg-secondary p-4">
                <p className="text-muted-foreground">Fica assim</p>
                <p className="break-words font-titulo text-2xl font-bold leading-[30px] tabular-nums">{previa.resumo}</p>
                <p className="tabular-nums">{previa.detalhe}</p>
              </div>
              <div className="grid justify-items-start gap-2.5">
                <div className="w-full">
                  <BarraDoItem item={previa} />
                </div>
                <p className="break-words tabular-nums">
                  {previa.hoje ? <b className="font-semibold">Hoje: {previa.hoje}. </b> : null}
                  {previa.frase}
                </p>
                <SeloDoItem item={previa} />
              </div>
            </div>
          )}
        </>
      ) : null}
    </PainelFormulario>
  );
}
