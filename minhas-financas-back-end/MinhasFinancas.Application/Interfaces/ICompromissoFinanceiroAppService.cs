using MinhasFinancas.Application.DTOs.CompromissoFinanceiro;
using MinhasFinancas.Application.Interfaces.baseInterface;

namespace MinhasFinancas.Application.Interfaces
{
    public interface ICompromissoFinanceiroAppService : IAppService<SalvarCompromissoFinanceiroDTO, SalvarCompromissoFinanceiroDTO>
    {
        Task<RetornoGenerico> ConcluirAsync(string usuarioId, Guid compromissoId, DateTime? data = null);
        Task<RetornoGenerico> CancelarAsync(string usuarioId, Guid compromissoId, DateTime? data = null);
        Task<RetornoGenerico> RetomarAsync(string usuarioId, Guid compromissoId);
        Task<RetornoGenerico> RestaurarAsync(string usuarioId, Guid compromissoId);
        Task<RetornoGenerico> ExcluirAsync(string usuarioId, Guid compromissoId);
    }
}
