namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    /// <summary>Compara o que os objetivos pedem por mês com o que sobra no mês.</summary>
    /// <param name="Mes">Nome do mês usado na comparação.</param>
    /// <param name="PedePorMes">Soma do que falta guardar por mês nos objetivos com valor e prazo.</param>
    /// <param name="SobraDoMes">Nula quando não há renda registrada no mês.</param>
    /// <param name="Objetivos">Primeiro os abertos, por prioridade e prazo. Depois, os encerrados.</param>
    public record LeituraPlanoEstrategico(
        string Frase,
        string Apoio,
        string Mes,
        decimal PedePorMes,
        decimal? SobraDoMes,
        IReadOnlyList<LeituraObjetivoPlano> Objetivos);

    /// <param name="Percentual">Parte do valor já alcançada, de 0 a 100. Nula quando não há valor definido.</param>
    /// <param name="ValorPorMes">Quanto guardar por mês para chegar no prazo. Nulo quando não dá para calcular.</param>
    /// <param name="Prazo">Mês e ano por extenso.</param>
    public record LeituraObjetivoPlano(
        Guid Id,
        SituacaoObjetivoPlano Situacao,
        decimal? Percentual,
        decimal? ValorPorMes,
        string? Prazo,
        string? Aviso);

    /// <summary>Como um objetivo ficaria com os valores informados.</summary>
    public record PreviaObjetivoPlano(decimal? ValorPorMes, string? Frase);

    public enum SituacaoObjetivoPlano
    {
        Aberto = 1,
        ValorAtingido = 2,
        PrazoVencido = 3,
        Concluido = 4,
        Cancelado = 5
    }
}
