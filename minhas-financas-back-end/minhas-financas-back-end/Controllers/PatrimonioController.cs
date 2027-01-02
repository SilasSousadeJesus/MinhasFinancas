using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MinhasFinancas.Application.DTOs.Patrimonio;
using MinhasFinancas.Application.Interfaces;
using System.Security.Claims;

namespace MinhasFinancas.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PatrimonioController : ControllerBase
    {
        private readonly IPatrimonioAppService _appService;

        public PatrimonioController(IPatrimonioAppService appService)
        {
            _appService = appService;
        }

        [Authorize]
        [HttpGet("BuscarVisaoGeral/{usuarioId}")]
        public async Task<IActionResult> BuscarVisaoGeral([FromRoute] string usuarioId)
        {
            var dados = await _appService.BuscarVisaoGeralAsync(usuarioId);

            if (!dados.Sucesso)
            {
                return dados.HttpStatusCode switch
                {
                    System.Net.HttpStatusCode.Unauthorized => Unauthorized(dados),
                    System.Net.HttpStatusCode.NotFound => NotFound(dados),
                    System.Net.HttpStatusCode.BadRequest => BadRequest(dados),
                    System.Net.HttpStatusCode.InternalServerError => StatusCode(500, dados),
                    _ => BadRequest(dados)
                };
            }

            return Ok(dados);
        }

        [Authorize]
        [HttpPost("GerarSnapshot/{usuarioId}")]
        public async Task<IActionResult> GerarSnapshot([FromRoute] string usuarioId, [FromBody] CadastrarSnapshotPatrimonialDTO snapshotDTO)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var dados = await _appService.GerarSnapshotAsync(usuarioId, snapshotDTO);

            if (!dados.Sucesso)
            {
                return dados.HttpStatusCode switch
                {
                    System.Net.HttpStatusCode.Unauthorized => Unauthorized(dados),
                    System.Net.HttpStatusCode.NotFound => NotFound(dados),
                    System.Net.HttpStatusCode.BadRequest => BadRequest(dados),
                    System.Net.HttpStatusCode.InternalServerError => StatusCode(500, dados),
                    _ => BadRequest(dados)
                };
            }

            return Ok(dados);
        }

        [Authorize]
        [HttpPut("Valores")]
        public Task<IActionResult> AtualizarValores([FromBody] List<ValorItemPatrimonioDTO> valores) =>
            ExecutarAsync(usuarioId => _appService.AtualizarValoresAsync(usuarioId, valores));

        [Authorize]
        [HttpDelete("Itens/{itemId}")]
        public Task<IActionResult> RemoverItem([FromRoute] Guid itemId) =>
            ExecutarAsync(usuarioId => _appService.RemoverItemAsync(usuarioId, itemId));

        [Authorize]
        [HttpPost("Itens/{itemId}/Restaurar")]
        public Task<IActionResult> RestaurarItem([FromRoute] Guid itemId) =>
            ExecutarAsync(usuarioId => _appService.RestaurarItemAsync(usuarioId, itemId));

        private async Task<IActionResult> ExecutarAsync(Func<string, Task<RetornoGenerico>> operacao)
        {
            var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (usuarioId is null) return Unauthorized();

            var retorno = await operacao(usuarioId);
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }
    }
}
