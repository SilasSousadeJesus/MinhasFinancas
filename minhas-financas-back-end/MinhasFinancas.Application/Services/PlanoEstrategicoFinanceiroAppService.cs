using System.Net;
using MinhasFinancas.Application.DTOs.PlanoEstrategicoFinanceiro;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Infra.Data.Interfaces;

namespace MinhasFinancas.Application.Services
{
    public class PlanoEstrategicoFinanceiroAppService : IPlanoEstrategicoFinanceiroAppService
    {
        private const decimal ValorMaximo = 999_999_999.99m;

        private readonly IUsuarioAppService _usuarioAppService;
        private readonly IPlanoEstrategicoFinanceiroRepository _repository;
        private readonly IAnaliseFinanceiraAppService _analiseFinanceiraAppService;
        private readonly TimeProvider _relogio;

        public PlanoEstrategicoFinanceiroAppService(
            IUsuarioAppService usuarioAppService,
            IPlanoEstrategicoFinanceiroRepository repository,
            IAnaliseFinanceiraAppService analiseFinanceiraAppService,
            TimeProvider relogio)
        {
            _usuarioAppService = usuarioAppService;
            _repository = repository;
            _analiseFinanceiraAppService = analiseFinanceiraAppService;
            _relogio = relogio;
        }

        public async Task<RetornoGenerico> BuscarVisaoGeralAsync(string usuarioId)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                return await ResponderVisaoGeralAsync(usuarioId, "Plano estratégico carregado com sucesso.");
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível carregar o plano estratégico.");
            }
        }

        public RetornoGenerico SimularObjetivo(SimularObjetivoPlanoDTO dto)
        {
            if (!ValorValido(dto.ValorAlvo) || !ValorValido(dto.ValorAtual))
            {
                return CriarErroNegocio("Informe valores entre zero e R$ 999.999.999,99.");
            }

            var previa = ConstrutorLeituraPlanoEstrategico.Simular(dto.ValorAlvo, dto.ValorAtual, dto.DataAlvo, _relogio.GetLocalNow().Date);
            return new RetornoGenerico(true, "Simulação concluída.", "Simulação concluída.", HttpStatusCode.OK, previa);
        }

        public async Task<RetornoGenerico> BuscarTodosAsync(string usuarioId)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var planos = await _repository.BuscarTodosOsElementosAsync(usuarioId);
                var dados = planos.Select(MapearResumo).ToList();

                return new RetornoGenerico(true, $"{dados.Count} plano(s) encontrado(s).", $"{dados.Count} plano(s) encontrado(s).", HttpStatusCode.OK, dados);
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível listar os planos estratégicos.");
            }
        }

        public async Task<RetornoGenerico> BuscarVigenteAsync(string usuarioId)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var plano = await _repository.BuscarVigenteAsync(usuarioId);
                if (plano == null)
                {
                    return CriarNaoEncontrado("Nenhum plano estratégico vigente foi encontrado.");
                }

                return new RetornoGenerico(true, "Plano estratégico vigente carregado com sucesso.", "Plano estratégico vigente carregado com sucesso.", HttpStatusCode.OK, MapearDetalhe(plano));
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível carregar o plano estratégico vigente.");
            }
        }

        public async Task<RetornoGenerico> BuscarUmAsync(string usuarioId, Guid planoId)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var plano = await _repository.BuscarUmElementoAsync(usuarioId, planoId);
                if (plano == null)
                {
                    return CriarNaoEncontrado("Plano estratégico não encontrado.");
                }

                return new RetornoGenerico(true, "Plano estratégico carregado com sucesso.", "Plano estratégico carregado com sucesso.", HttpStatusCode.OK, MapearDetalhe(plano));
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível carregar o plano estratégico.");
            }
        }

        public async Task<RetornoGenerico> CadastrarAsync(string usuarioId, SalvarPlanoEstrategicoFinanceiroDTO dto)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var validacaoDto = ValidarDto(dto);
                if (validacaoDto != null)
                {
                    return validacaoDto;
                }

                if (dto.Objetivos.Count == 0)
                {
                    return CriarErroNegocio("Informe pelo menos um objetivo estratégico.");
                }

                // Um segundo plano ativo esconderia o primeiro.
                if (await _repository.BuscarVigenteAsync(usuarioId) != null)
                {
                    return CriarErroNegocio("Você já tem um plano. Atualize a página para continuar nele.");
                }

                var plano = CriarPlano(usuarioId, dto, _relogio.GetUtcNow().UtcDateTime, null);

                await _repository.AdicionarAsync(plano);
                await _repository.SalvarAlteracoesAsync();

                return await ResponderVisaoGeralAsync(usuarioId, "Plano estratégico criado com sucesso.");
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível criar o plano estratégico.");
            }
        }

        public async Task<RetornoGenerico> AtualizarVersaoAsync(string usuarioId, Guid planoId, SalvarPlanoEstrategicoFinanceiroDTO dto)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var validacaoDto = ValidarDto(dto);
                if (validacaoDto != null)
                {
                    return validacaoDto;
                }

                var planoAtual = await _repository.BuscarUmElementoGerenciadoAsync(usuarioId, planoId);
                if (planoAtual == null)
                {
                    return CriarNaoEncontrado("Plano estratégico não encontrado.");
                }

                if (!planoAtual.Ativo)
                {
                    return CriarErroNegocio("O plano mudou em outra aba ou aparelho. Atualize a página e tente de novo.");
                }

                var agora = _relogio.GetUtcNow().UtcDateTime;
                var novaVersao = CriarPlano(usuarioId, dto, agora, planoAtual);
                if (HistoricoPlanoEstrategico.Comparar(planoAtual, novaVersao).Count == 0)
                {
                    return await ResponderVisaoGeralAsync(usuarioId, "Nenhuma alteração foi identificada.");
                }

                planoAtual.Ativo = false;
                planoAtual.DataFimVigencia = agora;
                planoAtual.DataAtualizacao = agora;

                await _repository.AdicionarAsync(novaVersao);
                await _repository.SalvarAlteracoesAsync();

                return await ResponderVisaoGeralAsync(usuarioId, "Plano estratégico atualizado com sucesso.");
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível atualizar o plano estratégico.");
            }
        }

        public async Task<RetornoGenerico> InativarAsync(string usuarioId, Guid planoId)
        {
            try
            {
                var validacaoUsuario = await ValidarUsuarioAsync(usuarioId);
                if (validacaoUsuario != null)
                {
                    return validacaoUsuario;
                }

                var plano = await _repository.BuscarUmElementoGerenciadoAsync(usuarioId, planoId);
                if (plano == null)
                {
                    return CriarNaoEncontrado("Plano estratégico não encontrado.");
                }

                plano.Ativo = false;
                plano.DataFimVigencia = DateTime.UtcNow;
                plano.DataAtualizacao = DateTime.UtcNow;

                await _repository.SalvarAlteracoesAsync();

                return new RetornoGenerico(true, "Plano estratégico inativado com sucesso.", "Plano estratégico inativado com sucesso.", HttpStatusCode.OK, null);
            }
            catch (Exception ex)
            {
                return CriarErro(ex, "Não foi possível inativar o plano estratégico.");
            }
        }

        private async Task<RetornoGenerico> ResponderVisaoGeralAsync(string usuarioId, string mensagem)
        {
            var visao = new VisaoGeralPlanoEstrategicoDTO();
            var versoes = await _repository.BuscarTodosOsElementosAsync(usuarioId);

            if (versoes.Find(x => x.Ativo) is { } plano)
            {
                var contexto = await _analiseFinanceiraAppService.BuscarContextoAnaliseInternoAsync(usuarioId);
                visao.Plano = MapearDetalhe(plano);
                visao.Leitura = contexto is null ? null : ConstrutorLeituraPlanoEstrategico.Construir(plano, contexto);
                visao.Mudancas = HistoricoPlanoEstrategico.Descrever(versoes.Where(x => x.PlanoRaizId == plano.PlanoRaizId), _relogio.LocalTimeZone);
            }

            return new RetornoGenerico(true, mensagem, mensagem, HttpStatusCode.OK, visao);
        }

        private async Task<RetornoGenerico?> ValidarUsuarioAsync(string usuarioId)
        {
            var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);
            if (buscaPorUsuario.Sucesso)
            {
                return null;
            }

            return new RetornoGenerico
            {
                Sucesso = false,
                HttpStatusCode = HttpStatusCode.NotFound,
                MensagemSistema = buscaPorUsuario.MensagemSistema,
                MensagemUsuario = buscaPorUsuario.MensagemUsuario,
                Dados = null
            };
        }

        private static RetornoGenerico? ValidarDto(SalvarPlanoEstrategicoFinanceiroDTO dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Nome))
            {
                return CriarErroNegocio("O plano estratégico precisa ter um nome.");
            }

            if (dto.Nome.Trim().Length > 200 || dto.Objetivos.Any(objetivo => objetivo.Titulo?.Trim().Length > 200))
            {
                return CriarErroNegocio("Use até 200 letras no nome do plano e dos objetivos.");
            }

            if (new[] { dto.Descricao, dto.Observacao }.Concat(dto.Objetivos.SelectMany(x => new[] { x.Descricao, x.Observacao })).Any(texto => texto?.Trim().Length > 4000))
            {
                return CriarErroNegocio("Use até 4.000 letras em cada anotação.");
            }

            if (dto.Objetivos.Any(objetivo => string.IsNullOrWhiteSpace(objetivo.Titulo)))
            {
                return CriarErroNegocio("Todos os objetivos precisam ter um título.");
            }

            if (dto.Objetivos.Any(objetivo => !ValorValido(objetivo.ValorAlvo) || !ValorValido(objetivo.ValorAtual)))
            {
                return CriarErroNegocio("Informe valores entre zero e R$ 999.999.999,99.");
            }

            if (dto.Objetivos.Any(objetivo => !Enum.IsDefined(objetivo.Prioridade) || !Enum.IsDefined(objetivo.Status)))
            {
                return CriarErroNegocio("Escolha uma prioridade e uma situação válidas.");
            }

            return null;
        }

        private static bool ValorValido(decimal? valor) => valor is null or (>= 0m and <= ValorMaximo);

        /// <param name="anterior">Versão que será substituída. Nula em um plano novo.</param>
        private static PlanoEstrategicoFinanceiro CriarPlano(string usuarioId, SalvarPlanoEstrategicoFinanceiroDTO dto, DateTime agora, PlanoEstrategicoFinanceiro? anterior)
        {
            var id = Guid.NewGuid();
            var plano = new PlanoEstrategicoFinanceiro
            {
                Id = id,
                PlanoRaizId = anterior?.PlanoRaizId ?? id,
                UsuarioId = usuarioId,
                Nome = dto.Nome.Trim(),
                Descricao = string.IsNullOrWhiteSpace(dto.Descricao) ? null : dto.Descricao.Trim(),
                Observacao = string.IsNullOrWhiteSpace(dto.Observacao) ? null : dto.Observacao.Trim(),
                NumeroVersao = (anterior?.NumeroVersao ?? 0) + 1,
                DataInicioVigencia = dto.DataInicioVigencia?.Date ?? agora.Date,
                DataFimVigencia = null,
                DataCadastro = agora,
                DataAtualizacao = agora,
                Ativo = true
            };

            plano.Objetivos = ConstrutorLeituraPlanoEstrategico.Ordenar(dto.Objetivos.Select(objetivo => new ObjetivoPlanoEstrategico
                {
                    Id = Guid.NewGuid(),
                    PlanoEstrategicoFinanceiroId = plano.Id,
                    Titulo = objetivo.Titulo.Trim(),
                    Descricao = string.IsNullOrWhiteSpace(objetivo.Descricao) ? null : objetivo.Descricao.Trim(),
                    Prioridade = objetivo.Prioridade,
                    // Quem já guardou uma parte começou o objetivo.
                    Status = objetivo.Status == EnumStatusObjetivoPlanoEstrategico.Planejado && objetivo.ValorAtual > 0m
                        ? EnumStatusObjetivoPlanoEstrategico.EmAndamento
                        : objetivo.Status,
                    Ordem = objetivo.Ordem,
                    DataAlvo = objetivo.DataAlvo?.Date,
                    ValorAlvo = objetivo.ValorAlvo > 0m ? objetivo.ValorAlvo : null,
                    ValorAtual = objetivo.ValorAtual,
                    Observacao = string.IsNullOrWhiteSpace(objetivo.Observacao) ? null : objetivo.Observacao.Trim(),
                    DataCriacao = (anterior?.Objetivos.Find(x => x.Id == objetivo.Id)
                        ?? anterior?.Objetivos.Find(x => x.Titulo == objetivo.Titulo.Trim()))?.DataCriacao ?? agora
                }))
                .ToList();

            // A ordem que a IA lê segue a prioridade e o prazo.
            for (var i = 0; i < plano.Objetivos.Count; i++)
            {
                plano.Objetivos[i].Ordem = i + 1;
            }

            return plano;
        }

        private static PlanoEstrategicoFinanceiroResumoDTO MapearResumo(PlanoEstrategicoFinanceiro plano)
        {
            return new PlanoEstrategicoFinanceiroResumoDTO
            {
                Id = plano.Id,
                PlanoRaizId = plano.PlanoRaizId,
                Nome = plano.Nome,
                Descricao = plano.Descricao,
                NumeroVersao = plano.NumeroVersao,
                DataInicioVigencia = plano.DataInicioVigencia,
                DataFimVigencia = plano.DataFimVigencia,
                DataCadastro = plano.DataCadastro,
                DataAtualizacao = plano.DataAtualizacao,
                Ativo = plano.Ativo,
                QuantidadeObjetivos = plano.Objetivos.Count
            };
        }

        private static PlanoEstrategicoFinanceiroDetalheDTO MapearDetalhe(PlanoEstrategicoFinanceiro plano)
        {
            return new PlanoEstrategicoFinanceiroDetalheDTO
            {
                Id = plano.Id,
                PlanoRaizId = plano.PlanoRaizId,
                Nome = plano.Nome,
                Descricao = plano.Descricao,
                Observacao = plano.Observacao,
                NumeroVersao = plano.NumeroVersao,
                DataInicioVigencia = plano.DataInicioVigencia,
                DataFimVigencia = plano.DataFimVigencia,
                DataCadastro = plano.DataCadastro,
                DataAtualizacao = plano.DataAtualizacao,
                Ativo = plano.Ativo,
                Objetivos = plano.Objetivos
                    .OrderBy(x => x.Ordem)
                    .ThenBy(x => x.Titulo)
                    .Select(MapearObjetivo)
                    .ToList()
            };
        }

        private static ObjetivoPlanoEstrategicoDTO MapearObjetivo(ObjetivoPlanoEstrategico objetivo)
        {
            return new ObjetivoPlanoEstrategicoDTO
            {
                Id = objetivo.Id,
                Titulo = objetivo.Titulo,
                Descricao = objetivo.Descricao,
                Prioridade = objetivo.Prioridade,
                Status = objetivo.Status,
                Ordem = objetivo.Ordem,
                DataAlvo = objetivo.DataAlvo,
                ValorAlvo = objetivo.ValorAlvo,
                ValorAtual = objetivo.ValorAtual,
                Observacao = objetivo.Observacao
            };
        }

        private static RetornoGenerico CriarErro(Exception ex, string mensagemUsuario)
        {
            return new RetornoGenerico(false, FalhaInterna.Registrar(ex), mensagemUsuario, HttpStatusCode.InternalServerError, null);
        }

        private static RetornoGenerico CriarErroNegocio(string mensagem)
        {
            return new RetornoGenerico(false, mensagem, mensagem, HttpStatusCode.BadRequest, null);
        }

        private static RetornoGenerico CriarNaoEncontrado(string mensagem)
        {
            return new RetornoGenerico(false, mensagem, mensagem, HttpStatusCode.NotFound, null);
        }
    }
}
