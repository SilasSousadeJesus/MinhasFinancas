using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MinhasFinancas.Application.Interfaces;
using System.Security.Claims;

namespace MinhasFinancas.API.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class FluxoCaixaController(IFluxoCaixaAppService appService) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> Buscar([FromQuery] int? ano, [FromQuery] int? mes)
        {
            var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (usuarioId is null) return Unauthorized();

            var retorno = await appService.BuscarMesesAsync(usuarioId, ano, mes);
            return StatusCode((int)retorno.HttpStatusCode, retorno);
        }
    }
}
