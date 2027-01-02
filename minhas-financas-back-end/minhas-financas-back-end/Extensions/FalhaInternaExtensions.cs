using MinhasFinancas.Application.Services;
using System.Net;

namespace MinhasFinancas.API.Extensions
{
    public static class FalhaInternaExtensions
    {
        /// <summary>
        /// Liga o registro de falhas ao log da aplicação e responde, sem detalhes técnicos,
        /// às exceções que nenhum serviço tratou. Vale também em desenvolvimento.
        /// </summary>
        public static WebApplication UseFalhaInterna(this WebApplication app)
        {
            FalhaInterna.Configurar(app.Services.GetRequiredService<ILoggerFactory>());

            app.Use(async (contexto, proximo) =>
            {
                try
                {
                    await proximo(contexto);
                }
                catch (OperationCanceledException) when (contexto.RequestAborted.IsCancellationRequested)
                {
                    // Quem pediu já saiu da página: não há resposta a enviar nem falha a registrar.
                }
                catch (Exception ex) when (!contexto.Response.HasStarted)
                {
                    var mensagem = FalhaInterna.Registrar(ex, contexto.Request.Path, contexto.Request.Method);
                    contexto.Response.Clear();
                    contexto.Response.StatusCode = StatusCodes.Status500InternalServerError;
                    await contexto.Response.WriteAsJsonAsync(new RetornoGenerico(
                        false, mensagem, "Algo deu errado. Tente de novo em instantes.", HttpStatusCode.InternalServerError));
                }
            });

            return app;
        }
    }
}
