import { contarMeses, lerCampoDeMes, MesDoAno, nomeCompleto, nomeDoMes } from "@/components/fluxo-caixa-simples/meses";
import { EditarProjecaoPayload, ProjecaoDetalhe, ProjecaoResumo } from "@/types/projecao";

export type Situacao = "incompleta" | "alcancado" | "chega" | "nao-chega";

type Projecao = Pick<
  ProjecaoResumo,
  "valorObjetivo" | "valorAcumuladoInicial" | "resultadoAtual" | "dataInicial" | "mesesLimite" | "atreladaADespesas"
>;

export function situacaoDe({ valorObjetivo, valorAcumuladoInicial, resultadoAtual }: Projecao): Situacao {
  if (valorObjetivo > 0 && valorAcumuladoInicial >= valorObjetivo) {
    return "alcancado";
  }
  if (!resultadoAtual) {
    return "incompleta";
  }
  return resultadoAtual.mesObjetivo ? "chega" : "nao-chega";
}

export function lerMes(texto: string): MesDoAno {
  return lerCampoDeMes(texto.slice(0, 7)) ?? mesDeHoje();
}

export function mesDeHoje(): MesDoAno {
  const hoje = new Date();
  return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
}

export function mesPorExtenso(texto: string) {
  return nomeCompleto(lerMes(texto));
}

/** Para o meio de uma frase: "setembro de 2027". */
export function mesNaFrase(texto: string) {
  const mes = lerMes(texto);
  return `${nomeDoMes(mes)} de ${mes.ano}`;
}

/** Para espaços estreitos: "set. 2027". */
export function mesCurto(texto: string) {
  const mes = lerMes(texto);
  return `${nomeDoMes(mes).slice(0, 3)}. ${mes.ano}`;
}

/** "5 anos" quando a conta é exata; senão, em meses. */
export function duracao(meses: number) {
  const anos = meses / 12;
  return Number.isInteger(anos) && anos > 0 ? `${anos} ${anos === 1 ? "ano" : "anos"}` : `${meses} ${meses === 1 ? "mês" : "meses"}`;
}

/** O prazo só é contado a partir de hoje quando a projeção começa neste mês. */
export function prazo({ resultadoAtual, dataInicial }: Projecao) {
  const meses = resultadoAtual?.quantidadeMesesParaObjetivo ?? 0;
  const contagem = `${meses} ${meses === 1 ? "mês" : "meses"}`;
  if (contarMeses(mesDeHoje(), lerMes(dataInicial)) === 1) {
    return meses === 1 ? "Ainda neste mês" : `Em ${contagem}`;
  }
  return `${contagem} a partir de ${mesNaFrase(dataInicial)}`;
}

/** O mês previsto ficou para trás, então a projeção precisa de valores novos. */
export function prazoJaPassou({ resultadoAtual }: Projecao) {
  return Boolean(resultadoAtual?.mesObjetivo) && contarMeses(mesDeHoje(), lerMes(resultadoAtual!.mesObjetivo!)) < 1;
}

/** Os dados salvos, do jeito que a API recebe de volta. */
export function paraGravar(projecao: ProjecaoDetalhe): EditarProjecaoPayload {
  const { nome, dataInicial, valorAcumuladoInicial, valorObjetivo, mesesLimite, atreladaADespesas } = projecao;
  const { rendas, rendasExtrasMensais, dividasManuaisMensais } = projecao;
  return {
    nome,
    dataInicial,
    valorAcumuladoInicial,
    valorObjetivo,
    mesesLimite,
    atreladaADespesas,
    rendas,
    rendasExtrasMensais,
    dividasManuaisMensais,
  };
}
