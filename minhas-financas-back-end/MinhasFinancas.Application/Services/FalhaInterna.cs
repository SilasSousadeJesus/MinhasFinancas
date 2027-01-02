using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using System.Runtime.CompilerServices;

namespace MinhasFinancas.Application.Services
{
    /// <summary>
    /// Registra no log a exceção completa e devolve o texto que pode ir na resposta da API.
    /// O código liga a resposta ao registro. Nunca coloque a exceção em <c>MensagemSistema</c>.
    /// </summary>
    public static class FalhaInterna
    {
        private static ILogger _logger = NullLogger.Instance;

        public static void Configurar(ILoggerFactory fabrica) => _logger = fabrica.CreateLogger("MinhasFinancas.FalhaInterna");

        public static string Registrar(Exception ex, [CallerMemberName] string operacao = "", [CallerFilePath] string arquivo = "")
        {
            var codigo = Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
            _logger.LogError(ex, "Falha {Codigo} em {Servico}.{Operacao}", codigo, Path.GetFileNameWithoutExtension(arquivo), operacao);
            return $"Falha interna. Código: {codigo}.";
        }
    }
}
