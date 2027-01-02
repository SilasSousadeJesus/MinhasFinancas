using MinhasFinancas.Application.DTOs.Patrimonio;

namespace MinhasFinancas.Application.Interfaces
{
    public interface IPatrimonioAppService
    {
        Task<RetornoGenerico> BuscarVisaoGeralAsync(string usuarioId);
        Task<RetornoGenerico> GerarSnapshotAsync(string usuarioId, CadastrarSnapshotPatrimonialDTO snapshotDTO);
        Task<RetornoGenerico> AtualizarValoresAsync(string usuarioId, List<ValorItemPatrimonioDTO> valores);
        Task<RetornoGenerico> RemoverItemAsync(string usuarioId, Guid itemId);
        Task<RetornoGenerico> RestaurarItemAsync(string usuarioId, Guid itemId);
    }
}
