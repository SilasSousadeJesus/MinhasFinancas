using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Application.DTOs.PlanoEstrategicoFinanceiro
{
    public class VisaoGeralPlanoEstrategicoDTO
    {
        /// <summary>Nulo quando ainda não há plano.</summary>
        public PlanoEstrategicoFinanceiroDetalheDTO? Plano { get; set; }
        public LeituraPlanoEstrategico? Leitura { get; set; }
        public List<MudancaPlanoEstrategicoDTO> Mudancas { get; set; } = [];
    }

    /// <param name="Data">Momento da última mudança do dia, em UTC.</param>
    /// <param name="Textos">O que mudou em relação ao dia anterior com mudanças.</param>
    public record MudancaPlanoEstrategicoDTO(Guid Id, DateTime Data, IReadOnlyList<string> Textos);

    public record SimularObjetivoPlanoDTO(decimal? ValorAlvo, decimal? ValorAtual, DateTime? DataAlvo);
}
