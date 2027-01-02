using AutoMapper;
using MinhasFinancas.Application.DTOs.Patrimonio;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;

namespace MinhasFinancas.Application.Services
{
    public class PatrimonioAppService : IPatrimonioAppService
    {
        private readonly IUsuarioAppService _usuarioAppService;
        private readonly IPatrimonioRepository _patrimonioRepository;
        private readonly IContaRepository _contaRepository;
        private readonly ILancamentoRepository _lancamentoRepository;
        private readonly IPerfilFinanceiroRepository _perfilFinanceiroRepository;
        private readonly IPatrimonioService _patrimonioService;
        private readonly TimeProvider _relogio;
        private readonly IMapper _mapper;

        public PatrimonioAppService(
            IUsuarioAppService usuarioAppService,
            IPatrimonioRepository patrimonioRepository,
            IContaRepository contaRepository,
            ILancamentoRepository lancamentoRepository,
            IPerfilFinanceiroRepository perfilFinanceiroRepository,
            IPatrimonioService patrimonioService,
            TimeProvider relogio,
            IMapper mapper)
        {
            _usuarioAppService = usuarioAppService;
            _patrimonioRepository = patrimonioRepository;
            _contaRepository = contaRepository;
            _lancamentoRepository = lancamentoRepository;
            _perfilFinanceiroRepository = perfilFinanceiroRepository;
            _patrimonioService = patrimonioService;
            _relogio = relogio;
            _mapper = mapper;
        }

        public async Task<RetornoGenerico> BuscarVisaoGeralAsync(string usuarioId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var validacaoUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!validacaoUsuario.Sucesso)
                {
                    retorno.Sucesso = validacaoUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = validacaoUsuario.MensagemSistema;
                    retorno.MensagemUsuario = validacaoUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var visaoGeral = await MontarVisaoGeralAsync(usuarioId);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Visão patrimonial carregada com sucesso";
                retorno.MensagemUsuario = "Patrimônio carregado com sucesso";
                retorno.Dados = visaoGeral;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível carregar o patrimônio";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> GerarSnapshotAsync(string usuarioId, CadastrarSnapshotPatrimonialDTO snapshotDTO)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var validacaoUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!validacaoUsuario.Sucesso)
                {
                    retorno.Sucesso = validacaoUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = validacaoUsuario.MensagemSistema;
                    retorno.MensagemUsuario = validacaoUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var visaoGeral = await MontarVisaoGeralAsync(usuarioId);
                var snapshot = _mapper.Map<SnapshotPatrimonial>(snapshotDTO);

                snapshot.Id = Guid.NewGuid();
                snapshot.UsuarioId = usuarioId;
                snapshot.TotalAtivos = visaoGeral.Resumo.TotalAtivos;
                snapshot.TotalPassivos = visaoGeral.Resumo.TotalPassivos;
                snapshot.PatrimonioLiquido = visaoGeral.Resumo.PatrimonioLiquido;
                snapshot.DataCriacao = DateTime.Now;

                await _patrimonioRepository.CadastrarSnapshotAsync(snapshot);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Snapshot patrimonial gerado com sucesso";
                retorno.MensagemUsuario = "Snapshot patrimonial gerado com sucesso";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível gerar o snapshot patrimonial";
                retorno.Dados = null;
                return retorno;
            }
        }

        public Task<RetornoGenerico> AtualizarValoresAsync(string usuarioId, List<ValorItemPatrimonioDTO> valores)
        {
            if (valores.Count == 0 || valores.Any(x => x.Valor < 0m) || valores.DistinctBy(x => x.Id).Count() != valores.Count)
            {
                const string mensagem = "Confira os valores informados. Eles não podem ser negativos.";
                return Task.FromResult(new RetornoGenerico(false, mensagem, mensagem, HttpStatusCode.BadRequest));
            }

            return ExecutarAsync(
                () => _patrimonioRepository.RegistrarValoresAsync(usuarioId, valores.ToDictionary(x => x.Id, x => x.Valor), Agora),
                "Valores atualizados.",
                "Não foi possível atualizar os valores. Tente de novo.");
        }

        public Task<RetornoGenerico> RemoverItemAsync(string usuarioId, Guid itemId) =>
            ExecutarAsync(
                () => _patrimonioRepository.RemoverItemAsync(usuarioId, itemId, Agora),
                "Item removido do patrimônio.",
                "Não foi possível remover o item. Tente de novo.");

        public Task<RetornoGenerico> RestaurarItemAsync(string usuarioId, Guid itemId) =>
            ExecutarAsync(
                () => _patrimonioRepository.RestaurarItemAsync(usuarioId, itemId),
                "Item de volta ao patrimônio.",
                "Não foi possível desfazer a remoção. Tente de novo.");

        private DateTime Agora => _relogio.GetLocalNow().DateTime;

        private static async Task<RetornoGenerico> ExecutarAsync(Func<Task<bool>> operacao, string sucesso, string falha)
        {
            try
            {
                const string naoEncontrado = "Este item mudou em outra tela. Atualize a página e tente de novo.";
                return await operacao()
                    ? new RetornoGenerico(true, sucesso, sucesso, HttpStatusCode.OK)
                    : new RetornoGenerico(false, naoEncontrado, naoEncontrado, HttpStatusCode.NotFound);
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(false, FalhaInterna.Registrar(ex), falha, HttpStatusCode.InternalServerError);
            }
        }

        private async Task<VisaoGeralPatrimonioDTO> MontarVisaoGeralAsync(string usuarioId)
        {
            var hoje = Agora.Date;
            var (bens, dividas) = await _patrimonioRepository.BuscarItensAsync(usuarioId);
            var dinheiro = new DinheiroNasContas(
                await _contaRepository.BuscarTodosOsElementosAsync(usuarioId),
                await _lancamentoRepository.BuscarTodosOsElementosAsync(usuarioId));
            var perfil = await _perfilFinanceiroRepository.BuscarPorUsuarioLeituraAsync(usuarioId);
            var alvo = perfil?.Configuracoes
                .Where(x => x.DataFimVigencia == null)
                .OrderByDescending(x => x.DataInicioVigencia)
                .ThenByDescending(x => x.DataCriacao)
                .FirstOrDefault()?.PatrimonioLiquidoAlvo ?? 0m;

            var ativos = dinheiro.Aplicar(bens.Where(x => x.Ativo).ToList(), hoje, hoje);
            var passivos = dividas.Where(x => x.Ativo).ToList();
            var snapshots = await _patrimonioRepository.BuscarSnapshotsAsync(usuarioId);

            var ativosDTO = ativos
                .Select(MapearAtivo)
                .OrderBy(x => x.Nome)
                .ToList();

            var passivosDTO = passivos
                .Select(MapearPassivo)
                .OrderBy(x => x.Nome)
                .ToList();

            var resumo = new ResumoPatrimonialDTO
            {
                QuantidadeAtivos = ativosDTO.Count,
                QuantidadePassivos = passivosDTO.Count,
                TotalAtivos = ativosDTO.Sum(x => x.ValorAtual),
                TotalPassivos = passivosDTO.Sum(x => x.ValorAtual),
            };

            resumo.PatrimonioLiquido = resumo.TotalAtivos - resumo.TotalPassivos;

            return new VisaoGeralPatrimonioDTO
            {
                Leitura = _patrimonioService.Ler(bens, dividas, dinheiro, alvo, hoje),
                Resumo = resumo,
                Ativos = ativosDTO,
                Passivos = passivosDTO,
                Snapshots = snapshots
                    .Select(x => new SnapshotPatrimonialDTO
                    {
                        Id = x.Id,
                        DataReferencia = x.DataReferencia,
                        TotalAtivos = x.TotalAtivos,
                        TotalPassivos = x.TotalPassivos,
                        PatrimonioLiquido = x.PatrimonioLiquido,
                        Observacao = x.Observacao,
                        DataCriacao = x.DataCriacao,
                    })
                    .ToList(),
                Evolucao = snapshots
                    .OrderBy(x => x.DataReferencia)
                    .ThenBy(x => x.DataCriacao)
                    .Select(x => new LinhaEvolucaoPatrimonialDTO
                    {
                        DataReferencia = x.DataReferencia,
                        TotalAtivos = x.TotalAtivos,
                        TotalPassivos = x.TotalPassivos,
                        PatrimonioLiquido = x.PatrimonioLiquido,
                    })
                    .ToList(),
            };
        }

        private static ItemAtivoPatrimonialDTO MapearAtivo(BemPatrimonial ativo)
        {
            var ultimaPermanencia = ativo.DataPermanencia
                ?.OrderByDescending(x => x.DataPermanencia)
                .FirstOrDefault();

            return new ItemAtivoPatrimonialDTO
            {
                Id = ativo.Id,
                Nome = ativo.NomeBemPatrimonial,
                Descricao = ativo.Descricao,
                Tipo = (int)ativo.Tipo,
                ValorAtual = ultimaPermanencia?.Valor ?? decimal.Zero,
                DataReferenciaValor = ultimaPermanencia?.DataPermanencia,
                DataAquisicao = ativo.DataAquisicao,
                Ativo = ativo.Ativo,
            };
        }

        private static ItemPassivoPatrimonialDTO MapearPassivo(Passivo passivo)
        {
            var ultimaPermanencia = passivo.DataPermanencia
                ?.OrderByDescending(x => x.DataPermanencia)
                .FirstOrDefault();

            return new ItemPassivoPatrimonialDTO
            {
                Id = passivo.Id,
                Nome = passivo.NomePassivo,
                Descricao = passivo.Descricao,
                Tipo = (int)passivo.Tipo,
                ValorAtual = ultimaPermanencia?.Valor ?? decimal.Zero,
                DataReferenciaValor = ultimaPermanencia?.DataPermanencia,
                DataInicio = passivo.DataInicio,
                DataFim = passivo.DataFim,
                Ativo = passivo.Ativo,
            };
        }
    }
}
