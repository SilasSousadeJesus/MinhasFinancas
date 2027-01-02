"use client";

import { ComponentProps, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { lerCampoDeMes, paraCampoDeMes } from "@/components/fluxo-caixa-simples/meses";
import { duracao, mesDeHoje } from "@/components/projecao/situacao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatarReais } from "@/lib/formatos";
import { ApiError } from "@/types/api";
import { EditarProjecaoPayload, ProjecaoDetalhe } from "@/types/projecao";

const DURACOES = [12, 24, 60, 120, 240];
const VALOR_MAXIMO = 999_999_999;
const estiloOpcao =
  "flex cursor-pointer items-start gap-3 rounded-md border border-input p-3.5 text-[15px] font-normal leading-[22px] has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent";

interface Renda {
  chave: number;
  nome: string;
  valor: string;
}

interface Campos {
  nome: string;
  objetivo: string;
  guardado: string;
  rendas: Renda[];
  valorFixo: boolean;
  despesa: string;
  inicio: string;
  meses: number;
}

interface ProjecaoPainelProps {
  aberto: boolean;
  /** Sem projeção, o painel cria uma nova. */
  projecao: ProjecaoDetalhe | null;
  /** Abre com o valor fixo escolhido e a média das despesas recentes preenchida. */
  sugerirValorFixo?: boolean;
  aoFechar: () => void;
  aoSalvar: (dados: EditarProjecaoPayload) => Promise<void>;
}

export function ProjecaoPainel({ aberto, projecao, sugerirValorFixo = false, aoFechar, aoSalvar }: ProjecaoPainelProps) {
  const [campos, setCampos] = useState<Campos>(() => lerCampos(projecao, sugerirValorFixo));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (aberto) {
      setCampos(lerCampos(projecao, sugerirValorFixo));
      setErro("");
    }
  }, [aberto, projecao, sugerirValorFixo]);

  const mudar = (novos: Partial<Campos>) => setCampos((atuais) => ({ ...atuais, ...novos }));
  const mudarRenda = (chave: number, nova: Partial<Renda>) =>
    mudar({ rendas: campos.rendas.map((renda) => (renda.chave === chave ? { ...renda, ...nova } : renda)) });

  async function enviar() {
    const problema = validar(campos);
    if (problema) {
      setErro(problema.mensagem);
      document.getElementById(problema.campo)?.focus();
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await aoSalvar(montarDados(campos, projecao));
      aoFechar();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar a projeção. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  const media = projecao?.mediaDespesasRecentes;

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo={projecao ? "Editar projeção" : "Nova projeção"}
      descricao="O objetivo, o que entra e o que sai todo mês"
      erro={erro}
      salvando={salvando}
      aoEnviar={enviar}
    >
      <div className="grid gap-2">
        <Label htmlFor="projecao-nome" className="text-[15px] font-semibold">
          O que você quer alcançar?
        </Label>
        <Input
          id="projecao-nome"
          maxLength={120}
          placeholder="Ex.: Reserva de emergência"
          value={campos.nome}
          onChange={(evento) => mudar({ nome: evento.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid content-start gap-2">
          <Label htmlFor="projecao-objetivo" className="text-[15px] font-semibold">
            Quanto precisa (R$)
          </Label>
          <CampoValor id="projecao-objetivo" value={campos.objetivo} onChange={(evento) => mudar({ objetivo: evento.target.value })} />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor="projecao-guardado" className="text-[15px] font-semibold">
            Já guardou (R$)
          </Label>
          <CampoValor id="projecao-guardado" value={campos.guardado} onChange={(evento) => mudar({ guardado: evento.target.value })} />
        </div>
      </div>

      <fieldset className="grid min-w-0 gap-2 border-t pt-4">
        <legend className="float-left w-full font-semibold">O que entra todo mês</legend>
        {campos.rendas.map(({ chave, nome, valor }, posicao) => (
          <div key={chave} className="grid grid-cols-[minmax(0,1fr)_120px_44px] items-center gap-2">
            <Input
              aria-label={`Nome da renda ${posicao + 1}`}
              maxLength={120}
              placeholder="Ex.: Salário"
              value={nome}
              onChange={(evento) => mudarRenda(chave, { nome: evento.target.value })}
            />
            <CampoValor
              id={`projecao-renda-${posicao}`}
              aria-label={`Valor por mês da renda ${posicao + 1}, em reais`}
              placeholder="R$"
              value={valor}
              onChange={(evento) => mudarRenda(chave, { valor: evento.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11"
              aria-label={`Remover ${nome || `renda ${posicao + 1}`}`}
              disabled={campos.rendas.length === 1}
              onClick={() => mudar({ rendas: campos.rendas.filter((renda) => renda.chave !== chave) })}
            >
              <X className="h-5 w-5" aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          className="h-11 justify-self-start gap-2 px-2 font-semibold text-primary"
          onClick={() => mudar({ rendas: [...campos.rendas, novaRenda(campos.rendas)] })}
        >
          <Plus className="h-5 w-5" aria-hidden />
          Adicionar renda
        </Button>
      </fieldset>

      <div className="grid gap-2 border-t pt-4">
        <p id="projecao-despesas" className="font-semibold">
          Quanto sai todo mês
        </p>
        <RadioGroup
          aria-labelledby="projecao-despesas"
          value={campos.valorFixo ? "fixo" : "lancadas"}
          onValueChange={(valor) => mudar({ valorFixo: valor === "fixo" })}
        >
          <Label className={estiloOpcao}>
            <RadioGroupItem value="lancadas" className="mt-[3px] shrink-0" />
            <span>
              <b className="block font-semibold">Despesas já lançadas</b>
              <span className="text-muted-foreground">Meses sem despesas lançadas contam como zero.</span>
            </span>
          </Label>
          <Label className={estiloOpcao}>
            <RadioGroupItem value="fixo" className="mt-[3px] shrink-0" />
            <span>
              <b className="block font-semibold">Um valor fixo por mês</b>
              <span className="text-muted-foreground">Você pode mudar um mês específico depois.</span>
            </span>
          </Label>
        </RadioGroup>
        {campos.valorFixo ? (
          <div className="mt-1 grid gap-2">
            <Label htmlFor="projecao-despesa" className="text-[15px] font-semibold">
              Despesas por mês (R$)
            </Label>
            <CampoValor
              id="projecao-despesa"
              aria-describedby={media ? "projecao-media" : undefined}
              value={campos.despesa}
              onChange={(evento) => mudar({ despesa: evento.target.value })}
            />
            {media ? (
              <p id="projecao-media" className="text-sm text-muted-foreground">
                Nos últimos três meses, suas despesas lançadas ficaram em média em {formatarReais(media)} por mês.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 border-t pt-4">
        <div className="grid min-w-0 content-start gap-2">
          <Label htmlFor="projecao-inicio" className="text-[15px] font-semibold">
            Começa em
          </Label>
          <Input
            id="projecao-inicio"
            type="month"
            className="min-w-0"
            value={campos.inicio}
            onChange={(evento) => mudar({ inicio: evento.target.value })}
          />
        </div>
        <div className="grid min-w-0 content-start gap-2">
          <Label htmlFor="projecao-meses" className="text-[15px] font-semibold">
            Calcular por
          </Label>
          <Select value={String(campos.meses)} onValueChange={(valor) => mudar({ meses: Number(valor) })}>
            <SelectTrigger id="projecao-meses">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from(new Set([...DURACOES, campos.meses]))
                .sort((a, b) => a - b)
                .map((meses) => (
                  <SelectItem key={meses} value={String(meses)}>
                    {duracao(meses)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </PainelFormulario>
  );
}

export function CampoValor(props: ComponentProps<typeof Input>) {
  return <Input type="number" min="0" step="0.01" inputMode="decimal" className="tabular-nums" {...props} />;
}

/** Vazio vale zero; `null` indica um valor que não pode ser usado. */
export function lerValor(texto: string) {
  const valor = Number(texto || 0);
  return Number.isFinite(valor) && valor >= 0 && valor <= VALOR_MAXIMO ? Math.round(valor * 100) / 100 : null;
}

function novaRenda(atuais: Renda[]): Renda {
  return { chave: Math.max(-1, ...atuais.map(({ chave }) => chave)) + 1, nome: "", valor: "" };
}

function lerCampos(projecao: ProjecaoDetalhe | null, sugerirValorFixo: boolean): Campos {
  const rendas = (projecao?.rendas ?? []).map(({ nome, valorMensal }, chave) => ({ chave, nome, valor: String(valorMensal) }));
  const despesa = (projecao?.despesaMensalFixa || (sugerirValorFixo && projecao?.mediaDespesasRecentes)) || "";

  return {
    nome: projecao?.nome ?? "",
    objetivo: projecao?.valorObjetivo ? String(projecao.valorObjetivo) : "",
    guardado: projecao?.valorAcumuladoInicial ? String(projecao.valorAcumuladoInicial) : "",
    rendas: rendas.length > 0 ? rendas : [novaRenda([])],
    valorFixo: sugerirValorFixo || projecao?.atreladaADespesas === false,
    despesa: String(despesa),
    inicio: projecao?.dataInicial.slice(0, 7) ?? paraCampoDeMes(mesDeHoje()),
    meses: projecao?.mesesLimite ?? 60,
  };
}

function validar({ nome, objetivo, guardado, rendas, valorFixo, despesa, inicio }: Campos) {
  if (!nome.trim()) {
    return { campo: "projecao-nome", mensagem: "Escreva o que você quer alcançar." };
  }
  if (!lerValor(objetivo)) {
    return { campo: "projecao-objetivo", mensagem: "Informe quanto você precisa, com um valor maior que zero." };
  }
  if (lerValor(guardado) === null) {
    return { campo: "projecao-guardado", mensagem: "Confira o valor que você já guardou." };
  }
  const invalida = rendas.findIndex(({ valor }) => lerValor(valor) === null);
  if (invalida >= 0 || !rendas.some(({ valor }) => lerValor(valor))) {
    return { campo: `projecao-renda-${Math.max(invalida, 0)}`, mensagem: "Informe quanto entra por mês, com um valor maior que zero." };
  }
  if (valorFixo && (!despesa || lerValor(despesa) === null)) {
    return { campo: "projecao-despesa", mensagem: "Informe quanto sai por mês. Use 0 se não houver despesas." };
  }
  if (!lerCampoDeMes(inicio)) {
    return { campo: "projecao-inicio", mensagem: "Escolha o mês em que a projeção começa." };
  }
  return null;
}

function montarDados(campos: Campos, projecao: ProjecaoDetalhe | null): EditarProjecaoPayload {
  const informadas = projecao?.dividasManuaisMensais ?? [];

  return {
    nome: campos.nome.trim(),
    valorObjetivo: lerValor(campos.objetivo) ?? 0,
    valorAcumuladoInicial: lerValor(campos.guardado) ?? 0,
    rendas: campos.rendas
      .map(({ nome, valor }) => ({ nome: nome.trim() || "Renda", valorMensal: lerValor(valor) ?? 0 }))
      .filter(({ valorMensal }) => valorMensal > 0),
    dataInicial: `${campos.inicio}-01`,
    mesesLimite: campos.meses,
    atreladaADespesas: !campos.valorFixo,
    rendasExtrasMensais: projecao?.rendasExtrasMensais ?? [],
    despesaMensalFixa: campos.valorFixo ? lerValor(campos.despesa) : null,
    // No valor fixo, só os meses ajustados à mão são mantidos. A API preenche os outros.
    dividasManuaisMensais: campos.valorFixo ? informadas.filter(({ valor }) => valor !== projecao?.despesaMensalFixa) : informadas,
  };
}
