using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Infra.Data.Interfaces
{
    public interface ILancamentoRepository : IRepository<Lancamento>
    {
        Task<List<Lancamento>> BuscarLancamentosPorCategoriaAsync(string usuarioId);
        Task<List<Lancamento>> BuscarPorPeriodoVencimentoAsync(string usuarioId, DateTime dataInicial, DateTime dataFinal);
        Task<List<Lancamento>> BuscarPorGrupoParcelamentoAsync(string usuarioId, Guid grupoParcelamentoId);
        Task CadastrarElementosAsync(List<Lancamento> elementos);
        Task EditarElementosAsync(List<Lancamento> elementos);
        Task<List<Lancamento>> BuscarPorIdsAsync(string usuarioId, IReadOnlyCollection<Guid> ids);

        // Gravam o lançamento e o saldo das contas afetadas na mesma transação.
        Task CadastrarComSaldoAsync(List<Lancamento> elementos);
        Task EditarComSaldoAsync(IReadOnlyList<(Lancamento Anterior, Lancamento Atual)> alteracoes);
        Task DeletarComSaldoAsync(Lancamento elemento);
    }
}
