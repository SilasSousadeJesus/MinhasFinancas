using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    public interface IPatrimonioService
    {
        /// <param name="bens">Inclui os removidos, que contam no histórico até a remoção.</param>
        /// <param name="dividas">Inclui as removidas, que contam no histórico até a remoção.</param>
        LeituraPatrimonio Ler(
            IReadOnlyCollection<BemPatrimonial> bens,
            IReadOnlyCollection<Passivo> dividas,
            DinheiroNasContas dinheiro,
            decimal alvo,
            DateTime dataReferencia);
    }
}
