using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MinhasFinancas.Application.Interfaces;
using System.Security.Claims;

namespace MinhasFinancas.API.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class ContasCartoesController(IContasCartoesAppService appService) : ControllerBase
    {
        [HttpGet("Resumo")]
        public async Task<IActionResult> BuscarResumo()
        {
            var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (usuarioId is null) return Unauthorized();

            var retorno = await appService.BuscarResumoAsync(usuarioId);
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }
    }
}
