namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    /// <summary>Metas e limites do perfil comparados com a situação do mês.</summary>
    /// <param name="Definidos">Quantas metas e limites têm valor.</param>
    /// <param name="EmDia">Quantos dos definidos estão cumpridos.</param>
    public record LeituraPerfilFinanceiro(
        int Definidos,
        int EmDia,
        IReadOnlyList<ItemPerfilFinanceiro> Itens);

    /// <param name="Alvo">Meta ou limite, na unidade do item: percentual, meses ou reais. Zero quando não há.</param>
    /// <param name="Resumo">Meta ou limite por extenso.</param>
    /// <param name="Detalhe">O que a meta ou o limite representa em reais.</param>
    /// <param name="Hoje">Situação atual por extenso. Nula quando não dá para calcular.</param>
    /// <param name="Barra">Situação atual, de 0 a 100. Nula quando não há o que desenhar.</param>
    /// <param name="Marcador">Posição da meta ou do limite na barra. Nula quando fica no fim dela.</param>
    public record ItemPerfilFinanceiro(
        CodigoItemPerfilFinanceiro Codigo,
        decimal Alvo,
        string Resumo,
        string Detalhe,
        string? Hoje,
        string Frase,
        SituacaoItemPerfilFinanceiro Situacao,
        string Rotulo,
        decimal? Barra,
        decimal? Marcador);

    public enum CodigoItemPerfilFinanceiro
    {
        Economia = 1,
        Reserva = 2,
        Patrimonio = 3,
        Gastos = 4,
        Dividas = 5
    }

    public enum SituacaoItemPerfilFinanceiro
    {
        EmDia = 1,
        EmAndamento = 2,
        Fora = 3,
        SemAlvo = 4,
        SemDados = 5
    }
}
