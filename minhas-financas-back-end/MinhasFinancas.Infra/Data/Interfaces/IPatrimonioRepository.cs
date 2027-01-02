using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Infra.Data.Interfaces
{
    public interface IPatrimonioRepository
    {
        Task<List<SnapshotPatrimonial>> BuscarSnapshotsAsync(string usuarioId);
        Task CadastrarSnapshotAsync(SnapshotPatrimonial snapshot);

        /// <summary>Bens e dívidas da pessoa, inclusive os removidos.</summary>
        Task<(List<BemPatrimonial> Bens, List<Passivo> Dividas)> BuscarItensAsync(string usuarioId);

        /// <summary>Registra os valores de uma vez. Se algum item não for da pessoa, nada muda e devolve falso.</summary>
        Task<bool> RegistrarValoresAsync(string usuarioId, IReadOnlyDictionary<Guid, decimal> valores, DateTime agora);

        /// <summary>Guarda valor zero na data da remoção, para o histórico saber até quando o item existiu.</summary>
        Task<bool> RemoverItemAsync(string usuarioId, Guid itemId, DateTime agora);

        Task<bool> RestaurarItemAsync(string usuarioId, Guid itemId);
    }
}
