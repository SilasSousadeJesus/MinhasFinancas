using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Infra.Data.Interfaces
{
    public interface ICartaoRepository : IRepository<Cartao>
    {
        Task<int> ContarLancamentosAsync(string usuarioId, Guid cartaoId);
    }
}
