using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;

namespace MinhasFinancas.Application.Services
{
    public class ContasCartoesAppService(
        ILancamentoRepository lancamentoRepository,
        IContaRepository contaRepository,
        ICartaoRepository cartaoRepository,
        IContasCartoesService contasCartoesService,
        TimeProvider relogio) : IContasCartoesAppService
    {
        public async Task<RetornoGenerico> BuscarResumoAsync(string usuarioId)
        {
            try
            {
                var resumo = contasCartoesService.Resumir(
                    await lancamentoRepository.BuscarTodosOsElementosAsync(usuarioId),
                    await contaRepository.BuscarTodosOsElementosAsync(usuarioId),
                    await cartaoRepository.BuscarTodosOsElementosAsync(usuarioId),
                    relogio.GetLocalNow().DateTime);

                return new RetornoGenerico(true, "Resumo calculado", "Resumo calculado", HttpStatusCode.OK, resumo);
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(
                    false, FalhaInterna.Registrar(ex), "Não foi possível carregar suas contas e cartões.", HttpStatusCode.InternalServerError);
            }
        }
    }
}
