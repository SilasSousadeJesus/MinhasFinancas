using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;

namespace MinhasFinancas.Application.Services
{
    public class FluxoCaixaAppService(
        ILancamentoRepository lancamentoRepository,
        IPerfilFinanceiroRepository perfilFinanceiroRepository,
        TimeProvider relogio) : IFluxoCaixaAppService
    {
        public async Task<RetornoGenerico> BuscarMesesAsync(string usuarioId, int? ano, int? mes)
        {
            try
            {
                var hoje = relogio.GetLocalNow().DateTime.Date;
                var anoEscolhido = ano ?? hoje.Year;
                var mesEscolhido = mes ?? hoje.Month;

                if (mesEscolhido is < 1 or > 12 || anoEscolhido is < 2000 or > 2100)
                {
                    return new RetornoGenerico(false, "Mês fora do intervalo permitido.", "Informe um mês válido.", HttpStatusCode.BadRequest);
                }

                var primeiroMes = ConstrutorLeituraFluxoCaixa.PrimeiroMes(hoje, anoEscolhido, mesEscolhido);
                var lancamentos = await lancamentoRepository.BuscarPorPeriodoVencimentoAsync(
                    usuarioId,
                    primeiroMes.AddMonths(-1),
                    primeiroMes.AddMonths(ConstrutorLeituraFluxoCaixa.QuantidadeMeses).AddDays(-1));
                var perfil = await perfilFinanceiroRepository.BuscarPorUsuarioLeituraAsync(usuarioId);
                var meta = perfil?.Configuracoes
                    .Where(x => x.DataFimVigencia == null)
                    .OrderByDescending(x => x.DataInicioVigencia)
                    .ThenByDescending(x => x.DataCriacao)
                    .FirstOrDefault()?.PercentualEconomiaMensalDesejado ?? 0m;

                return new RetornoGenerico(
                    true, "Fluxo de caixa calculado", "Fluxo de caixa calculado", HttpStatusCode.OK,
                    ConstrutorLeituraFluxoCaixa.Construir(lancamentos, primeiroMes, hoje, meta));
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(
                    false, FalhaInterna.Registrar(ex), "Não foi possível carregar o fluxo de caixa.", HttpStatusCode.InternalServerError);
            }
        }
    }
}
