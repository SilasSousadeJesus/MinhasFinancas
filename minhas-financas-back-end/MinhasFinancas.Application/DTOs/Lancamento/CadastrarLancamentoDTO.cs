using MinhasFinancas.CrossCutting.Util.Enum;

namespace MinhasFinancas.Application.DTOs.Lancamento
{
    public class CadastrarLancamentoDTO
    {
        public decimal Valor { get; set; } = decimal.Zero;
        public string Descricao { get; set; } = string.Empty;
        public string Observacao { get; set; } = string.Empty;
        public DateTime DataVencimento { get; set; }
        public DateTime DataLancamento { get; set; }
        public DateTime? DataEfetivacao { get; set; }

        private EnumStatusLancamento? _statusLancamento;
        private EnumTipoFrequenciaLancamento? _frequenciaLancamento;
        private EnumTipoLancamento? _tipo;

        internal bool PossuiClassificacaoInicial =>
            _statusLancamento.HasValue && _frequenciaLancamento.HasValue && _tipo.HasValue;

        public EnumStatusLancamento StatusLancamento
        {
            get => _statusLancamento ?? EnumStatusLancamento.Pendente;
            set => _statusLancamento = value;
        }
        public EnumTipoFrequenciaLancamento FrequenciaLancamento
        {
            get => _frequenciaLancamento ?? EnumTipoFrequenciaLancamento.Pontual;
            set => _frequenciaLancamento = value;
        }
        public int? QuantidadeParcelas { get; set; }
        public int? NumeroDiaUtil { get; set; }
        public EnumTipoLancamento Tipo
        {
            get => _tipo.GetValueOrDefault();
            set => _tipo = value;
        }
        public EnumVinculoLancamento Vinculo { get; set; }
        public Guid? ContaId { get; set; } = Guid.Empty;
        public Guid? CartaoId { get; set; } = Guid.Empty;
        public string? UsuarioId { get; set; }
        public Guid? CategoriaId { get; set; } = Guid.Empty;
        public Guid? SubCategoriaId { get; set; } = Guid.Empty;
    }
}
