using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Infra.Data.Interfaces
{
    public interface IContaRepository : IRepository<Conta>
    {
        Task<int> ContarLancamentosAsync(string usuarioId, Guid contaId);
    }
}
