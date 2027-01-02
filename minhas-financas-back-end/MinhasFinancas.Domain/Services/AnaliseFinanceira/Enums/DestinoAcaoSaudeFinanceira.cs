namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Enums
{
    /// <summary>Onde a pessoa resolve a ação sugerida. A tela decide a rota e o texto do link.</summary>
    public enum DestinoAcaoSaudeFinanceira
    {
        Lancamentos = 0,
        LancamentosAtrasados = 1,
        FluxoDeCaixa = 2,
        Patrimonio = 3,
        PerfilFinanceiro = 4,
        PlanoEstrategico = 5
    }
}
