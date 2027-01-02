using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraSaudeFinanceira;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>Compara cada meta e limite do perfil com os mesmos valores usados pelos indicadores.</summary>
    public static class ConstrutorLeituraPerfilFinanceiro
    {
        private const string SemMeta = "Sem meta";
        private const string SemLimite = "Sem limite";

        public static LeituraPerfilFinanceiro Construir(ContextoAnaliseFinanceira contexto)
        {
            var dados = IndicadoresFinanceirosService.ConstruirDadosReferencia(contexto);
            var perfil = contexto.ConfiguracaoPerfilFinanceiro;
            var mes = contexto.DataReferencia.ToString("MMMM", PtBr);
            var itens = new[]
            {
                LerEconomia(perfil?.PercentualEconomiaMensalDesejado ?? 0m, dados, mes),
                LerReserva((perfil?.MesesReservaEmergenciaDesejados ?? 0) * (perfil?.PercentualReservaEmergenciaDesejado ?? 0m) / 100m, dados, mes),
                LerPatrimonio(dados),
                LerGastos(perfil?.PercentualMaximoComprometimentoRenda ?? 0m, dados, mes),
                LerDividas(perfil?.PercentualMaximoEndividamento ?? 0m, dados)
            };

            return new(itens.Count(x => x.Alvo > 0m), itens.Count(x => x.Situacao == SituacaoItemPerfilFinanceiro.EmDia), itens);
        }

        private static ItemPerfilFinanceiro LerEconomia(decimal alvo, DadosReferenciaAnaliseFinanceira dados, string mes)
        {
            const CodigoItemPerfilFinanceiro codigo = CodigoItemPerfilFinanceiro.Economia;
            var renda = dados.ReceitaMensalAtual;
            var sobra = dados.EconomiaMensalAtual;
            var atual = dados.PercentualEconomiaAtual;
            var resumo = alvo > 0m ? $"{Percentual(alvo)} da renda" : SemMeta;

            if (renda <= 0m)
            {
                return SemDados(codigo, alvo, resumo, "Parte da renda do mês", $"Registre a renda de {mes} para comparar.");
            }

            var frase = sobra >= 0m
                ? $"Em {mes}, sobram {Reais(sobra)}."
                : $"Em {mes}, as despesas passam da renda em {Reais(-sobra)}.";
            if (alvo <= 0m)
            {
                return SemAlvo(codigo, resumo, Percentual(atual), frase);
            }

            var cumpre = atual >= alvo;
            var escala = Math.Max(50m, Math.Max(atual, alvo));
            return new(codigo, alvo, resumo, $"{Reais(renda * alvo / 100m)} por mês", Percentual(atual), frase,
                cumpre ? SituacaoItemPerfilFinanceiro.EmDia : SituacaoItemPerfilFinanceiro.Fora,
                cumpre ? atual > alvo ? "Acima da meta" : "Na meta" : "Abaixo da meta",
                Parte(atual, escala), Parte(alvo, escala));
        }

        private static ItemPerfilFinanceiro LerReserva(decimal alvo, DadosReferenciaAnaliseFinanceira dados, string mes)
        {
            const CodigoItemPerfilFinanceiro codigo = CodigoItemPerfilFinanceiro.Reserva;
            var guardado = dados.ReservaEmergenciaAtual;
            var resumo = alvo > 0m ? $"{Meses(alvo)} de despesas" : SemMeta;

            if (dados.DespesaMensalAtual <= 0m)
            {
                return SemDados(codigo, alvo, resumo, "Com base nas despesas do mês",
                    $"Você tem {Reais(guardado)}. Registre as despesas de {mes} para saber quantos meses isso cobre.");
            }

            var hoje = Meses(dados.CoberturaReservaEmMeses);
            if (alvo <= 0m)
            {
                return SemAlvo(codigo, resumo, hoje, $"Você tem {Reais(guardado)}.");
            }

            return Caminho(codigo, alvo, resumo, Reais(dados.DespesaMensalAtual * alvo), hoje, guardado, dados.DespesaMensalAtual * alvo);
        }

        private static ItemPerfilFinanceiro LerPatrimonio(DadosReferenciaAnaliseFinanceira dados)
        {
            const CodigoItemPerfilFinanceiro codigo = CodigoItemPerfilFinanceiro.Patrimonio;
            var alvo = dados.PatrimonioAlvo;
            var liquido = dados.PatrimonioLiquidoAtual;

            return alvo <= 0m
                ? SemAlvo(codigo, SemMeta, Reais(liquido), "Defina um valor para acompanhar quanto falta.")
                : Caminho(codigo, alvo, Reais(alvo), "Bens menos dívidas", Percentual(Math.Max(dados.PercentualPatrimonioAlvoAtual, 0m)), liquido, alvo);
        }

        private static ItemPerfilFinanceiro LerGastos(decimal limite, DadosReferenciaAnaliseFinanceira dados, string mes)
        {
            const CodigoItemPerfilFinanceiro codigo = CodigoItemPerfilFinanceiro.Gastos;
            var renda = dados.ReceitaMensalAtual;
            var despesas = dados.DespesaMensalAtual;
            var resumo = limite > 0m ? $"até {Percentual(limite)} da renda" : SemLimite;

            if (renda <= 0m)
            {
                return SemDados(codigo, limite, resumo, "Parte da renda do mês", $"Registre a renda de {mes} para comparar.");
            }

            var frase = $"Em {mes}, as despesas somam {Reais(despesas)}.";
            if (limite <= 0m)
            {
                return SemAlvo(codigo, resumo, Percentual(dados.ComprometimentoRendaAtual), frase);
            }

            var valorLimite = renda * limite / 100m;
            var folga = valorLimite - despesas;
            return ComLimite(codigo, limite, resumo, $"{Reais(valorLimite)} por mês", dados.ComprometimentoRendaAtual,
                folga >= 0m ? $"{frase} Ainda cabem {Reais(folga)}." : $"{frase} Passam {Reais(-folga)} do limite.");
        }

        private static ItemPerfilFinanceiro LerDividas(decimal limite, DadosReferenciaAnaliseFinanceira dados)
        {
            const CodigoItemPerfilFinanceiro codigo = CodigoItemPerfilFinanceiro.Dividas;
            const string detalhe = "Financiamentos pesam menos nesta conta";
            var resumo = limite > 0m ? $"até {Percentual(limite)} do que você tem" : SemLimite;

            if (dados.TotalAtivos <= 0m)
            {
                return SemDados(codigo, limite, resumo, detalhe, dados.TotalPassivos > 0m
                    ? $"Você deve {Reais(dados.TotalPassivos)}. Cadastre o que você tem para comparar."
                    : "Cadastre o que você tem e o que você deve para comparar.");
            }

            var frase = dados.TotalPassivos > 0m
                ? $"Você deve {Reais(dados.TotalPassivos)} e tem {Reais(dados.TotalAtivos)}."
                : "Você não tem dívidas cadastradas.";
            return limite <= 0m
                ? SemAlvo(codigo, resumo, Percentual(dados.EndividamentoAtual), frase)
                : ComLimite(codigo, limite, resumo, detalhe, dados.EndividamentoAtual, frase);
        }

        private static ItemPerfilFinanceiro Caminho(
            CodigoItemPerfilFinanceiro codigo, decimal alvo, string resumo, string detalhe, string hoje, decimal atual, decimal destino)
        {
            var chegou = atual >= destino;
            return new(codigo, alvo, resumo, detalhe, hoje,
                chegou ? $"Você tem {Reais(atual)}." : $"Você tem {Reais(atual)}. Faltam {Reais(destino - atual)}.",
                chegou ? SituacaoItemPerfilFinanceiro.EmDia : SituacaoItemPerfilFinanceiro.EmAndamento,
                chegou ? "Meta atingida" : "Em andamento",
                Parte(atual, destino), null);
        }

        private static ItemPerfilFinanceiro ComLimite(
            CodigoItemPerfilFinanceiro codigo, decimal limite, string resumo, string detalhe, decimal atual, string frase)
        {
            var dentro = atual <= limite;
            var escala = Math.Max(100m, Math.Max(atual, limite));
            return new(codigo, limite, resumo, detalhe, Percentual(atual), frase,
                dentro ? SituacaoItemPerfilFinanceiro.EmDia : SituacaoItemPerfilFinanceiro.Fora,
                dentro ? "Dentro do limite" : "Acima do limite",
                Parte(atual, escala), Parte(limite, escala));
        }

        private static ItemPerfilFinanceiro SemAlvo(CodigoItemPerfilFinanceiro codigo, string resumo, string hoje, string frase)
            => new(codigo, 0m, resumo, "Opcional", hoje, frase, SituacaoItemPerfilFinanceiro.SemAlvo, "A definir", null, null);

        private static ItemPerfilFinanceiro SemDados(
            CodigoItemPerfilFinanceiro codigo, decimal alvo, string resumo, string detalhe, string frase)
            => new(codigo, alvo, resumo, detalhe, null, frase, SituacaoItemPerfilFinanceiro.SemDados, "Sem dados para comparar", null, null);

        private static decimal Parte(decimal valor, decimal total) => Math.Round(Math.Clamp(valor / total * 100m, 0m, 100m), 1);
    }
}
