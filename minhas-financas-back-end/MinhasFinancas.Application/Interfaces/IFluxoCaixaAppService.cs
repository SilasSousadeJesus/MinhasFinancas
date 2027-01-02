namespace MinhasFinancas.Application.Interfaces
{
    public interface IFluxoCaixaAppService
    {
        /// <summary>Devolve 12 meses que incluem o mês pedido. Sem ano e mês, vale o atual.</summary>
        Task<RetornoGenerico> BuscarMesesAsync(string usuarioId, int? ano, int? mes);
    }
}
