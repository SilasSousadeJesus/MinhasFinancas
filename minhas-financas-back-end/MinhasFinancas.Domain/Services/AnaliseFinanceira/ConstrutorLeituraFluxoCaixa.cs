using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraSaudeFinanceira;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>Monta 12 meses de receitas e despesas, pela data de vencimento.</summary>
    public static class ConstrutorLeituraFluxoCaixa
    {
        public const int QuantidadeMeses = 12;
        private const int MesesAntesDoAtual = 5;

        /// <summary>
        /// Primeiro dos 12 meses que contêm o escolhido. O período padrão tem 5 meses antes do atual e 6 depois.
        /// Fora dele, avança ou volta de 12 em 12, para o gráfico não andar a cada clique.
        /// </summary>
        public static DateTime PrimeiroMes(DateTime hoje, int ano, int mes)
        {
            var padrao = new DateTime(hoje.Year, hoje.Month, 1).AddMonths(-MesesAntesDoAtual);
            var distancia = (ano - padrao.Year) * 12 + mes - padrao.Month;
            return padrao.AddMonths((int)Math.Floor(distancia / (double)QuantidadeMeses) * QuantidadeMeses);
        }

        /// <param name="lancamentos">Precisa incluir o mês anterior ao primeiro, usado na comparação.</param>
        public static LeituraFluxoCaixa Construir(
            IEnumerable<Lancamento> lancamentos, DateTime primeiroMes, DateTime hoje, decimal metaEconomia)
        {
            var validos = lancamentos
                .Where(x => x.StatusLancamento != EnumStatusLancamento.Cancelado
                    && x.Tipo is EnumTipoLancamento.Receita or EnumTipoLancamento.Despesa)
                .ToLookup(x => new DateTime(x.DataVencimento.Year, x.DataVencimento.Month, 1));
            var mesAtual = new DateTime(hoje.Year, hoje.Month, 1);

            return new(Enumerable.Range(0, QuantidadeMeses)
                .Select(i => primeiroMes.AddMonths(i))
                .Select(mes => LerMes(mes, validos[mes].ToList(), validos[mes.AddMonths(-1)].ToList(), mesAtual, hoje.Date, metaEconomia))
                .ToList());
        }

        private static MesFluxoCaixa LerMes(
            DateTime mes, List<Lancamento> doMes, List<Lancamento> doAnterior, DateTime mesAtual, DateTime hoje, decimal meta)
        {
            var momento = mes < mesAtual ? MomentoMesFluxoCaixa.Passado
                : mes == mesAtual ? MomentoMesFluxoCaixa.Atual
                : MomentoMesFluxoCaixa.Futuro;
            var receitas = LerLado(doMes, EnumTipoLancamento.Receita, hoje);
            var despesas = LerLado(doMes, EnumTipoLancamento.Despesa, hoje);
            var sobra = receitas.Total - despesas.Total;
            var nome = mes.ToString("MMMM", PtBr);

            if (doMes.Count == 0)
            {
                return new(mes.Year, mes.Month, momento, 0m, $"Nenhuma receita ou despesa em {nome}", null, receitas, despesas);
            }

            decimal? sobraAnterior = doAnterior.Count == 0 ? null : doAnterior.Sum(x => x.Tipo == EnumTipoLancamento.Receita ? x.Valor : -x.Valor);
            return new(mes.Year, mes.Month, momento, sobra, Frase(nome, sobra, momento),
                momento == MomentoMesFluxoCaixa.Futuro
                    ? "Conta só o que já está lançado. Novos gastos mudam este valor."
                    : Apoio(mes, sobra, receitas.Total, sobraAnterior, momento, meta),
                receitas, despesas);
        }

        private static string Frase(string mes, decimal sobra, MomentoMesFluxoCaixa momento)
        {
            if (sobra == 0m)
            {
                return $"Em {mes}, receitas e despesas são iguais";
            }

            var verbo = (momento, sobra > 0m) switch
            {
                (MomentoMesFluxoCaixa.Passado, true) => "sobraram",
                (MomentoMesFluxoCaixa.Passado, false) => "faltaram",
                (MomentoMesFluxoCaixa.Atual, true) => "sobram",
                (MomentoMesFluxoCaixa.Atual, false) => "faltam",
                (_, true) => "devem sobrar",
                _ => "devem faltar"
            };
            return $"Em {mes}, {verbo} {Reais(Math.Abs(sobra))}";
        }

        private static string? Apoio(
            DateTime mes, decimal sobra, decimal renda, decimal? sobraAnterior, MomentoMesFluxoCaixa momento, decimal meta)
        {
            var frases = new List<string>();
            var passado = momento == MomentoMesFluxoCaixa.Passado;

            if (sobraAnterior is { } anterior)
            {
                var diferenca = sobra - anterior;
                var nomeAnterior = mes.AddMonths(-1).ToString("MMMM", PtBr);
                frases.Add(diferenca == 0m
                    ? $"O mesmo resultado de {nomeAnterior}."
                    : $"{Reais(Math.Abs(diferenca))} a {(diferenca > 0m ? "mais" : "menos")} que em {nomeAnterior}.");
            }

            if (sobra < 0m)
            {
                frases.Add(passado ? "As despesas passaram das receitas." : "As despesas passam das receitas.");
            }
            else if (sobra > 0m)
            {
                var taxa = sobra / renda * 100m;
                var posicao = taxa > meta ? "acima" : taxa < meta ? "abaixo" : "igual";
                var comparacao = meta <= 0m ? string.Empty
                    : posicao == "igual" ? $", igual à sua meta{(passado ? " atual" : string.Empty)} de {Percentual(meta)}"
                    : $", {posicao} da sua meta{(passado ? " atual" : string.Empty)} de {Percentual(meta)}";
                frases.Add($"É {Percentual(taxa)} da renda{comparacao}.");
            }

            return frases.Count == 0 ? null : string.Join(" ", frases);
        }

        private static LadoFluxoCaixa LerLado(List<Lancamento> doMes, EnumTipoLancamento tipo, DateTime hoje)
        {
            var lancamentos = doMes.Where(x => x.Tipo == tipo).ToList();
            var receita = tipo == EnumTipoLancamento.Receita;
            var total = lancamentos.Sum(x => x.Valor);
            var realizado = lancamentos.Where(x => x.EstaEfetivado).Sum(x => x.Valor);
            var categorias = lancamentos
                .GroupBy(x => x.Categoria?.NomeCategoria is { Length: > 0 } nome ? nome : "Sem categoria")
                .Select(grupo => LerCategoria(grupo.Key, grupo, total, receita, hoje))
                .OrderByDescending(x => x.Total)
                .ThenBy(x => x.Nome)
                .ToList();

            return new(total, Parte(realizado, total), Nota(lancamentos, total, realizado, receita), categorias);
        }

        private static string Nota(List<Lancamento> lancamentos, decimal total, decimal realizado, bool receita)
        {
            if (lancamentos.Count == 0)
            {
                return "Nada lançado neste mês.";
            }

            if (lancamentos.All(x => x.EstaEfetivado))
            {
                return receita ? "Tudo recebido" : "Tudo pago";
            }

            var falta = $"{Reais(total - realizado)} a {(receita ? "receber" : "pagar")}";
            return realizado > 0m ? $"{Reais(realizado)} {(receita ? "recebidos" : "pagos")}, {falta}" : falta;
        }

        private static CategoriaFluxoCaixa LerCategoria(
            string nome, IEnumerable<Lancamento> lancamentos, decimal totalDoLado, bool receita, DateTime hoje)
        {
            var itens = lancamentos
                .OrderBy(x => x.DataVencimento)
                .ThenBy(x => x.Descricao)
                .Select(x => new ItemFluxoCaixa(
                    x.Id, x.Descricao, x.DataVencimento, x.Valor, x.EstaEfetivado,
                    // Mesma regra da tela de Lançamentos: só despesa atrasa.
                    !receita && !x.EstaEfetivado && x.DataVencimento.Date < hoje))
                .ToList();
            var total = itens.Sum(x => x.Valor);
            var parte = Parte(total, totalDoLado);
            var quantidade = itens.Count == 1 ? "1 lançamento" : $"{itens.Count} lançamentos";

            return new(nome, total, parte, $"{Percentual(parte)} das {(receita ? "receitas" : "despesas")}, {quantidade}", itens);
        }

        private static decimal Parte(decimal valor, decimal total)
            => total > 0m ? Math.Round(valor / total * 100m, 1, MidpointRounding.AwayFromZero) : 0m;
    }
}
