using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>
    /// Calcula o item "Dinheiro em conta" do Patrimônio pelos saldos das contas.
    /// Sem contas cadastradas, vale o valor informado pela pessoa.
    /// </summary>
    public class DinheiroNasContas(IReadOnlyCollection<Conta> contas, IEnumerable<Lancamento> lancamentos)
    {
        private readonly decimal _saldoAtual = contas.Sum(x => x.Saldo);
        private readonly List<(DateTime Data, decimal Valor)> _movimentos = ListarMovimentos(contas, lancamentos);

        public bool Disponivel => contas.Count > 0;

        /// <summary>O item criado no cadastro. Outros itens do mesmo tipo continuam manuais.</summary>
        public static BemPatrimonial? Localizar(IEnumerable<BemPatrimonial> bens) =>
            bens.Where(x => x.Ativo && x.Tipo == EnumBemPatrimonial.DinheiroEmConta).OrderBy(x => x.DataCadastro).FirstOrDefault();

        /// <summary>Saldo no fim do dia: o saldo atual sem os movimentos registrados depois dele.</summary>
        public decimal SaldoEm(DateTime data) =>
            _saldoAtual - _movimentos.Where(x => x.Data > data.Date).Sum(x => x.Valor);

        /// <summary>Troca o valor guardado no item pela soma dos saldos. Não altera os objetos recebidos.</summary>
        public List<BemPatrimonial> Aplicar(IReadOnlyCollection<BemPatrimonial> bens, DateTime data, DateTime hoje)
        {
            if (!Disponivel)
                return [.. bens];

            var item = Localizar(bens);
            return
            [
                new BemPatrimonial
                {
                    Id = item?.Id ?? Guid.Empty,
                    NomeBemPatrimonial = item?.NomeBemPatrimonial ?? "Dinheiro em conta",
                    Descricao = item?.Descricao ?? string.Empty,
                    Tipo = EnumBemPatrimonial.DinheiroEmConta,
                    UsuarioId = item?.UsuarioId,
                    DataCadastro = item?.DataCadastro ?? hoje,
                    DataAquisicao = item?.DataAquisicao,
                    Permanencia = true,
                    DataPermanencia =
                    [
                        new PermanenciaBemMaterial { DataPermanencia = data, Valor = data.Date < hoje.Date ? SaldoEm(data) : _saldoAtual }
                    ]
                },
                .. bens.Where(x => x != item)
            ];
        }

        private static List<(DateTime, decimal)> ListarMovimentos(IReadOnlyCollection<Conta> contas, IEnumerable<Lancamento> lancamentos)
        {
            var ids = contas.Select(x => x.Id).ToHashSet();
            var movimentos = new List<(DateTime, decimal)>();

            foreach (var lancamento in lancamentos)
            {
                var (conta, valor) = lancamento.Tipo switch
                {
                    EnumTipoLancamento.Deposito => (lancamento.ContaId, lancamento.Valor),
                    EnumTipoLancamento.Saque => (lancamento.ContaId, -lancamento.Valor),
                    _ => (lancamento.ContaSaldoAplicadaId, lancamento.ValorSaldoAplicado ?? 0m)
                };

                if (valor != 0m && conta.HasValue && ids.Contains(conta.Value))
                    movimentos.Add(((lancamento.DataEfetivacao ?? lancamento.DataLancamento).Date, valor));
            }

            return movimentos;
        }
    }
}
