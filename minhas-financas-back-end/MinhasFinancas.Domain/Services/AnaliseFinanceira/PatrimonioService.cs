using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    public class PatrimonioService : IPatrimonioService
    {
        private const int MesesDoGrafico = 12;
        private const int MesesDoItem = 6;
        private const int MesesParaConferir = 3;

        public LeituraPatrimonio Ler(
            IReadOnlyCollection<BemPatrimonial> bens,
            IReadOnlyCollection<Passivo> dividas,
            DinheiroNasContas dinheiro,
            decimal alvo,
            DateTime dataReferencia)
        {
            var hoje = dataReferencia.Date;
            var automatico = dinheiro.Disponivel ? DinheiroNasContas.Localizar(bens) : null;

            var tem = bens
                .Where(x => x != automatico)
                .Select(x => new Item(x.Id, x.NomeBemPatrimonial, x.Descricao, (int)x.Tipo, x.Ativo, x.DataCadastro, x.DataAquisicao, null,
                    Ordenar(x.DataPermanencia?.Select(y => new Registro(y.DataPermanencia, y.Valor)))))
                .ToList();
            var deve = dividas
                .Select(x => new Item(x.Id, x.NomePassivo, x.Descricao, (int)x.Tipo, x.Ativo, x.DataCadastro, x.DataInicio, x.DataFim,
                    Ordenar(x.DataPermanencia?.Select(y => new Registro(y.DataPermanencia, y.Valor)))))
                .ToList();

            var itensTem = tem.Where(x => x.Ativo).Select(x => Montar(x, hoje)).ToList();
            var itensDeve = deve.Where(x => x.Ativo).Select(x => Montar(x, hoje)).ToList();

            if (dinheiro.Disponivel)
                itensTem.Add(MontarDinheiro(dinheiro, automatico, hoje));

            itensTem = ComPercentual(itensTem);
            itensDeve = ComPercentual(itensDeve);

            var totalTem = itensTem.Sum(x => x.Valor);
            var totalDeve = itensDeve.Sum(x => x.Valor);
            var liquido = totalTem - totalDeve;
            var meses = MontarMeses(tem, deve, dinheiro, bens.Select(x => x.DataCadastro).Concat(dividas.Select(x => x.DataCadastro)), liquido, hoje);

            return new LeituraPatrimonio(
                totalTem,
                totalDeve,
                liquido,
                meses.Count > 1 ? liquido - meses[^2].Valor : null,
                alvo > 0m
                    ? new MetaPatrimonio(alvo, Math.Round(Math.Clamp(liquido / alvo * 100m, 0m, 100m), 1, MidpointRounding.ToZero), Math.Max(alvo - liquido, 0m))
                    : null,
                meses,
                itensTem,
                itensDeve);
        }

        private static List<ValorMensal> MontarMeses(
            List<Item> tem, List<Item> deve, DinheiroNasContas dinheiro, IEnumerable<DateTime> cadastros, decimal liquidoAtual, DateTime hoje)
        {
            var atual = PrimeiroDia(hoje);
            var inicio = PrimeiroDia(cadastros.DefaultIfEmpty(hoje).Min());
            var limite = atual.AddMonths(1 - MesesDoGrafico);
            var meses = new List<ValorMensal>();

            for (var mes = inicio > limite ? inicio : limite; mes < atual; mes = mes.AddMonths(1))
            {
                var fim = mes.AddMonths(1).AddDays(-1);
                var possuia = tem.Sum(x => x.ValorEm(fim)) + (dinheiro.Disponivel ? dinheiro.SaldoEm(fim) : 0m);
                var devia = deve.Sum(x => x.ValorEm(fim));

                // Meses anteriores ao primeiro valor informado não dizem nada.
                if (meses.Count > 0 || possuia != 0m || devia != 0m)
                    meses.Add(new ValorMensal(mes.Year, mes.Month, possuia - devia));
            }

            meses.Add(new ValorMensal(atual.Year, atual.Month, liquidoAtual));
            return meses;
        }

        private static ItemPatrimonio Montar(Item item, DateTime hoje)
        {
            var valor = item.Registros.Count > 0 ? item.Registros[^1].Valor : 0m;
            var atualizadoEm = item.AtualizadoEm(hoje);
            var mesesParado = MesesCompletos(atualizadoEm, hoje);

            return new ItemPatrimonio(
                item.Id, item.Nome, item.Descricao, item.Tipo, false, valor, 0m,
                atualizadoEm,
                valor != 0m && mesesParado >= MesesParaConferir ? mesesParado : null,
                item.Inicio, item.Fim,
                MontarHistorico(hoje, valor, item.ValorEm));
        }

        private static ItemPatrimonio MontarDinheiro(DinheiroNasContas dinheiro, BemPatrimonial? item, DateTime hoje)
        {
            var valor = dinheiro.SaldoEm(DateTime.MaxValue);
            var inicio = PrimeiroDia(item?.DataCadastro ?? hoje);

            return new ItemPatrimonio(
                item?.Id ?? Guid.Empty, item?.NomeBemPatrimonial ?? "Dinheiro em conta", item?.Descricao ?? string.Empty,
                (int)CrossCutting.Util.Enum.EnumBemPatrimonial.DinheiroEmConta, true, valor, 0m, null, null, null, null,
                MontarHistorico(hoje, valor, x => x < inicio ? 0m : dinheiro.SaldoEm(x)));
        }

        private static List<ValorMensal> MontarHistorico(DateTime hoje, decimal valorAtual, Func<DateTime, decimal> valorEm)
        {
            var atual = PrimeiroDia(hoje);
            return Enumerable.Range(1 - MesesDoItem, MesesDoItem)
                .Select(x => atual.AddMonths(x))
                .Select(x => new ValorMensal(x.Year, x.Month, x == atual ? valorAtual : valorEm(x.AddMonths(1).AddDays(-1))))
                .SkipWhile(x => x.Valor == 0m)
                .ToList();
        }

        private static List<ItemPatrimonio> ComPercentual(List<ItemPatrimonio> itens)
        {
            var total = itens.Sum(x => Math.Max(x.Valor, 0m));
            return itens
                .Select(x => x with { Percentual = total > 0m ? Math.Round(Math.Max(x.Valor, 0m) / total * 100m, 1) : 0m })
                .OrderByDescending(x => x.Valor)
                .ThenBy(x => x.Nome)
                .ToList();
        }

        private static int MesesCompletos(DateTime inicio, DateTime fim)
        {
            var meses = (fim.Year - inicio.Year) * 12 + fim.Month - inicio.Month;
            return inicio.AddMonths(meses) > fim ? meses - 1 : meses;
        }

        private static DateTime PrimeiroDia(DateTime data) => new(data.Year, data.Month, 1);

        private static List<Registro> Ordenar(IEnumerable<Registro>? registros) =>
            [.. (registros ?? []).OrderBy(x => x.Data)];

        private record Registro(DateTime Data, decimal Valor);

        private record Item(
            Guid Id, string Nome, string Descricao, int Tipo, bool Ativo, DateTime Cadastro, DateTime? Inicio, DateTime? Fim, List<Registro> Registros)
        {
            public decimal ValorEm(DateTime dia)
            {
                // Removidos antes desta regra não guardam quando saíram, então ficam fora do histórico.
                if (Registros.Count == 0 || (!Ativo && Registros[^1].Valor != 0m))
                    return 0m;

                var ultimo = Registros.LastOrDefault(x => x.Data.Date <= dia);
                if (ultimo != null)
                    return ultimo.Valor;

                // Sem registro até o dia, mas a pessoa já tinha o item: vale o primeiro valor conhecido.
                return Ativo && Inicio <= dia ? Registros[0].Valor : 0m;
            }

            /// <summary>Dia em que a pessoa informou o valor pela última vez.</summary>
            public DateTime AtualizadoEm(DateTime hoje)
            {
                // A rotina anual repete o último valor à meia-noite de 1º de janeiro. Isso não é uma conferência.
                var informado = Registros
                    .Where((x, i) => i == 0 || x.Valor != Registros[i - 1].Valor || x.Data != new DateTime(x.Data.Year, 1, 1))
                    .Select(x => x.Data.Date)
                    .DefaultIfEmpty(Cadastro.Date)
                    .Max();
                var data = informado > Cadastro.Date ? informado : Cadastro.Date;
                return data > hoje ? hoje : data;
            }
        }
    }
}
