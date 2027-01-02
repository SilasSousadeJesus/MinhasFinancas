using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    public record ResumoContasCartoes(
        decimal SaldoContas,
        decimal TotalInvestido,
        decimal FaturasEmAberto,
        IReadOnlyList<ContaComUso> Contas,
        IReadOnlyList<CartaoComFaturas> Cartoes);

    public record ContaComUso(Conta Conta, int QuantidadeLancamentos);

    /// <param name="Faturas">Faturas com compras pendentes, da mais antiga para a mais nova. Vazia no débito.</param>
    public record CartaoComFaturas(Cartao Cartao, int QuantidadeLancamentos, IReadOnlyList<FaturaCartao> Faturas);

    /// <param name="Fechada">Não recebe mais compras e pode ser paga.</param>
    public record FaturaCartao(
        DateTime DataVencimento,
        decimal Valor,
        bool Atrasada,
        bool Fechada,
        IReadOnlyList<Guid> LancamentoIds);
}
