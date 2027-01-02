"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, EllipsisVertical, Layers, Pencil, Trash2, Undo2 } from "lucide-react";

import { EtiquetaSituacao, Situacao } from "@/components/lancamentos/EtiquetaSituacao";
import { ConsultaLancamentos } from "@/components/lancamentos/filtros";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatarComSinal, formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { LancamentoResumo } from "@/types/lancamentos";

const DESPESA = 0;
const RECEITA = 1;
const INVESTIMENTO = 2;
const PENDENTE = 0;
const PAGO = 1;
const RECEBIDO = 2;
const CANCELADO = 3;
const tiposDeEntrada = [RECEITA, 3, 6];
const TRANSFERENCIA = 4;

export interface AcoesLancamento {
  aoEfetivar: (lancamento: LancamentoResumo) => void;
  aoDesfazer: (lancamento: LancamentoResumo) => void;
  aoEditar: (lancamento: LancamentoResumo) => void;
  aoVerParcelas: (lancamento: LancamentoResumo) => void;
  aoExcluir: (lancamento: LancamentoResumo) => void;
}

interface ListaLancamentosProps extends AcoesLancamento {
  lancamentos: LancamentoResumo[];
  nomesDeOrigem: Map<string, string>;
  consulta: ConsultaLancamentos;
  aoOrdenar: (ordem: Pick<ConsultaLancamentos, "ordenarPor" | "direcao">) => void;
  emAndamento: string | null;
}

export function ListaLancamentos({
  lancamentos,
  nomesDeOrigem,
  consulta,
  aoOrdenar,
  emAndamento,
  ...acoes
}: ListaLancamentosProps) {
  const itens = lancamentos.map((lancamento) => descrever(lancamento, nomesDeOrigem));
  const ordenar = (ordenarPor: ConsultaLancamentos["ordenarPor"]) =>
    aoOrdenar({
      ordenarPor,
      direcao: consulta.ordenarPor === ordenarPor && consulta.direcao === "asc" ? "desc" : "asc",
    });

  return (
    <>
      <table className="hidden w-full text-sm xl:table">
        <thead>
          <tr className="bg-superficie-suave text-left [&>th]:px-4 [&>th]:py-2 [&>th]:font-semibold">
            <CabecalhoOrdenavel campo="data" nome="Vencimento" consulta={consulta} aoOrdenar={ordenar} className="!pl-5" />
            <th scope="col">Lançamento</th>
            <th scope="col">Conta ou cartão</th>
            <th scope="col">Situação</th>
            <CabecalhoOrdenavel campo="valor" nome="Valor" consulta={consulta} aoOrdenar={ordenar} className="text-right" />
            <th scope="col">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <tr key={item.lancamento.id} className="border-t [&>*]:px-4 [&>*]:py-2">
              <td className="whitespace-nowrap !pl-5 tabular-nums">{item.vencimento}</td>
              <th scope="row" className="text-left font-normal">
                <span className="block break-words text-[15px] font-semibold">{item.lancamento.descricao}</span>
                <span className="text-[13px] leading-[18px] text-muted-foreground">{item.detalhe}</span>
              </th>
              <td className="break-words">{item.origem}</td>
              <td>
                <EtiquetaSituacao situacao={item.situacao}>{item.textoSituacao}</EtiquetaSituacao>
              </td>
              <td className="whitespace-nowrap text-right text-[15px] font-semibold tabular-nums">{item.valor}</td>
              <td className="!pr-3">
                <div className="flex justify-end gap-1">
                  <BotaoEfetivar item={item} emAndamento={emAndamento} aoEfetivar={acoes.aoEfetivar} className="h-10" />
                  <MenuDoLancamento item={item} {...acoes} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="xl:hidden">
        {itens.map((item) => (
          <li
            key={item.lancamento.id}
            className="grid grid-cols-[minmax(0,1fr)_auto_44px] items-start gap-x-2 border-t py-3 pl-4 pr-1"
          >
            <div className="grid justify-items-start gap-0.5">
              <p className="break-words font-semibold">{item.lancamento.descricao}</p>
              <p className="text-[13px] leading-[18px] text-muted-foreground">
                {item.vencimento}, {item.detalhe}
              </p>
              {item.podeEfetivar ? (
                <EtiquetaSituacao situacao={item.situacao}>{item.textoSituacao}</EtiquetaSituacao>
              ) : null}
            </div>
            <div className="grid justify-items-end gap-1">
              <p className="font-semibold tabular-nums">{item.valor}</p>
              {item.podeEfetivar ? (
                <BotaoEfetivar item={item} emAndamento={emAndamento} aoEfetivar={acoes.aoEfetivar} className="h-11" />
              ) : (
                <EtiquetaSituacao situacao={item.situacao}>{item.textoCurto}</EtiquetaSituacao>
              )}
            </div>
            <MenuDoLancamento item={item} {...acoes} />
          </li>
        ))}
      </ul>
    </>
  );
}

type ItemDaLista = ReturnType<typeof descrever>;

function descrever(lancamento: LancamentoResumo, nomesDeOrigem: Map<string, string>) {
  const { tipo, statusLancamento: status } = lancamento;
  const podeEfetivar = status === PENDENTE && (tipo === DESPESA || tipo === RECEITA);
  const parcela =
    lancamento.numeroParcela && lancamento.totalParcelas
      ? `, parcela ${lancamento.numeroParcela} de ${lancamento.totalParcelas}`
      : "";
  const { situacao, textoCurto } = descreverSituacao(lancamento);
  const origemId = lancamento.contaId ?? lancamento.cartaoId;

  return {
    lancamento,
    podeEfetivar,
    podeDesfazer: (status === PAGO || status === RECEBIDO) && (tipo === DESPESA || tipo === RECEITA),
    vencimento: formatarData(lancamento.dataVencimento),
    detalhe: `${lancamento.categoria?.nomeCategoria ?? "Sem categoria"}${parcela}`,
    origem: origemId ? nomesDeOrigem.get(origemId) ?? "Conta não encontrada" : "Sem conta",
    situacao,
    textoCurto,
    textoSituacao:
      situacao === "concluido" && lancamento.dataEfetivacao
        ? `${textoCurto} em ${formatarData(lancamento.dataEfetivacao).slice(0, 5)}`
        : textoCurto,
    valor:
      tipo === TRANSFERENCIA
        ? formatarReais(lancamento.valor)
        : formatarComSinal(tiposDeEntrada.includes(tipo) ? lancamento.valor : -lancamento.valor),
    acao: tipo === RECEITA ? "Receber" : "Pagar",
  };
}

function descreverSituacao({ tipo, statusLancamento, dataVencimento }: LancamentoResumo): {
  situacao: Situacao;
  textoCurto: string;
} {
  if (statusLancamento === CANCELADO) {
    return { situacao: "cancelado", textoCurto: "Cancelado" };
  }

  if (statusLancamento === PAGO || statusLancamento === RECEBIDO) {
    return { situacao: "concluido", textoCurto: statusLancamento === PAGO ? "Pago" : "Recebido" };
  }

  // O aporte entra no saldo investido ao ser registrado, embora o status continue pendente.
  if (tipo === INVESTIMENTO) {
    return { situacao: "concluido", textoCurto: "Aplicado" };
  }

  return tipo === DESPESA && new Date(dataVencimento).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0)
    ? { situacao: "atrasado", textoCurto: "Atrasado" }
    : { situacao: "pendente", textoCurto: "Pendente" };
}

function formatarData(data: string) {
  return new Date(data).toLocaleDateString("pt-BR");
}

interface CabecalhoOrdenavelProps {
  campo: ConsultaLancamentos["ordenarPor"];
  nome: string;
  consulta: ConsultaLancamentos;
  aoOrdenar: (campo: ConsultaLancamentos["ordenarPor"]) => void;
  className?: string;
}

function CabecalhoOrdenavel({ campo, nome, consulta, aoOrdenar, className }: CabecalhoOrdenavelProps) {
  const ativo = consulta.ordenarPor === campo;
  const crescente = consulta.direcao === "asc";
  const Icone = !ativo ? ArrowUpDown : crescente ? ArrowUp : ArrowDown;

  return (
    <th scope="col" aria-sort={!ativo ? "none" : crescente ? "ascending" : "descending"} className={className}>
      <button
        type="button"
        className="inline-flex min-h-9 items-center gap-1 rounded-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => aoOrdenar(campo)}
      >
        {nome}
        <Icone className="h-4 w-4" aria-hidden />
      </button>
    </th>
  );
}

interface BotaoEfetivarProps extends Pick<AcoesLancamento, "aoEfetivar"> {
  item: ItemDaLista;
  emAndamento: string | null;
  className: string;
}

function BotaoEfetivar({ item, emAndamento, aoEfetivar, className }: BotaoEfetivarProps) {
  if (!item.podeEfetivar) {
    return null;
  }

  return (
    <Button
      variant="outline"
      className={cn("bg-card px-3.5 font-semibold", className)}
      aria-label={`${item.acao} ${item.lancamento.descricao}`}
      disabled={Boolean(emAndamento)}
      onClick={() => aoEfetivar(item.lancamento)}
    >
      {emAndamento === item.lancamento.id ? "Salvando..." : item.acao}
    </Button>
  );
}

function MenuDoLancamento({
  item: { lancamento, podeDesfazer },
  aoDesfazer,
  aoEditar,
  aoVerParcelas,
  aoExcluir,
}: { item: ItemDaLista } & AcoesLancamento) {
  const estiloItem = "min-h-11 gap-3 px-3 text-[15px] [&>svg]:h-[18px] [&>svg]:w-[18px]";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={`Mais ações de ${lancamento.descricao}`}>
          <EllipsisVertical className="h-5 w-5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem className={estiloItem} onSelect={() => aoEditar(lancamento)}>
          <Pencil aria-hidden />
          Editar
        </DropdownMenuItem>
        {lancamento.grupoParcelamentoId ? (
          <DropdownMenuItem className={estiloItem} onSelect={() => aoVerParcelas(lancamento)}>
            <Layers aria-hidden />
            Gerenciar parcelas
          </DropdownMenuItem>
        ) : null}
        {podeDesfazer ? (
          <DropdownMenuItem className={estiloItem} onSelect={() => aoDesfazer(lancamento)}>
            <Undo2 aria-hidden />
            {lancamento.tipo === RECEITA ? "Desfazer recebimento" : "Desfazer pagamento"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          className={cn(estiloItem, "text-destructive focus:text-destructive")}
          onSelect={() => aoExcluir(lancamento)}
        >
          <Trash2 aria-hidden />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
