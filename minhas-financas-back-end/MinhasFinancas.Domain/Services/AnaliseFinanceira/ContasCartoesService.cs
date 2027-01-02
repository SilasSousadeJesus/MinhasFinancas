using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    public class ContasCartoesService : IContasCartoesService
    {
        public ResumoContasCartoes Resumir(
            IReadOnlyCollection<Lancamento> lancamentos,
            IReadOnlyCollection<Conta> contas,
            IReadOnlyCollection<Cartao> cartoes,
            DateTime dataReferencia)
        {
            var hoje = dataReferencia.Date;
            var porConta = lancamentos.ToLookup(x => x.ContaId);
            var porCartao = lancamentos.ToLookup(x => x.CartaoId);

            var cartoesComFaturas = cartoes
                .OrderBy(x => x.Tipo)
                .ThenBy(x => x.NomeCartao)
                .Select(x => new CartaoComFaturas(x, porCartao[x.Id].Count(), ListarFaturas(x, porCartao[x.Id], hoje)))
                .ToList();

            return new ResumoContasCartoes(
                contas.Sum(x => x.Saldo),
                contas.Sum(x => x.SaldoInvestimento),
                cartoesComFaturas.SelectMany(x => x.Faturas).Sum(x => x.Valor),
                contas.OrderBy(x => x.NomeConta).Select(x => new ContaComUso(x, porConta[x.Id].Count())).ToList(),
                cartoesComFaturas);
        }

        // Mesmo agrupamento das contas a pagar do Dashboard: compras pendentes do cartão com o mesmo vencimento.
        private static List<FaturaCartao> ListarFaturas(Cartao cartao, IEnumerable<Lancamento> lancamentos, DateTime hoje)
        {
            if (cartao.Tipo != EnumTipoCartao.Credito)
                return [];

            return lancamentos
                .Where(x => x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento == EnumStatusLancamento.Pendente)
                .GroupBy(x => x.DataVencimento.Date)
                .OrderBy(x => x.Key)
                .Select(x => new FaturaCartao(
                    x.Key,
                    x.Sum(y => y.Valor),
                    x.Key < hoje,
                    EstaFechada(cartao, x.Key, hoje),
                    x.Select(y => y.Id).ToList()))
                .ToList();
        }

        // A compra feita no dia do fechamento já entra na fatura seguinte.
        private static bool EstaFechada(Cartao cartao, DateTime vencimento, DateTime hoje)
        {
            if (vencimento <= hoje
                || !int.TryParse(cartao.DiaFechamento, out var diaFechamento) || diaFechamento is < 1 or > 31
                || !int.TryParse(cartao.DiaVencimento, out var diaVencimento) || diaVencimento is < 1 or > 31)
                return true;

            var mes = new DateTime(vencimento.Year, vencimento.Month, 1);
            if (diaVencimento <= diaFechamento)
                mes = mes.AddMonths(-1);

            return hoje >= mes.AddDays(Math.Min(diaFechamento, DateTime.DaysInMonth(mes.Year, mes.Month)) - 1);
        }
    }
}
