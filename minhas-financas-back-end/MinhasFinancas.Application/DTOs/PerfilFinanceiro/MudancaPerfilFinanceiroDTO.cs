namespace MinhasFinancas.Application.DTOs.PerfilFinanceiro
{
    /// <param name="Data">Momento da mudança, em UTC.</param>
    /// <param name="Textos">O que mudou em relação à versão anterior.</param>
    public record MudancaPerfilFinanceiroDTO(Guid Id, DateTime Data, IReadOnlyList<string> Textos);
}
