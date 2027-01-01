using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    public interface IVisaoMensalService
    {
        VisaoMensalFinanceira Calcular(
            IReadOnlyCollection<Lancamento> lancamentos,
            IReadOnlyCollection<Conta> contas,
            IReadOnlyCollection<Cartao> cartoes,
            DateTime dataReferencia);
    }
}
