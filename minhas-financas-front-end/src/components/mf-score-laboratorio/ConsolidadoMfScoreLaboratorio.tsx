"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buscarConsolidadoMfScoreLaboratorio, exportarConsolidadoMfScoreLaboratorio } from "@/services/api/mf-score-laboratorio";
import type { LinhaConsolidadoMfScoreLaboratorio } from "@/types/mf-score-laboratorio";

type Operacao = "consulta" | "excel" | "markdown";

export function ConsolidadoMfScoreLaboratorio({ token, bloqueado }: { token: string; bloqueado: boolean }) {
  const [linhas, setLinhas] = useState<LinhaConsolidadoMfScoreLaboratorio[] | null>(null);
  const [operacao, setOperacao] = useState<Operacao | null>(null);
  const [erro, setErro] = useState("");
  const requisicao = useRef<AbortController | null>(null);

  useEffect(() => () => requisicao.current?.abort(), []);

  async function executar(acao: Operacao) {
    if (requisicao.current) return;
    const controle = new AbortController();
    requisicao.current = controle;
    setOperacao(acao);
    setErro("");

    try {
      if (acao === "consulta") {
        const resultado = await buscarConsolidadoMfScoreLaboratorio(token, controle.signal);
        setLinhas(resultado.dados ?? []);
      } else {
        const arquivo = await exportarConsolidadoMfScoreLaboratorio(acao, token, controle.signal);
        if (controle.signal.aborted) return;
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement("a");
        link.href = url;
        link.download = acao === "excel" ? "mf-score-laboratorio.xlsx" : "mf-score-laboratorio.md";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      if (!controle.signal.aborted) {
        setErro(error instanceof Error ? error.message : "Não foi possível concluir a operação.");
      }
    } finally {
      requisicao.current = null;
      if (!controle.signal.aborted) setOperacao(null);
    }
  }

  const pilares = Array.from(new Map((linhas ?? []).flatMap(({ detalhe }) =>
    (detalhe?.pilares ?? []).map((pilar) => [pilar.codigo, pilar.nome] as const))).entries());
  const falhas = linhas?.filter((linha) => linha.erro).length ?? 0;

  return (
    <Card className="min-w-0">
      <CardHeader className="gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <CardTitle>Consolidado do Laboratório</CardTitle>
          <CardDescription>
            Compare todos os usuários reais e sintéticos. Os arquivos incluem os resultados atuais e o detalhamento da auditoria.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void executar("consulta")} disabled={bloqueado || !!operacao}>
            {operacao === "consulta" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {operacao === "consulta" ? "Analisando usuários..." : linhas ? "Atualizar consolidado" : "Analisar todos"}
          </Button>
          <Button variant="outline" onClick={() => void executar("excel")} disabled={bloqueado || !!operacao}>
            {operacao === "excel" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {operacao === "excel" ? "Gerando planilha..." : "Exportar Excel"}
          </Button>
          <Button variant="outline" onClick={() => void executar("markdown")} disabled={bloqueado || !!operacao}>
            {operacao === "markdown" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            {operacao === "markdown" ? "Gerando Markdown..." : "Baixar para IA (.md)"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        {falhas > 0 && <p role="status" className="text-sm text-muted-foreground">{falhas} usuário(s) com falha de análise.</p>}
        {!linhas?.length ? (
          <p className="text-sm text-muted-foreground">
            {linhas ? "Nenhum usuário disponível no Laboratório." : "Clique em Analisar todos para comparar os resultados nesta tabela."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {["Usuário", "Cenário", "Origem", "Modelo", "Score base", "Score final", "Classificação", "Risco", "Penalidade",
                  "Nota humana", "Faixa", "Diferença do cálculo atual", "Situação do cálculo atual", ...pilares.map(([, nome]) => nome)].map((titulo) => (
                  <TableHead key={titulo} className="whitespace-nowrap">{titulo}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map(({ usuario, detalhe, erro: erroLinha }) => {
                const calibracao = detalhe?.analiseCalibracao;
                const benchmark = calibracao?.benchmark;
                const dadosInsuficientes = detalhe?.dadosEntrada.possuiDadosEssenciaisInsuficientes;
                const valores = [
                  detalhe?.versaoModelo, detalhe?.mfScoreBase, detalhe?.mfScoreFinal,
                  dadosInsuficientes ? "Dados insuficientes" : detalhe?.classificacao,
                  dadosInsuficientes ? null : detalhe?.risco, detalhe?.penalidadeTotal, benchmark?.notaHumanaReferencia, benchmark?.faixaAceitavelTexto,
                  calibracao?.diferencaAtual, benchmark ? calibracao?.situacaoFaixa : "Sem referência",
                  ...pilares.map(([codigo]) => detalhe?.pilares.find((pilar) => pilar.codigo === codigo)?.nota),
                ];
                return (
                  <TableRow key={usuario.usuarioId}>
                    <TableCell className="min-w-40 font-medium">
                      {usuario.nome}
                      {detalhe?.observacoesLimitacoes.filter((texto) => texto.includes("sem data de efetivação")).map((texto) => (
                        <p key={texto} className="mt-1 text-xs text-muted-foreground">{texto}</p>
                      ))}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{usuario.codigoCenario || "—"}</TableCell>
                    <TableCell>{usuario.ehUsuarioSintetico ? "Sintético" : "Real"}</TableCell>
                    {erroLinha ? (
                      <TableCell colSpan={valores.length} className="text-destructive">{erroLinha}</TableCell>
                    ) : valores.map((valor, indice) => (
                      <TableCell key={indice} className="whitespace-nowrap">{valor ?? "—"}</TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
