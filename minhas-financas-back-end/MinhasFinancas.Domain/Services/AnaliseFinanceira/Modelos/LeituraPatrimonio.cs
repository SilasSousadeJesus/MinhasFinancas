namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    /// <param name="Variacao">Diferença para o mês anterior. Nula quando não há mês anterior.</param>
    /// <param name="Meses">Patrimônio líquido no fim de cada mês, do mais antigo ao atual. No máximo 12.</param>
    /// <param name="Tem">Bens, do maior para o menor.</param>
    /// <param name="Deve">Dívidas, da maior para a menor.</param>
    public record LeituraPatrimonio(
        decimal TotalTem,
        decimal TotalDeve,
        decimal Liquido,
        decimal? Variacao,
        MetaPatrimonio? Meta,
        IReadOnlyList<ValorMensal> Meses,
        IReadOnlyList<ItemPatrimonio> Tem,
        IReadOnlyList<ItemPatrimonio> Deve);

    public record MetaPatrimonio(decimal Alvo, decimal Percentual, decimal Falta);

    public record ValorMensal(int Ano, int Mes, decimal Valor);

    /// <param name="Automatico">O valor vem dos saldos das contas e não pode ser editado.</param>
    /// <param name="MesesSemAtualizar">Preenchido somente quando o valor precisa ser conferido.</param>
    /// <param name="Percentual">Parte do total do grupo, de 0 a 100.</param>
    public record ItemPatrimonio(
        Guid Id,
        string Nome,
        string Descricao,
        int Tipo,
        bool Automatico,
        decimal Valor,
        decimal Percentual,
        DateTime? AtualizadoEm,
        int? MesesSemAtualizar,
        DateTime? DataInicio,
        DateTime? DataFim,
        IReadOnlyList<ValorMensal> Historico);
}
