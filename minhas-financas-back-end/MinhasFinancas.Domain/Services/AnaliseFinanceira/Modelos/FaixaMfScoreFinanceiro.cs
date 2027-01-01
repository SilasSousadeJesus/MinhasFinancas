namespace MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos
{
    // Limites da classificação atual e distância até a próxima, para a interface apresentar sem recalcular.
    public class FaixaMfScoreFinanceiro
    {
        public int Inicio { get; set; }
        public int Fim { get; set; }
        public string? ProximaClassificacao { get; set; }
        public int? PontosParaProxima { get; set; }
    }
}
