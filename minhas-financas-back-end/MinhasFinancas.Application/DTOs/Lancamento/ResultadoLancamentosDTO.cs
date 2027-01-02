using LancamentoEntidade = MinhasFinancas.Domain.Entities.Lancamento;

namespace MinhasFinancas.Application.DTOs.Lancamento
{
    public class ResultadoLancamentosDTO : ResultadoPaginadoDTO<LancamentoEntidade>
    {
        public TotaisLancamentosDTO Totais { get; set; } = new();
    }

    /// <summary>Somas de todos os lançamentos filtrados, sem os cancelados.</summary>
    public class TotaisLancamentosDTO
    {
        public decimal Receitas { get; set; }
        public decimal Despesas { get; set; }
        public decimal Diferenca => Receitas - Despesas;
    }
}
