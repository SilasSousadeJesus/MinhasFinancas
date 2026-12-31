using MinhasFinancas.Application.DTOs.MfScoreLaboratorio;
using MinhasFinancas.CrossCutting.Reports;

namespace MinhasFinancas.Application.Services
{
    internal static class MfScoreLaboratorioExcelMapeador
    {
        public static MfScoreLaboratorioExcelDados Mapear(
            IReadOnlyList<LinhaConsolidadoMfScoreLaboratorioDTO> linhas, string? rotuloUsuario = null)
        {
            var detalhes = linhas.Select(x => x.Detalhe).OfType<MfScoreLaboratorioDetalheDTO>().ToArray();
            return new([
                new("Resumo",
                    ["Usuário", "Cenário", "Origem", "Base sintética", "Geração da base", "Descrição do cenário", "Objetivo",
                     "Data de referência", "Modelo", "Score base", "Score final", "Classificação", "Risco", "Penalidade total",
                     "Nota humana", "Faixa aceitável", "Diferença do cálculo atual", "Situação do cálculo atual", "Descrição", "Tendência",
                     "Leitura da tendência", "Histórico de notas", "Resumo dos pilares", "Regras críticas", "Limitações", "Erro"],
                    linhas.Select(x =>
                    {
                        var d = x.Detalhe;
                        var a = d?.AnaliseCalibracao;
                        return new object?[] { rotuloUsuario ?? x.Usuario.Nome, x.Usuario.CodigoCenario, x.Usuario.OrigemUsuario,
                            x.Usuario.VersaoBase, x.Usuario.DataGeracaoBase, x.Usuario.DescricaoCenario, x.Usuario.ObjetivoCenario,
                            d?.DadosEntrada.DataReferencia, d?.VersaoModelo, d?.MfScoreBase, d?.MfScoreFinal,
                            d?.DadosEntrada.PossuiDadosEssenciaisInsuficientes == true ? "Dados insuficientes" : d?.Classificacao,
                            d?.DadosEntrada.PossuiDadosEssenciaisInsuficientes == true ? null : d?.Risco,
                            d?.PenalidadeTotal, a?.Benchmark?.NotaHumanaReferencia,
                            a?.Benchmark?.FaixaAceitavelTexto, a?.DiferencaAtual, a?.SituacaoFaixa, d?.Descricao,
                            d?.Tendencia.Direcao, d?.Tendencia.Descricao,
                            d == null ? null : string.Join(" | ", d.Tendencia.HistoricoNotas),
                            Agrupar(d?.ResumoExecutivoDosPilares), Agrupar(d?.RegrasCriticasAplicadas),
                            Agrupar(d?.ObservacoesLimitacoes), x.Erro };
                    })),
                new("Pilares", ["Usuário", "Cenário", "Pilar", "Nota", "Peso", "Descrição", "Indicadores"],
                    detalhes.SelectMany(d => d.Pilares.Select(p => Linha(d, p.Nome, p.Nota, p.Peso, p.Descricao, Agrupar(p.Indicadores))))),
                new("Indicadores",
                    ["Usuário", "Cenário", "Indicador", "Valor atual", "Valor ideal", "Percentual", "Formato",
                     "Obrigações previstas", "Receita prevista", "Comprometimento (%)", "Status", "Descrição", "Observação"],
                    detalhes.SelectMany(d => d.Indicadores.Select(i => Linha(d, i.Nome, i.ValorAtualNaoCalculavel ? "Não calculável" : (object?)i.ValorAtualTexto ?? i.ValorAtual, i.ValorIdeal,
                        i.ValorAtualNaoCalculavel ? null : (decimal?)i.Percentual, i.Formato, i.ValorObrigacoesPrevistas, i.ValorReceitaPrevista,
                        i.ValorAtualNaoCalculavel ? null : i.PercentualComprometimento,
                        i.ValorAtualNaoCalculavel ? "Sem classificação" : i.Status, i.Descricao, i.Observacao)))),
                new("Penalizações", ["Usuário", "Cenário", "Penalização", "Pilar", "Pontos", "Motivo"],
                    detalhes.SelectMany(d => d.Penalizacoes.Select(p => Linha(d, p.Nome, p.PilarRelacionado, p.Penalidade, p.Motivo)))),
                new("Indicadores críticos", ["Usuário", "Cenário", "Indicador", "Pilar", "Penalidade", "Motivo"],
                    detalhes.SelectMany(d => d.IndicadoresCriticos.Select(i => Linha(d, i.Nome, i.PilarRelacionado, i.Penalidade, i.Motivo)))),
                new("Dados de entrada", ["Usuário", "Cenário", "Campo", "Valor"], detalhes.SelectMany(MapearDadosEntrada)),
                new("Calibração",
                    ["Usuário", "Cenário", "Status histórico do benchmark", "Diferença histórica do benchmark", "Justificativa humana", "Indicadores responsáveis",
                     "Decisão da auditoria", "Pontos negativos", "Pontos positivos", "Diagnóstico", "Recomendação", "Mensagem"],
                    detalhes.Select(d =>
                    {
                        var a = d.AnaliseCalibracao;
                        var b = a.Benchmark;
                        return Linha(d, b?.Status, b?.DiferencaRegistrada, b?.JustificativaHumana,
                            Agrupar(b?.IndicadoresResponsaveis), b?.DecisaoAuditoria, Agrupar(a.IndicadoresQuePuxaramParaBaixo),
                            Agrupar(a.PrincipaisPontosPositivos), a.DiagnosticoFinal, a.RecomendacaoProximaCalibracao, a.Mensagem);
                    })),
                new("Leitura por pilar", ["Usuário", "Cenário", "Pilar", "Nota", "Diagnóstico"],
                    detalhes.SelectMany(d => d.AnaliseCalibracao.AnalisesPilares.Select(p => Linha(d, p.NomePilar, p.NotaPilar, p.Diagnostico))))
            ]);
        }

        private static IEnumerable<object?[]> MapearDadosEntrada(MfScoreLaboratorioDetalheDTO d)
        {
            var e = d.DadosEntrada;
            yield return Linha(d, "Data de referência", e.DataReferencia);
            yield return Linha(d, "Lançamentos", e.QuantidadeLancamentos);
            yield return Linha(d, "Receitas", e.QuantidadeReceitas);
            yield return Linha(d, "Despesas", e.QuantidadeDespesas);
            yield return Linha(d, "Receita mensal", e.ReceitaMensalConsiderada);
            yield return Linha(d, "Despesa mensal", e.DespesaMensalConsiderada);
            yield return Linha(d, "Ativos", e.QuantidadeAtivos);
            yield return Linha(d, "Passivos", e.QuantidadePassivos);
            yield return Linha(d, "Valor dos ativos", e.ValorAtivosConsiderados);
            yield return Linha(d, "Valor dos passivos", e.ValorPassivosConsiderados);
            yield return Linha(d, "Metas", e.QuantidadeMetas);
            yield return Linha(d, "Perfil configurado", e.PossuiPerfilFinanceiroConfigurado);
            yield return Linha(d, "Plano vigente", e.PossuiPlanoEstrategicoVigente);
            yield return Linha(d, "Objetivos ativos", e.QuantidadeObjetivosPlanoAtivos);
            yield return Linha(d, "Objetivos de alta prioridade", e.QuantidadeObjetivosPlanoAltaPrioridade);
            yield return Linha(d, "Objetivos concluídos", e.QuantidadeObjetivosPlanoConcluidos);
            yield return Linha(d, "Possui compromissos", e.PossuiCompromissosFinanceiros);
            yield return Linha(d, "Compromissos em andamento", e.QuantidadeCompromissosEmAndamento);
            yield return Linha(d, "Compromissos concluídos", e.QuantidadeCompromissosConcluidos);
            yield return Linha(d, "Compromissos cancelados", e.QuantidadeCompromissosCancelados);
            yield return Linha(d, "Fluxo mensal negativo", e.PossuiFluxoMensalNegativoAtual);
            yield return Linha(d, "Meses consecutivos de fluxo negativo", e.MesesConsecutivosFluxoNegativo);
            yield return Linha(d, "Inadimplência", e.PossuiInadimplencia);
            yield return Linha(d, "Nível de inadimplência", e.NivelInadimplencia);
            yield return Linha(d, "Dias máximos de atraso", e.DiasMaximosAtraso);
            yield return Linha(d, "Valor em atraso", e.ValorTotalEmAtraso);
            yield return Linha(d, "Atraso sobre renda (%)", e.PercentualValorEmAtrasoSobreRenda);
            yield return Linha(d, "Cura recente", e.PossuiCuraRecenteInadimplencia);
            yield return Linha(d, "Ocorrências de atraso recente", e.QuantidadeOcorrenciasAtrasoRecente);
            yield return Linha(d, "Meses com atraso recente", e.QuantidadeMesesComOcorrenciaAtrasoRecente);
            yield return Linha(d, "Dados essenciais insuficientes", e.PossuiDadosEssenciaisInsuficientes);
            yield return Linha(d, "Parâmetros configurados", e.QuantidadeParametrosPlanejamentoConfigurados);
            yield return Linha(d, "Parâmetros esperados", e.TotalParametrosPlanejamentoEsperados);
            yield return Linha(d, "Perfil básico completo", e.PerfilFinanceiroBasicoCompleto);
            yield return Linha(d, "Nota da configuração", e.NotaConfiguracaoPlanejamento);
            yield return Linha(d, "Nota do plano", e.NotaPlanoEstrategico);
            yield return Linha(d, "Nota dos compromissos", e.NotaCompromissosFinanceiros);
        }

        private static object?[] Linha(MfScoreLaboratorioDetalheDTO detalhe, params object?[] valores)
            => [detalhe.Usuario.Nome, detalhe.Usuario.CodigoCenario, .. valores];

        private static string? Agrupar(IEnumerable<string>? valores)
            => valores == null ? null : string.Join(" | ", valores);
    }
}
