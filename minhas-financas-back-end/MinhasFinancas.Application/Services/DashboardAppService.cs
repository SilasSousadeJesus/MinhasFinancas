using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.DashBoard;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;

namespace MinhasFinancas.Application.Services
{
    public class DashboardAppService : IDashboardAppService
    {
        private readonly IUsuarioAppService _usuarioAppService;
        private readonly ILancamentoRepository _lancamentoRepository;
        private readonly IAnaliseFinanceiraAppService _analiseFinanceiraAppService;
        private readonly IContaRepository _contaRepository;
        private readonly ICartaoRepository _cartaoRepository;
        private readonly IVisaoMensalService _visaoMensalService;
        private readonly TimeProvider _relogio;

        public DashboardAppService(
            IUsuarioAppService usuarioAppService,
            ILancamentoRepository lancamentoRepository,
            IAnaliseFinanceiraAppService analiseFinanceiraAppService,
            IContaRepository contaRepository,
            ICartaoRepository cartaoRepository,
            IVisaoMensalService visaoMensalService,
            TimeProvider relogio)
        {
            _usuarioAppService = usuarioAppService;
            _lancamentoRepository = lancamentoRepository;
            _analiseFinanceiraAppService = analiseFinanceiraAppService;
            _contaRepository = contaRepository;
            _cartaoRepository = cartaoRepository;
            _visaoMensalService = visaoMensalService;
            _relogio = relogio;
        }

        public async Task<RetornoGenerico> BuscarInformacoesDashboard(string usuarioId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var listaLancamentos = await _lancamentoRepository.BuscarTodosOsElementosAsync(usuarioId);
                var indicadoresFinanceiros = await _analiseFinanceiraAppService.BuscarPainelIndicadoresInternoAsync(usuarioId);

                var dashboard = new Dashboard(listaLancamentos, indicadoresFinanceiros)
                {
                    VisaoMensal = _visaoMensalService.Calcular(
                        listaLancamentos,
                        await _contaRepository.BuscarTodosOsElementosAsync(usuarioId),
                        await _cartaoRepository.BuscarTodosOsElementosAsync(usuarioId),
                        _relogio.GetLocalNow().DateTime)
                };

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Dashboard construido com sucesso";
                retorno.MensagemUsuario = "Dashboard construido com sucesso";
                retorno.Dados = dashboard;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel encontrar o dashboard";
                retorno.Dados = null;
                return retorno;
            }
        }
    }
}
