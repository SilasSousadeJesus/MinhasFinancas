namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    public record VisaoMensalFinanceira(
        DateTime Hoje,
        bool PossuiContas,
        bool PossuiLancamentos,
        decimal SaldoHoje,
        decimal SaldoPrevistoFimDoMes,
        PontoMaisBaixoDoMes PontoMaisBaixo,
        List<SaldoDoDia> Dias,
        ResumoDoMes Receitas,
        ResumoDoMes Despesas,
        ResumoDoMes Investimentos,
        List<DespesaPagaPorCategoria> DespesasPagasPorCategoria,
        List<ContaAPagar> ContasAPagar);

    public record PontoMaisBaixoDoMes(DateTime Data, decimal Saldo);

    public record SaldoDoDia(DateTime Data, decimal Saldo, bool Previsto, List<MovimentoDoDia> Movimentos);

    // Valor positivo entra, negativo sai.
    public record MovimentoDoDia(string Descricao, decimal Valor);

    public record ResumoDoMes(decimal Total, decimal Realizado, decimal Previsto);

    public record DespesaPagaPorCategoria(string Nome, decimal Valor);

    // Compras do mesmo cartão com o mesmo vencimento formam uma única conta a pagar.
    public record ContaAPagar(
        List<Guid> LancamentoIds,
        string Descricao,
        DateTime DataVencimento,
        decimal Valor,
        bool Atrasada,
        Guid? ContaId);
}
