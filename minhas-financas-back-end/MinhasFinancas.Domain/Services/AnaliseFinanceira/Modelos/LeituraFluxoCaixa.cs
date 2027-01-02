namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    public enum MomentoMesFluxoCaixa
    {
        Passado = 1,
        Atual = 2,
        Futuro = 3
    }

    public sealed record LeituraFluxoCaixa(IReadOnlyList<MesFluxoCaixa> Meses);

    /// <param name="Apoio">Comparação com o mês anterior e com a meta do perfil, ou o aviso de mês futuro.</param>
    public sealed record MesFluxoCaixa(
        int Ano,
        int Mes,
        MomentoMesFluxoCaixa Momento,
        decimal Sobra,
        string Frase,
        string? Apoio,
        LadoFluxoCaixa Receitas,
        LadoFluxoCaixa Despesas);

    /// <param name="ParteRealizada">Percentual do total já pago ou recebido.</param>
    public sealed record LadoFluxoCaixa(
        decimal Total,
        decimal ParteRealizada,
        string Nota,
        IReadOnlyList<CategoriaFluxoCaixa> Categorias);

    public sealed record CategoriaFluxoCaixa(
        string Nome,
        decimal Total,
        decimal Parte,
        string Detalhe,
        IReadOnlyList<ItemFluxoCaixa> Itens);

    public sealed record ItemFluxoCaixa(
        Guid Id,
        string Descricao,
        DateTime DataVencimento,
        decimal Valor,
        bool Realizado,
        bool Atrasado);
}
