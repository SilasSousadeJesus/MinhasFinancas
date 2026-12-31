using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.CrossCutting.Reports;

namespace minhas_financas_back_end.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    //[Authorize]
    public class MfScoreLaboratorioController : ControllerBase
    {
        private readonly IMfScoreLaboratorioAppService _appService;
        private readonly IWebHostEnvironment _ambiente;

        public MfScoreLaboratorioController(IMfScoreLaboratorioAppService appService, IWebHostEnvironment ambiente)
        {
            _appService = appService;
            _ambiente = ambiente;
        }

        [HttpGet("Usuarios")]
        public async Task<IActionResult> BuscarUsuarios()
        {
            var retorno = await _appService.BuscarUsuariosAsync();
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }

        [HttpGet("Usuarios/{usuarioId}/Score")]
        public async Task<IActionResult> BuscarScoreUsuario(string usuarioId)
        {
            var retorno = await _appService.BuscarScoreUsuarioAsync(usuarioId);
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }

        [Authorize]
        [HttpGet("Consolidado")]
        public async Task<IActionResult> BuscarConsolidado(CancellationToken cancellationToken)
        {
            if (!_ambiente.IsDevelopment())
                return NotFound();

            var retorno = await _appService.BuscarConsolidadoAsync(cancellationToken);
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }

        [Authorize]
        [HttpGet("Consolidado/{formato:regex(^(Excel|Markdown)$)}")]
        public async Task<IActionResult> ExportarConsolidado(string formato, CancellationToken cancellationToken)
        {
            if (!_ambiente.IsDevelopment())
                return NotFound();

            var markdown = string.Equals(formato, "Markdown", StringComparison.OrdinalIgnoreCase);
            var retorno = await _appService.ExportarConsolidadoAsync(markdown, cancellationToken);
            if (!retorno.Sucesso || (object?)retorno.Dados is not ArquivoRelatorioDTO arquivo)
                return StatusCode((int)retorno.HttpStatusCode, retorno);

            return File(arquivo.Conteudo, arquivo.ContentType, arquivo.NomeArquivo);
        }

        [HttpPost("GerarBaseSimulacao")]
        public async Task<IActionResult> GerarBaseSimulacao()
        {
            var retorno = await _appService.GerarBaseSimulacaoAsync();
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }

        [HttpDelete("LimparBaseSimulacao")]
        public async Task<IActionResult> LimparBaseSimulacao()
        {
            var retorno = await _appService.LimparBaseSimulacaoAsync();
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }
    }
}
