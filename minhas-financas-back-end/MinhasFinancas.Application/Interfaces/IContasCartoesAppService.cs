namespace MinhasFinancas.Application.Interfaces
{
    public interface IContasCartoesAppService
    {
        Task<RetornoGenerico> BuscarResumoAsync(string usuarioId);
    }
}
