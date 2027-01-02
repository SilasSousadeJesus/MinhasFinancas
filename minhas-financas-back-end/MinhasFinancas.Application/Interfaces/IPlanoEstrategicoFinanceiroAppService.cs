using MinhasFinancas.Application.DTOs.PlanoEstrategicoFinanceiro;

namespace MinhasFinancas.Application.Interfaces
{
    public interface IPlanoEstrategicoFinanceiroAppService
    {
        /// <summary>Plano vigente, comparação com a sobra do mês e o que mudou. Sem plano, responde com sucesso e plano nulo.</summary>
        Task<RetornoGenerico> BuscarVisaoGeralAsync(string usuarioId);
        /// <summary>Calcula quanto guardar por mês, sem gravar.</summary>
        RetornoGenerico SimularObjetivo(SimularObjetivoPlanoDTO dto);
        Task<RetornoGenerico> BuscarTodosAsync(string usuarioId);
        Task<RetornoGenerico> BuscarVigenteAsync(string usuarioId);
        Task<RetornoGenerico> BuscarUmAsync(string usuarioId, Guid planoId);
        Task<RetornoGenerico> CadastrarAsync(string usuarioId, SalvarPlanoEstrategicoFinanceiroDTO dto);
        Task<RetornoGenerico> AtualizarVersaoAsync(string usuarioId, Guid planoId, SalvarPlanoEstrategicoFinanceiroDTO dto);
        Task<RetornoGenerico> InativarAsync(string usuarioId, Guid planoId);
    }
}
