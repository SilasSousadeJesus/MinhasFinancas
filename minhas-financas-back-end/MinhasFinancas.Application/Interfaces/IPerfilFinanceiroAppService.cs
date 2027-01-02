using MinhasFinancas.Application.DTOs.PerfilFinanceiro;

namespace MinhasFinancas.Application.Interfaces
{
    public interface IPerfilFinanceiroAppService
    {
        Task<RetornoGenerico> BuscarVisaoGeralAsync(string usuarioId);
        Task<RetornoGenerico> SalvarConfiguracaoAsync(string usuarioId, SalvarPerfilFinanceiroDTO configuracaoDTO);

        /// <summary>Mostra como as metas e os limites ficariam, sem gravar nada.</summary>
        Task<RetornoGenerico> SimularConfiguracaoAsync(string usuarioId, SalvarPerfilFinanceiroDTO configuracaoDTO);
    }
}
