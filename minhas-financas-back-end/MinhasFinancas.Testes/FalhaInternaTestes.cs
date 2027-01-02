using System.Collections.Concurrent;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using MinhasFinancas.API.Controllers;
using MinhasFinancas.API.Extensions;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.Infra.Data.Interfaces;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class FalhaInternaTestes
{
    private const string Segredo = "tabela_secreta";

    [Fact]
    public async Task ExcecaoTratadaNoServicoVaiParaOLogENaoParaAResposta()
    {
        var registros = new Registros();
        using var fabrica = LoggerFactory.Create(x => x.AddProvider(registros));
        FalhaInterna.Configurar(fabrica);
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario("titular")).ThrowsAsync(new InvalidOperationException(Segredo));
        var servico = new PassivoAppService(null!, Mock.Of<IPassivoRepository>(), usuarios.Object);

        var retorno = await servico.BuscarTodosOsElementosAsync("titular");

        Assert.False(retorno.Sucesso);
        Assert.Matches(@"^Falha interna\. Código: [0-9A-F]{8}\.$", retorno.MensagemSistema);
        Assert.Contains(registros.Itens, x => x.Texto.Contains(Codigo(retorno.MensagemSistema))
            && x.Texto.Contains("PassivoAppService.BuscarTodosOsElementosAsync") && x.Erro?.Message == Segredo);
    }

    [Theory]
    [InlineData("Development")]
    [InlineData("Production")]
    public async Task ExcecaoSemTratamentoRespondeSemDetalhesTecnicos(string ambiente)
    {
        var registros = new Registros();
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = ambiente });
        builder.WebHost.UseTestServer();
        builder.Logging.AddProvider(registros);
        await using var app = builder.Build();
        app.UseFalhaInterna();
        app.MapGet("/quebra", void () => throw new InvalidOperationException(Segredo));
        await app.StartAsync();

        var resposta = await app.GetTestClient().GetAsync("/quebra");
        var corpo = await resposta.Content.ReadAsStringAsync();

        Assert.Equal(StatusCodes.Status500InternalServerError, (int)resposta.StatusCode);
        Assert.DoesNotContain(Segredo, corpo);
        Assert.DoesNotContain("   at ", corpo);
        Assert.DoesNotContain(".cs", corpo);
        var json = JsonDocument.Parse(corpo).RootElement;
        Assert.False(json.GetProperty("sucesso").GetBoolean());
        Assert.NotEmpty(json.GetProperty("mensagemUsuario").GetString()!);
        Assert.NotEmpty(Codigo(json.GetProperty("mensagemSistema").GetString()!));
    }

    [Fact]
    public void NenhumServicoOuControladorColocaAExcecaoNaResposta()
    {
        var raiz = Path.GetFullPath(Path.Combine(Path.GetDirectoryName(EsteArquivo())!, ".."));

        var proibido = new Regex(@"\$""\{ex\}""|\bex\.ToString\(\)|\bex\.StackTrace");
        var ocorrencias = new[] { Path.Combine("MinhasFinancas.Application", "Services"), Path.Combine("minhas-financas-back-end", "Controllers") }
            .SelectMany(x => Directory.GetFiles(Path.Combine(raiz, x), "*.cs", SearchOption.AllDirectories))
            .Where(x => proibido.IsMatch(File.ReadAllText(x)))
            .Select(Path.GetFileName);

        Assert.Empty(ocorrencias);
    }

    private static string EsteArquivo([CallerFilePath] string arquivo = "") => arquivo;

    private static string Codigo(string mensagem) => Regex.Match(mensagem, "[0-9A-F]{8}").Value;

    private sealed class Registros : ILoggerProvider, ILogger
    {
        public ConcurrentQueue<(string Texto, Exception? Erro)> Itens { get; } = new();
        public ILogger CreateLogger(string categoria) => this;
        public IDisposable? BeginScope<TState>(TState estado) where TState : notnull => null;
        public bool IsEnabled(LogLevel nivel) => true;
        public void Log<TState>(LogLevel nivel, EventId id, TState estado, Exception? erro, Func<TState, Exception?, string> formatar) =>
            Itens.Enqueue((formatar(estado, erro), erro));
        public void Dispose() { }
    }
}
