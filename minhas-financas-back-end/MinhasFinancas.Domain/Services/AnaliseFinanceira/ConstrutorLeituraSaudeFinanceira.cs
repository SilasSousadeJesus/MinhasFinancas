using System.Globalization;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Enums;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>Traduz o painel já calculado em textos e próximos passos. Não altera a nota nem os indicadores.</summary>
    public static class ConstrutorLeituraSaudeFinanceira
    {
        private const int MesesDeHistorico = 5;
        private const int MaximoDePassos = 3;
        private const int NotaSemPrioridade = 80;

        private const string ContasEmDia = "Coloque as contas em dia";

        private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

        private sealed record Leitura(string Passo, string Frase, string Acao, DestinoAcaoSaudeFinanceira Destino);

        public static LeituraSaudeFinanceira Construir(
            PainelSaudeFinanceira painel,
            ContextoAnaliseFinanceira contexto,
            ContextoComplementarMfScoreFinanceiro complemento,
            IEnumerable<NotaMensalMfScore> historico)
        {
            var score = painel.Resumo.MfScore;
            var indicadores = painel.Indicadores;
            var referencia = contexto.DataReferencia;
            var meses = historico
                .Where(x => (x.Ano, x.Mes).CompareTo((referencia.Year, referencia.Month)) < 0)
                .GroupBy(x => (x.Ano, x.Mes))
                // O mesmo mês pode ter sido calculado por mais de uma versão do modelo.
                .Select(mes => mes.FirstOrDefault(x => x.VersaoModelo == score.VersaoModelo) ?? mes.First())
                .OrderBy(x => x.Ano).ThenBy(x => x.Mes)
                .TakeLast(MesesDeHistorico)
                .ToList();
            var ultimo = meses.LastOrDefault();

            var areas = score.Pilares.Select(pilar => CriarArea(pilar, indicadores, contexto, complemento)).ToList();
            var descontos = score.IndicadoresCriticos
                .Select(x => new DescontoMfScore { Descricao = DescreverDesconto(x, complemento), Pontos = x.Penalidade })
                .ToList();

            return new LeituraSaudeFinanceira
            {
                Historico = meses,
                AnoReferencia = referencia.Year,
                MesReferencia = referencia.Month,
                Variacao = ultimo is not null && ultimo.VersaoModelo == score.VersaoModelo
                    ? score.PontuacaoFinal - ultimo.Nota
                    : null,
                Areas = areas,
                PorOndeComecar = areas
                    .Where(x => x.Nota < NotaSemPrioridade)
                    .OrderByDescending(x => x.PontosPerdidos)
                    .ThenBy(x => x.Codigo)
                    // A mesma causa pode pesar em mais de uma área. O passo aparece uma vez.
                    .DistinctBy(x => x.Passo)
                    .Take(MaximoDePassos)
                    .Select(x => x.Codigo)
                    .ToList(),
                Descontos = descontos,
                AjusteArredondamento = score.PontuacaoFinal - (score.PontuacaoBase - descontos.Sum(x => x.Pontos)),
                Atraso = complemento.PossuiInadimplencia
                    ? new AtrasoSaudeFinanceira
                    {
                        Dias = complemento.DiasMaximosAtraso,
                        Valor = complemento.ValorTotalEmAtraso,
                        Pontos = score.IndicadoresCriticos
                            .Where(x => x.CodigoIndicador == CodigoIndicadorFinanceiro.Endividamento)
                            .Sum(x => x.Penalidade)
                    }
                    : null,
                LimiteRendaComprometida = indicadores.ComprometimentoFinanceiroFuturo.ValorIdeal,
                RendaComprometida = ListarPrazos(indicadores)
                    .Select(x => new RendaComprometidaNoPrazo
                    {
                        Prazo = x.Prazo,
                        Percentual = x.Indicador.ValorAtualNaoCalculavel ? null : x.Indicador.ValorAtual,
                        Obrigacoes = x.Indicador.ValorObrigacoesPrevistas ?? 0m,
                        ReceitaPrevista = x.Indicador.ValorReceitaPrevista ?? 0m
                    })
                    .ToList(),
                PossuiLancamentos = contexto.Lancamentos.Any(),
                PossuiBensOuDividas = contexto.Ativos.Any() || contexto.Passivos.Any(),
                PerfilCompleto = complemento.PerfilFinanceiroBasicoCompleto
            };
        }

        private static AreaSaudeFinanceira CriarArea(
            PilarMfScoreFinanceiro pilar,
            PainelIndicadoresFinanceiros indicadores,
            ContextoAnaliseFinanceira contexto,
            ContextoComplementarMfScoreFinanceiro complemento)
        {
            var (nome, leitura, numeros) = pilar.Codigo switch
            {
                CodigoPilarMfScoreFinanceiro.FluxoDeCaixa =>
                    ("Fluxo de caixa", LerFluxo(indicadores, complemento), NumerosDoFluxo(indicadores)),
                CodigoPilarMfScoreFinanceiro.LiquidezEReserva =>
                    ("Liquidez e reserva", LerReserva(indicadores, contexto, complemento), NumerosDaReserva(indicadores)),
                CodigoPilarMfScoreFinanceiro.EndividamentoEObrigacoes =>
                    ("Dívidas e obrigações", LerDividas(indicadores, complemento), NumerosDasDividas(indicadores)),
                CodigoPilarMfScoreFinanceiro.Patrimonio =>
                    ("Patrimônio", LerPatrimonio(indicadores), NumerosDoPatrimonio(indicadores)),
                CodigoPilarMfScoreFinanceiro.PlanejamentoEDisciplina =>
                    ("Planejamento", LerPlanejamento(complemento), NumerosDoPlanejamento(complemento)),
                _ => throw new ArgumentOutOfRangeException(nameof(pilar), pilar.Codigo, "Pilar sem leitura definida.")
            };
            var situacao = SaudeFinanceiraService.InterpretarNotaPilar(pilar.Nota);

            return new AreaSaudeFinanceira
            {
                Codigo = pilar.Codigo,
                Nome = nome,
                Peso = pilar.Peso,
                Nota = pilar.Nota,
                Situacao = char.ToUpper(situacao[0], PtBr) + situacao[1..],
                PontosPerdidos = (int)Math.Round((100 - pilar.Nota) * pilar.Peso / 10m, MidpointRounding.AwayFromZero),
                Passo = leitura.Passo,
                Frase = leitura.Frase,
                Acao = leitura.Acao,
                Destino = leitura.Destino,
                Numeros = numeros
            };
        }

        private static Leitura LerFluxo(PainelIndicadoresFinanceiros indicadores, ContextoComplementarMfScoreFinanceiro complemento)
        {
            var sobra = indicadores.EconomiaMensal;
            var percentual = indicadores.PercentualEconomia;

            if (percentual.ValorAtualNaoCalculavel)
            {
                return sobra.ValorAtual < 0m
                    ? new("Registre a renda do mês", "Há despesas neste mês, mas nenhuma receita registrada.", "Registre a renda do mês para a nota refletir a sua situação.", DestinoAcaoSaudeFinanceira.Lancamentos)
                    : new("Registre receitas e despesas", "Ainda não há receitas nem despesas neste mês.", "Registre a renda e as despesas do mês.", DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            if (sobra.ValorAtual <= 0m)
            {
                return new(
                    "Faça sobrar dinheiro no mês",
                    sobra.ValorAtual < 0m ? "Neste mês, as despesas passam da renda." : "Neste mês, as despesas consomem toda a renda.",
                    "Veja quais despesas pesaram mais e o que dá para reduzir.",
                    DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            if (complemento.PossuiInadimplencia)
            {
                return new(ContasEmDia, "Sobra dinheiro no fim do mês, mas as contas vencidas pesam nesta área.", "Use a sobra primeiro para pagar o que já venceu.", DestinoAcaoSaudeFinanceira.LancamentosAtrasados);
            }

            if (percentual.ValorIdeal <= 0m)
            {
                return new("Defina uma meta de economia", "Sobra dinheiro no fim do mês, mas ainda não há uma meta de economia.", "Defina no perfil quanto da renda você quer guardar.", DestinoAcaoSaudeFinanceira.PerfilFinanceiro);
            }

            return sobra.ValorAtual >= sobra.ValorIdeal
                ? new("Mantenha a sobra do mês", "Sobra dinheiro no fim do mês, dentro da meta que você definiu.", "Mantenha o ritmo e acompanhe os próximos meses.", DestinoAcaoSaudeFinanceira.FluxoDeCaixa)
                : new("Chegue à sua meta de economia", "Sobra dinheiro no fim do mês, mas menos do que a meta que você definiu.", $"Faltaram {Reais(sobra.ValorIdeal - sobra.ValorAtual)} para a meta. Veja quais despesas dá para reduzir.", DestinoAcaoSaudeFinanceira.Lancamentos);
        }

        private static List<NumeroSaudeFinanceira> NumerosDoFluxo(PainelIndicadoresFinanceiros indicadores)
        {
            var sobra = indicadores.EconomiaMensal;
            var percentual = indicadores.PercentualEconomia;
            var usada = indicadores.ComprometimentoRenda;

            return
            [
                Numero(sobra, "Sobra do mês", Reais(sobra.ValorAtual), percentual.ValorIdeal <= 0m
                    ? "Sem meta de economia no perfil."
                    : sobra.ValorIdeal > 0m
                        ? $"A meta de {Percentual(percentual.ValorIdeal)} da renda seria {Reais(sobra.ValorIdeal)}."
                        : $"A meta é guardar {Percentual(percentual.ValorIdeal)} da renda."),
                Numero(percentual, "Parte da renda que sobra", Percentual(percentual.ValorAtual),
                    percentual.ValorIdeal > 0m ? $"Sua meta é {Percentual(percentual.ValorIdeal)}." : "Sem meta de economia no perfil.",
                    percentual.ValorAtual, percentual.ValorIdeal),
                NumeroComLimite(usada, "Renda usada com despesas", Percentual(usada.ValorAtual), DescreverLimite(usada))
            ];
        }

        private static Leitura LerReserva(
            PainelIndicadoresFinanceiros indicadores,
            ContextoAnaliseFinanceira contexto,
            ContextoComplementarMfScoreFinanceiro complemento)
        {
            var reserva = indicadores.ReservaEmergenciaAtual;
            var perfil = contexto.ConfiguracaoPerfilFinanceiro;
            var mesesDaMeta = (perfil?.MesesReservaEmergenciaDesejados ?? 0) * (perfil?.PercentualReservaEmergenciaDesejado ?? 0m) / 100m;

            if (mesesDaMeta <= 0m)
            {
                return new("Defina a meta da reserva", "Ainda não há uma meta de reserva no seu perfil.", "Defina quantos meses de despesas você quer ter guardados.", DestinoAcaoSaudeFinanceira.PerfilFinanceiro);
            }

            if (reserva.ValorIdeal <= 0m)
            {
                return new("Registre as despesas do mês", "Sem despesas neste mês, não dá para medir a sua reserva.", "Registre as despesas do mês.", DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            var cobertura = reserva.ValorAtual <= 0m
                ? "Você ainda não tem uma reserva registrada."
                : $"Sua reserva cobre {Meses(reserva.CoberturaReservaEmMeses)} de despesas.";

            if (reserva.ValorAtual >= reserva.ValorIdeal)
            {
                if (complemento.PossuiInadimplencia)
                {
                    return new(ContasEmDia, $"{cobertura} A meta foi atingida, mas as contas vencidas pesam nesta área.", "Pague ou renegocie primeiro as contas vencidas.", DestinoAcaoSaudeFinanceira.LancamentosAtrasados);
                }

                if (complemento.PossuiFluxoMensalNegativoAtual)
                {
                    return new("Proteja a reserva de emergência", $"{cobertura} A meta foi atingida, mas um mês no vermelho pode consumir esse dinheiro.", "Volte a fazer sobrar dinheiro no mês para não precisar da reserva.", DestinoAcaoSaudeFinanceira.Lancamentos);
                }

                return new("Mantenha a reserva de emergência", $"{cobertura} A meta foi atingida.", "Mantenha a reserva e reponha o valor se precisar usar.", DestinoAcaoSaudeFinanceira.Patrimonio);
            }

            var prazo = indicadores.CapacidadeFormacaoReserva;
            return new(
                "Complete a reserva de emergência",
                $"{cobertura} Sua meta é {Meses(mesesDaMeta)}.",
                indicadores.EconomiaMensal.ValorAtual > 0m && !prazo.ValorAtualNaoCalculavel
                    ? $"Guardando todo mês a sobra deste mês, a reserva fica completa em cerca de {Meses(Math.Max(Math.Ceiling(prazo.ValorAtual), 1m))}."
                    : "Primeiro, faça sobrar dinheiro no mês. Sem sobra, a reserva não cresce.",
                DestinoAcaoSaudeFinanceira.Patrimonio);
        }

        private static List<NumeroSaudeFinanceira> NumerosDaReserva(PainelIndicadoresFinanceiros indicadores)
        {
            var reserva = indicadores.ReservaEmergenciaAtual;
            var prazo = indicadores.CapacidadeFormacaoReserva;
            var falta = Math.Max(reserva.ValorIdeal - reserva.ValorAtual, 0m);
            var numeros = new List<NumeroSaudeFinanceira>
            {
                Numero(reserva, "Reserva de emergência", Reais(reserva.ValorAtual),
                    reserva.ValorIdeal <= 0m ? "Dinheiro em conta e investimentos cadastrados no patrimônio."
                        : falta > 0m ? $"A meta é {Reais(reserva.ValorIdeal)}. Faltam {Reais(falta)}."
                        : $"A meta de {Reais(reserva.ValorIdeal)} foi atingida.",
                    reserva.ValorIdeal > 0m ? reserva.Percentual : null)
            };

            if (reserva.ValorIdeal > 0m && falta > 0m)
            {
                var sobra = indicadores.EconomiaMensal.ValorAtual;
                numeros.Add(Numero(prazo, "Tempo para completar a reserva",
                    sobra > 0m ? Meses(prazo.ValorAtual) : "Sem previsão",
                    sobra > 0m ? $"Contando com a sobra de {Reais(sobra)} por mês." : "Não há sobra neste mês para guardar."));
            }

            return numeros;
        }

        private static Leitura LerDividas(PainelIndicadoresFinanceiros indicadores, ContextoComplementarMfScoreFinanceiro complemento)
        {
            if (complemento.PossuiInadimplencia)
            {
                return new(ContasEmDia, "Há contas vencidas sem pagamento.", "Pague ou renegocie primeiro as contas vencidas.", DestinoAcaoSaudeFinanceira.LancamentosAtrasados);
            }

            var exposicao = indicadores.Endividamento;
            if (!exposicao.ValorAtualNaoCalculavel && exposicao.ValorIdeal > 0m && exposicao.ValorAtual > exposicao.ValorIdeal)
            {
                return new("Reduza o peso das dívidas", "O peso das suas dívidas passa do limite que você definiu.", "Evite novas dívidas até voltar ao limite.", DestinoAcaoSaudeFinanceira.Patrimonio);
            }

            var prazos = ListarPrazos(indicadores);
            if (prazos.Any(x => x.Indicador.ValorAtualNaoCalculavel && x.Indicador.ValorObrigacoesPrevistas > 0m))
            {
                return new("Registre as receitas previstas", "Há contas a pagar nos próximos meses, mas nenhuma receita prevista para compará-las.", "Registre as receitas que você espera receber.", DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            var limite = indicadores.ComprometimentoFinanceiroFuturo.ValorIdeal;
            var (prazo, pior) = prazos.MaxBy(x => x.Indicador.ValorAtual);
            if (pior.ValorAtual > (limite > 0m ? limite : 100m))
            {
                return new(
                    "Alivie os próximos meses",
                    $"Nos próximos {prazo}, {Percentual(pior.ValorAtual)} da renda prevista já tem destino." + (limite > 0m ? $" Seu limite é {Percentual(limite)}." : string.Empty),
                    "Evite novas parcelas que vençam nesse período.",
                    DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            return limite > 0m
                ? new("Mantenha espaço na renda", "O que você já tem a pagar cabe na renda prevista e no seu limite.", "Confira esse limite antes de assumir novas parcelas.", DestinoAcaoSaudeFinanceira.Lancamentos)
                : new("Defina um limite para a renda", "O que você já tem a pagar cabe na renda prevista.", "Defina no perfil quanto da renda pode ficar comprometida.", DestinoAcaoSaudeFinanceira.PerfilFinanceiro);
        }

        private static List<NumeroSaudeFinanceira> NumerosDasDividas(PainelIndicadoresFinanceiros indicadores)
        {
            var exposicao = indicadores.Endividamento;
            return
            [
                NumeroComLimite(exposicao, "Peso das dívidas sobre os bens", Percentual(exposicao.ValorAtual),
                    $"{DescreverLimite(exposicao)} Financiamentos pesam menos do que empréstimos e parcelamentos.")
            ];
        }

        private static Leitura LerPatrimonio(PainelIndicadoresFinanceiros indicadores)
        {
            var liquido = indicadores.PatrimonioLiquidoAtual;
            var avanco = indicadores.PercentualPatrimonioAlvo.ValorAtual;
            const string conferir = "Confira se todos os bens e dívidas estão cadastrados e com valores atuais.";

            if (liquido.PontoPartidaPatrimonialNeutro)
            {
                return new("Cadastre seus bens e dívidas", "Ainda não há bens nem dívidas com valor cadastrado.", "Cadastre o que você tem e o que você deve.", DestinoAcaoSaudeFinanceira.Patrimonio);
            }

            if (liquido.ValorAtual < 0m)
            {
                return new("Reduza suas dívidas", "Suas dívidas somam mais do que os seus bens.", "Evite novas dívidas e confira se todos os seus bens estão cadastrados.", DestinoAcaoSaudeFinanceira.Patrimonio);
            }

            if (liquido.ValorAtual == 0m)
            {
                return new("Atualize seus bens e dívidas", "Seus bens e suas dívidas têm o mesmo valor.", conferir, DestinoAcaoSaudeFinanceira.Patrimonio);
            }

            if (liquido.ValorIdeal <= 0m)
            {
                return new("Defina uma meta de patrimônio", "Você tem mais bens do que dívidas, mas ainda não há uma meta de patrimônio.", "Defina no perfil o patrimônio que você quer alcançar.", DestinoAcaoSaudeFinanceira.PerfilFinanceiro);
            }

            return new(
                "Atualize seus bens e dívidas",
                avanco >= 100m
                    ? "Você tem mais bens do que dívidas e alcançou o patrimônio que queria ter."
                    : $"Você tem mais bens do que dívidas e chegou a {Percentual(avanco)} do patrimônio que quer ter.",
                conferir,
                DestinoAcaoSaudeFinanceira.Patrimonio);
        }

        private static List<NumeroSaudeFinanceira> NumerosDoPatrimonio(PainelIndicadoresFinanceiros indicadores)
        {
            var liquido = indicadores.PatrimonioLiquidoAtual;
            var avanco = indicadores.PercentualPatrimonioAlvo;
            var numeros = new List<NumeroSaudeFinanceira>
            {
                Numero(liquido, "Patrimônio líquido", Reais(liquido.ValorAtual), "É o que sobra dos seus bens depois de descontar as dívidas.")
            };

            numeros.Add(liquido.ValorIdeal > 0m
                ? Numero(avanco, "Caminho até a meta", Percentual(avanco.ValorAtual), $"A meta é {Reais(liquido.ValorIdeal)}.", avanco.ValorAtual)
                : new NumeroSaudeFinanceira { Nome = "Caminho até a meta", Valor = "Sem meta", Nota = "Defina a meta no perfil financeiro." });
            return numeros;
        }

        private static Leitura LerPlanejamento(ContextoComplementarMfScoreFinanceiro complemento)
        {
            var faltam = complemento.TotalParametrosPlanejamentoEsperados - complemento.QuantidadeParametrosPlanejamentoConfigurados;
            if (faltam > 0)
            {
                return new(
                    "Complete o seu perfil",
                    faltam == 1 ? "Falta 1 meta ou limite no seu perfil financeiro." : $"Faltam {faltam} metas ou limites no seu perfil financeiro.",
                    "Complete o perfil para a nota usar as suas próprias metas.",
                    DestinoAcaoSaudeFinanceira.PerfilFinanceiro);
            }

            if (complemento.PossuiInadimplencia || complemento.PossuiFluxoMensalNegativoAtual)
            {
                return complemento.PossuiInadimplencia
                    ? new(ContasEmDia, "Seu perfil está completo, mas as contas vencidas pesam nesta área.", "Coloque as contas em dia.", DestinoAcaoSaudeFinanceira.LancamentosAtrasados)
                    : new("Tire o mês do vermelho", "Seu perfil está completo, mas o mês no vermelho pesa nesta área.", "Veja quais despesas dá para reduzir ou adiar.", DestinoAcaoSaudeFinanceira.Lancamentos);
            }

            return new(
                "Fortaleça a sobra e a reserva",
                "Seu perfil está completo. Esta área acompanha a sobra do mês, o ritmo da reserva e as contas em dia.",
                complemento.PossuiPlanoEstrategicoVigente
                    ? "Mantenha os objetivos do seu plano atualizados."
                    : "Um plano com objetivos ajuda a acompanhar o seu avanço.",
                DestinoAcaoSaudeFinanceira.PlanoEstrategico);
        }

        private static List<NumeroSaudeFinanceira> NumerosDoPlanejamento(ContextoComplementarMfScoreFinanceiro complemento)
        {
            var completo = complemento.PerfilFinanceiroBasicoCompleto;
            var objetivos = complemento.QuantidadeObjetivosPlanoAtivos;
            var andamento = complemento.QuantidadeCompromissosEmAndamento;
            var concluidos = complemento.QuantidadeCompromissosConcluidos;

            return
            [
                new()
                {
                    Nome = "Perfil financeiro",
                    Valor = completo ? "Completo" : $"{complemento.QuantidadeParametrosPlanejamentoConfigurados} de {complemento.TotalParametrosPlanejamentoEsperados}",
                    Nota = completo ? "Metas e limites preenchidos." : "Metas e limites preenchidos até agora.",
                    Status = completo ? StatusIndicadorFinanceiro.Bom : StatusIndicadorFinanceiro.Atencao,
                    Situacao = completo ? "Completo" : "Incompleto"
                },
                new()
                {
                    Nome = "Plano estratégico",
                    Valor = !complemento.PossuiPlanoEstrategicoVigente ? "Sem plano" : objetivos == 1 ? "1 objetivo" : $"{objetivos} objetivos",
                    Nota = complemento.PossuiPlanoEstrategicoVigente ? "O andamento dos objetivos entra na nota." : "É opcional e não reduz a nota."
                },
                new()
                {
                    Nome = "Compromissos",
                    Valor = !complemento.PossuiCompromissosFinanceiros ? "Nenhum" : $"{andamento} em andamento",
                    Nota = !complemento.PossuiCompromissosFinanceiros
                        ? "São opcionais e não reduzem a nota."
                        : concluidos == 1 ? "1 concluído." : $"{concluidos} concluídos."
                }
            ];
        }

        private static string DescreverDesconto(IndicadorCriticoMfScoreFinanceiro critico, ContextoComplementarMfScoreFinanceiro complemento)
        {
            var dias = complemento.DiasMaximosAtraso;
            var meses = complemento.MesesConsecutivosFluxoNegativo;

            return critico.CodigoIndicador switch
            {
                CodigoIndicadorFinanceiro.Endividamento when complemento.PossuiInadimplencia
                    => dias == 1 ? "Conta atrasada há 1 dia" : $"Conta atrasada há {dias} dias",
                CodigoIndicadorFinanceiro.Endividamento => "Conta paga com atraso nos últimos 90 dias",
                CodigoIndicadorFinanceiro.EconomiaMensal => meses <= 1 ? "Mês no vermelho" : $"{meses} meses seguidos no vermelho",
                CodigoIndicadorFinanceiro.PatrimonioLiquidoAtual => "Dívidas maiores do que os bens",
                CodigoIndicadorFinanceiro.ReservaEmergenciaAtual => "Faltam dados básicos",
                _ => critico.Nome
            };
        }

        private static (string Prazo, IndicadorFinanceiro Indicador)[] ListarPrazos(PainelIndicadoresFinanceiros indicadores) =>
        [
            ("30 dias", indicadores.ComprometimentoFinanceiroFuturo),
            ("90 dias", indicadores.ComprometimentoFinanceiroFuturo90Dias),
            ("180 dias", indicadores.ComprometimentoFinanceiroFuturo180Dias),
            ("12 meses", indicadores.ComprometimentoFinanceiroFuturo365Dias)
        ];

        private static NumeroSaudeFinanceira Numero(
            IndicadorFinanceiro indicador, string nome, string valor, string nota, decimal? barra = null, decimal marcador = 0m)
        {
            if (indicador.ValorAtualNaoCalculavel)
            {
                return new NumeroSaudeFinanceira { Nome = nome, Valor = "Sem cálculo", Nota = ExplicarFaltaDeCalculo(indicador) };
            }

            return new NumeroSaudeFinanceira
            {
                Nome = nome,
                Valor = valor,
                Nota = nota,
                Status = indicador.Status,
                Situacao = indicador.Status switch
                {
                    StatusIndicadorFinanceiro.Excelente => "Excelente",
                    StatusIndicadorFinanceiro.Bom => "Bom",
                    StatusIndicadorFinanceiro.Atencao => "Atenção",
                    _ => "Crítico"
                },
                Barra = barra is null ? null : Math.Clamp(barra.Value, 0m, 100m),
                Marcador = barra is not null && marcador is > 0m and < 100m ? marcador : null
            };
        }

        private static string ExplicarFaltaDeCalculo(IndicadorFinanceiro indicador) => indicador.Codigo switch
        {
            CodigoIndicadorFinanceiro.PercentualEconomia or CodigoIndicadorFinanceiro.ComprometimentoRenda => "Registre a renda do mês para calcular.",
            CodigoIndicadorFinanceiro.Endividamento => "Cadastre seus bens para calcular.",
            _ => indicador.Observacao
        };

        /// <summary>A classificação do motor usa faixas fixas. Passar do limite da própria pessoa também precisa aparecer.</summary>
        private static NumeroSaudeFinanceira NumeroComLimite(IndicadorFinanceiro indicador, string nome, string valor, string nota)
        {
            var numero = Numero(indicador, nome, valor, nota, indicador.ValorAtual, indicador.ValorIdeal);
            if (numero.Status is StatusIndicadorFinanceiro.Excelente or StatusIndicadorFinanceiro.Bom or StatusIndicadorFinanceiro.Atencao
                && indicador.ValorIdeal > 0m && indicador.ValorAtual > indicador.ValorIdeal)
            {
                numero.Status = StatusIndicadorFinanceiro.Atencao;
                numero.Situacao = "Acima do seu limite";
            }

            return numero;
        }

        private static string DescreverLimite(IndicadorFinanceiro indicador)
            => indicador.ValorIdeal > 0m ? $"Seu limite é {Percentual(indicador.ValorIdeal)}." : "Sem limite definido no perfil.";

        private static string Reais(decimal valor)
            => (valor < 0m ? "−\u00a0" : string.Empty) + "R$\u00a0" + Math.Abs(valor).ToString("N2", PtBr);

        private static string Percentual(decimal valor) => (valor < 0m ? "−" : string.Empty) + Math.Abs(valor).ToString("#,##0.#", PtBr) + "%";

        private static string Meses(decimal valor)
        {
            var arredondado = Math.Round(valor, 1, MidpointRounding.AwayFromZero);
            return arredondado.ToString("#,##0.#", PtBr) + (arredondado == 1m ? " mês" : " meses");
        }
    }
}
