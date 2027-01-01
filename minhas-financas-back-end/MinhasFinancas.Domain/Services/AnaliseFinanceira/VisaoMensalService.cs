using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>
    /// Parte do saldo atual das contas. Para a frente, soma o que está pendente. Para trás, desconta o que foi efetivado.
    /// </summary>
    public class VisaoMensalService : IVisaoMensalService
    {
        private const int DiasDeContasProximas = 7;

        public VisaoMensalFinanceira Calcular(
            IReadOnlyCollection<Lancamento> lancamentos,
            IReadOnlyCollection<Conta> contas,
            IReadOnlyCollection<Cartao> cartoes,
            DateTime dataReferencia)
        {
            var hoje = dataReferencia.Date;
            var inicio = new DateTime(hoje.Year, hoje.Month, 1);
            var fim = inicio.AddMonths(1).AddDays(-1);
            var saldoHoje = contas.Sum(x => x.Saldo);
            var nomesCartoes = cartoes.ToDictionary(x => x.Id, x => x.NomeCartao);

            var validos = lancamentos.Where(x => x.StatusLancamento != EnumStatusLancamento.Cancelado).ToList();
            var movimentaSaldo = validos.Where(x => x.Tipo is EnumTipoLancamento.Receita or EnumTipoLancamento.Despesa).ToList();

            var realizados = movimentaSaldo
                .Where(x => x.EstaEfetivado && x.DataEfetivacao.HasValue
                    && x.DataEfetivacao.Value.Date >= inicio && x.DataEfetivacao.Value.Date <= hoje)
                .ToLookup(x => x.DataEfetivacao!.Value.Date);

            // Despesa atrasada continua devida. Receita atrasada fica fora, porque não há garantia de que entre.
            var previstos = movimentaSaldo
                .Where(x => x.StatusLancamento == EnumStatusLancamento.Pendente
                    && x.DataVencimento.Date <= fim
                    && (x.DataVencimento.Date >= hoje || x.Tipo == EnumTipoLancamento.Despesa))
                .ToList();
            var previstosPorDia = previstos.ToLookup(x => DiaPrevisto(x, hoje, fim));

            var dias = new List<SaldoDoDia>();
            var saldo = saldoHoje - realizados.SelectMany(x => x).Sum(ValorComSinal);

            for (var dia = inicio; dia <= fim; dia = dia.AddDays(1))
            {
                var movimentos = (dia <= hoje ? realizados[dia] : previstosPorDia[dia]).ToList();
                saldo += movimentos.Sum(ValorComSinal);
                dias.Add(new SaldoDoDia(dia, saldo, dia > hoje, AgruparMovimentos(movimentos, nomesCartoes)));
            }

            var saldoFinal = saldoHoje + previstos.Sum(ValorComSinal);
            var maisBaixo = dias.Where(x => x.Data >= hoje).MinBy(x => x.Saldo)!;
            var pontoMaisBaixo = saldoFinal < maisBaixo.Saldo
                ? new PontoMaisBaixoDoMes(fim, saldoFinal)
                : new PontoMaisBaixoDoMes(maisBaixo.Data, maisBaixo.Saldo);

            var doMes = validos.Where(x => x.DataVencimento.Date >= inicio && x.DataVencimento.Date <= fim).ToList();

            return new VisaoMensalFinanceira(
                hoje,
                contas.Count > 0,
                lancamentos.Count > 0,
                saldoHoje,
                saldoFinal,
                pontoMaisBaixo,
                dias,
                Resumir(doMes, EnumTipoLancamento.Receita),
                Resumir(doMes, EnumTipoLancamento.Despesa),
                ResumirInvestimentos(doMes),
                doMes
                    .Where(x => x.Tipo == EnumTipoLancamento.Despesa && x.EstaEfetivado)
                    .GroupBy(x => x.Categoria?.NomeCategoria ?? "Sem categoria")
                    .Select(x => new DespesaPagaPorCategoria(x.Key, x.Sum(y => y.Valor)))
                    .OrderByDescending(x => x.Valor)
                    .ToList(),
                ListarContasAPagar(movimentaSaldo, nomesCartoes, hoje));
        }

        private static decimal ValorComSinal(Lancamento lancamento) =>
            lancamento.Tipo == EnumTipoLancamento.Receita ? lancamento.Valor : -lancamento.Valor;

        // O que está atrasado ou vence hoje entra amanhã. No último dia do mês, só altera o saldo final.
        private static DateTime DiaPrevisto(Lancamento lancamento, DateTime hoje, DateTime fim)
        {
            var vencimento = lancamento.DataVencimento.Date;
            var amanha = hoje.AddDays(1);
            var dia = vencimento > amanha ? vencimento : amanha;
            return dia > fim ? fim : dia;
        }

        private static ResumoDoMes Resumir(IEnumerable<Lancamento> lancamentos, EnumTipoLancamento tipo)
        {
            var doTipo = lancamentos.Where(x => x.Tipo == tipo).ToList();
            var realizado = doTipo.Where(x => x.EstaEfetivado).Sum(x => x.Valor);
            var total = doTipo.Sum(x => x.Valor);
            return new ResumoDoMes(total, realizado, total - realizado);
        }

        // O aporte entra no saldo investido ao ser registrado e permanece com status pendente.
        private static ResumoDoMes ResumirInvestimentos(IEnumerable<Lancamento> lancamentos)
        {
            var total = lancamentos.Where(x => x.Tipo == EnumTipoLancamento.InvestimentoDeposito).Sum(x => x.Valor);
            return new ResumoDoMes(total, total, 0);
        }

        private static List<MovimentoDoDia> AgruparMovimentos(
            IEnumerable<Lancamento> lancamentos, IReadOnlyDictionary<Guid, string> cartoes) =>
            lancamentos
                .GroupBy(x => ChaveDeAgrupamento(x, null))
                .Select(x => new MovimentoDoDia(Descrever(x.First(), cartoes), x.Sum(ValorComSinal)))
                .OrderByDescending(x => Math.Abs(x.Valor))
                .ToList();

        private static List<ContaAPagar> ListarContasAPagar(
            IEnumerable<Lancamento> lancamentos, IReadOnlyDictionary<Guid, string> cartoes, DateTime hoje) =>
            lancamentos
                .Where(x => x.Tipo == EnumTipoLancamento.Despesa
                    && x.StatusLancamento == EnumStatusLancamento.Pendente
                    && x.DataVencimento.Date <= hoje.AddDays(DiasDeContasProximas))
                .GroupBy(x => ChaveDeAgrupamento(x, x.DataVencimento.Date))
                .Select(x => new ContaAPagar(
                    x.Select(y => y.Id).ToList(),
                    Descrever(x.First(), cartoes),
                    x.First().DataVencimento.Date,
                    x.Sum(y => y.Valor),
                    x.First().DataVencimento.Date < hoje,
                    x.First().ContaId))
                .OrderBy(x => x.DataVencimento)
                .ThenByDescending(x => x.Valor)
                .ToList();

        private static (Guid Id, DateTime? Vencimento) ChaveDeAgrupamento(Lancamento lancamento, DateTime? vencimento) =>
            EhCompraNoCartao(lancamento) ? (lancamento.CartaoId!.Value, vencimento) : (lancamento.Id, null);

        private static bool EhCompraNoCartao(Lancamento lancamento) =>
            lancamento.Tipo == EnumTipoLancamento.Despesa && lancamento.CartaoId.HasValue;

        private static string Descrever(Lancamento lancamento, IReadOnlyDictionary<Guid, string> cartoes) =>
            !EhCompraNoCartao(lancamento) ? lancamento.Descricao
            : cartoes.TryGetValue(lancamento.CartaoId!.Value, out var nome) && !string.IsNullOrWhiteSpace(nome) ? $"Cartão {nome}"
            : "Cartão";
    }
}
