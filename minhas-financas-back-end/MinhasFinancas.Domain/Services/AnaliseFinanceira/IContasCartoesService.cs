using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    public interface IContasCartoesService
    {
        ResumoContasCartoes Resumir(
            IReadOnlyCollection<Lancamento> lancamentos,
            IReadOnlyCollection<Conta> contas,
            IReadOnlyCollection<Cartao> cartoes,
            DateTime dataReferencia);
    }
}
