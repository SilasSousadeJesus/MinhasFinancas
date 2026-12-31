using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MinhasFinancas.API.Jobs;
using MinhasFinancas.Application.DTOs.MfScore;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Indicadores;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Enums;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra.Data.Interfaces;
using MinhasFinancas.Infra.Reports.Excel;
using minhas_financas_back_end.Controllers;
using minhas_financas_back_end.Services;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public class MfScoreIntegracaoTestes
{
    private static readonly DateTime Corte = new(2026, 12, 31);
    private const string Id = "sintetico";

    [Fact]
    public async Task FronteirasDeRendaEAtivosNaoInvertemOPilar()
    {
        var contexto = Contexto(new Lancamento { Tipo = EnumTipoLancamento.Despesa, Valor = 4489m,
            StatusLancamento = EnumStatusLancamento.Pago, DataVencimento = Corte, DataEfetivacao = Corte });
        contexto.Passivos = [new Passivo { Tipo = EnumPassivo.Financiamento,
            DataPermanencia = [new() { Valor = 26000m, DataPermanencia = Corte }] }];
        var (app, _, _) = Configurar(contexto);
        var semRenda = (await app.CalcularAsync(Id))!;
        contexto.Lancamentos = contexto.Lancamentos.Append(new Lancamento
            { DataVencimento = Corte, Tipo = EnumTipoLancamento.Receita, Valor = 52m }).ToArray();
        var comRenda = (await app.CalcularAsync(Id))!;
        Assert.True(semRenda.PainelIndicadores.PercentualEconomia.ValorAtualNaoCalculavel);
        Assert.False(comRenda.PainelIndicadores.PercentualEconomia.ValorAtualNaoCalculavel);
        Assert.Equal(Nota(semRenda, CodigoPilarMfScoreFinanceiro.FluxoDeCaixa), Nota(comRenda, CodigoPilarMfScoreFinanceiro.FluxoDeCaixa));
        contexto.Ativos = [Ativo(44.89m)];
        var comAtivo = (await app.CalcularAsync(Id))!;
        Assert.True(comRenda.PainelIndicadores.Endividamento.ValorAtualNaoCalculavel);
        Assert.False(comAtivo.PainelIndicadores.Endividamento.ValorAtualNaoCalculavel);
        Assert.Equal(Nota(comRenda, CodigoPilarMfScoreFinanceiro.EndividamentoEObrigacoes), Nota(comAtivo, CodigoPilarMfScoreFinanceiro.EndividamentoEObrigacoes));
    }

    [Fact]
    public async Task ReservaInicialESaldoPatrimonialNaoInvertemOsPilares()
    {
        var contexto = Contexto(new Lancamento { Tipo = EnumTipoLancamento.Receita, Valor = 1611m, DataVencimento = Corte },
            new Lancamento { Tipo = EnumTipoLancamento.Despesa, Valor = 1051m, DataVencimento = Corte,
                StatusLancamento = EnumStatusLancamento.Pago, DataEfetivacao = Corte });
        contexto.ConfiguracaoPerfilFinanceiro!.MesesReservaEmergenciaDesejados = 3;
        var (app, _, _) = Configurar(contexto);
        var semReserva = (await app.CalcularAsync(Id))!;
        contexto.Ativos = [Ativo(10.51m)];
        var primeiraReserva = (await app.CalcularAsync(Id))!;
        Assert.Equal(50, Nota(semReserva, CodigoPilarMfScoreFinanceiro.LiquidezEReserva));
        Assert.Equal(50, Nota(primeiraReserva, CodigoPilarMfScoreFinanceiro.LiquidezEReserva));
        Assert.False(primeiraReserva.PainelIndicadores.ComprometimentoRenda.ValorAtualNaoCalculavel);

        contexto.Passivos = [new Passivo { Tipo = EnumPassivo.Financiamento,
            DataPermanencia = [new() { Valor = 10000m, DataPermanencia = Corte }] }];
        var notas = new List<int>();
        foreach (var valor in new[] { 9999m, 10000m, 10001m })
        {
            contexto.Ativos = [Ativo(valor, EnumBemPatrimonial.Automovel)];
            notas.Add(Nota((await app.CalcularAsync(Id))!, CodigoPilarMfScoreFinanceiro.Patrimonio));
        }
        Assert.Equal(60, Nota(semReserva, CodigoPilarMfScoreFinanceiro.Patrimonio));
        Assert.True(notas[0] <= notas[1] && notas[1] <= notas[2]);
        Assert.True(notas[1] < 60);
    }

    [Theory]
    [InlineData(88, 87, 31.325, 23.916, 78)]
    [InlineData(69, 68, 38.889, 19.444, 82)]
    public void TetosPreservamOrdemDaExposicao(int p30, int p90, double pior, double melhor, int esperado)
    {
        int Calcular(double exposicao, int patrimonio) => CalibradorNumericoMfScore.CalcularNotaEndividamento(
            (decimal)exposicao, p30, p90, p90, p90, false, false, patrimonio);
        Assert.Equal(esperado, Calcular(pior, -1));
        Assert.Equal(esperado, Calcular(melhor, 1));
    }

    private static int Nota(ResultadoCalculoMfScoreInternoDTO resultado, CodigoPilarMfScoreFinanceiro pilar)
        => resultado.PainelSaude.Resumo.MfScore.Pilares.Single(x => x.Codigo == pilar).Nota;

    private static BemPatrimonial Ativo(decimal valor, EnumBemPatrimonial tipo = EnumBemPatrimonial.DinheiroEmConta)
        => new() { Tipo = tipo, DataPermanencia = [new() { Valor = valor, DataPermanencia = Corte }] };

    [Theory]
    [InlineData(-1, true, false, true, 1)]
    [InlineData(0, true, false, true, 1)]
    [InlineData(1, true, true, false, 1)]
    [InlineData(null, true, false, false, 0)]
    [InlineData(null, false, true, false, 1)]
    [InlineData(-90, true, false, true, 1)]
    [InlineData(-91, true, false, false, 0)]
    public async Task ConsultaTemporalPreservaLancamento(int? dia, bool pago, bool atraso, bool cura, int ocorrencias)
    {
        var despesa = new Lancamento
        {
            Tipo = EnumTipoLancamento.Despesa, Valor = 100m,
            StatusLancamento = pago ? EnumStatusLancamento.Pago : EnumStatusLancamento.Pendente,
            DataVencimento = Corte.AddDays(dia <= -90 ? -100 : -5),
            DataEfetivacao = dia.HasValue ? Corte.AddDays(dia.Value) : null
        };
        var (app, repositorio, _) = Configurar(Contexto(despesa));
        await using var host = await Iniciar(app, repositorio);
        using var http = host.GetTestClient();
        var dados = await Buscar(http, $"/api/MfScoreLaboratorio/Usuarios/{Id}/Score");
        var entrada = dados.GetProperty("dadosEntrada");
        Assert.Equal(Corte, entrada.GetProperty("dataReferencia").GetDateTime());
        Assert.Equal(atraso, entrada.GetProperty("possuiInadimplencia").GetBoolean());
        Assert.Equal(cura, entrada.GetProperty("possuiCuraRecenteInadimplencia").GetBoolean());
        Assert.Equal(ocorrencias, entrada.GetProperty("quantidadeOcorrenciasAtrasoRecente").GetInt32());
        Assert.Equal(ocorrencias, entrada.GetProperty("quantidadeMesesComOcorrenciaAtrasoRecente").GetInt32());
        Assert.Equal(atraso ? 4 : 0, entrada.GetProperty("nivelInadimplencia").GetInt32());
        var economia = dados.GetProperty("indicadores").EnumerateArray().Single(x => x.GetProperty("codigo").GetString() == "PercentualEconomia");
        Assert.True(economia.GetProperty("valorAtualNaoCalculavel").GetBoolean());
        Assert.Equal(0m, economia.GetProperty("valorAtual").GetDecimal());
        Assert.Equal(pago && dia == null, dados.GetProperty("observacoesLimitacoes").EnumerateArray()
            .Any(x => x.GetString()!.Contains("sem data de efetivação")));
        Assert.Equal(pago ? EnumStatusLancamento.Pago : EnumStatusLancamento.Pendente, despesa.StatusLancamento);
        Assert.Equal(dia.HasValue ? Corte.AddDays(dia.Value) : (DateTime?)null, despesa.DataEfetivacao);
    }

    [Fact]
    public async Task AvisosCoerentesNaApiENasExportacoes()
    {
        var (app, usuarios, _) = Configurar(Contexto(new Lancamento
        {
            Tipo = EnumTipoLancamento.Despesa, Valor = 100m, DataVencimento = Corte,
            StatusLancamento = EnumStatusLancamento.Pago
        }));
        await using var host = await Iniciar(app, usuarios);
        using var http = host.GetTestClient();
        var saude = (await Buscar(http, $"/api/SaudeFinanceira/{Id}")).GetProperty("resumo").GetProperty("mfScore");
        Assert.True(saude.GetProperty("dadosEssenciaisInsuficientes").GetBoolean());
        Assert.Contains("insuficientes", saude.GetProperty("descricao").GetString());
        Assert.Contains("sem data de efetivação", saude.GetProperty("descricao").GetString());
        Assert.EndsWith("-candidata-matematica", saude.GetProperty("versaoModelo").GetString());
        var markdown = await http.GetStringAsync("/api/MfScoreLaboratorio/Consolidado/Markdown");
        Assert.Contains("Não calculável", markdown);
        Assert.Contains("insuficientes", markdown, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("sem data de efetivação", markdown);
        Assert.Contains("-candidata-matematica", markdown);
        using var arquivo = new MemoryStream(await http.GetByteArrayAsync("/api/MfScoreLaboratorio/Consolidado/Excel"));
        using var planilha = new XLWorkbook(arquivo);
        var indicadores = planilha.Worksheet("Indicadores").RowsUsed().Skip(1);
        var semDenominador = indicadores.Where(linha => linha.Cell(4).GetString() == "Não calculável").ToArray();
        Assert.NotEmpty(semDenominador);
        Assert.All(semDenominador, linha =>
        {
            Assert.True(linha.Cell(6).IsEmpty());
            Assert.True(linha.Cell(10).IsEmpty());
            Assert.Equal("Sem classificação", linha.Cell(11).GetString());
        });
        var linhasMarkdown = markdown.Split('\n').Where(linha => linha.StartsWith("| ") && linha.Contains("| Não calculável |")).ToArray();
        Assert.Equal(semDenominador.Length, linhasMarkdown.Length);
        Assert.All(linhasMarkdown, linha => Assert.Contains("| Sem classificação |", linha));
        Assert.Contains(planilha.Worksheet("Resumo").CellsUsed(), celula => celula.GetString().Contains("-candidata-matematica"));
        Assert.Contains(planilha.Worksheet("Resumo").CellsUsed(), celula => celula.GetString().Contains("sem data de efetivação"));
    }

    [Fact]
    public async Task ExportacoesSeparamPrazoIndisponivelEReferenciaHistoricaNoCenario12()
    {
        const string cenario = "MF-CENARIO-12";
        const string semCapacidade = "Sem capacidade de formação no fluxo atual";
        var contexto = Contexto(
            new Lancamento { Tipo = EnumTipoLancamento.Receita, Valor = 7200m, DataVencimento = Corte },
            new Lancamento { Tipo = EnumTipoLancamento.Despesa, Valor = 8500m, DataVencimento = Corte,
                StatusLancamento = EnumStatusLancamento.Pago, DataEfetivacao = Corte });
        contexto.Ativos = [Ativo(25000m, EnumBemPatrimonial.DinheiroEmConta)];
        contexto.ConfiguracaoPerfilFinanceiro!.PercentualReservaEmergenciaDesejado = 100m;
        contexto.ConfiguracaoPerfilFinanceiro!.MesesReservaEmergenciaDesejados = 6;
        var (app, usuarios, _) = Configurar(contexto, cenario);
        await using var host = await Iniciar(app, usuarios, lerBenchmark: true);
        using var http = host.GetTestClient();

        var detalhe = await Buscar(http, $"/api/MfScoreLaboratorio/Usuarios/{Id}/Score");
        var analise = detalhe.GetProperty("analiseCalibracao");
        var diferencaAtual = detalhe.GetProperty("mfScoreFinal").GetInt32() - 420;
        Assert.Equal(diferencaAtual, analise.GetProperty("diferencaAtual").GetInt32());
        Assert.Equal(-110, analise.GetProperty("benchmark").GetProperty("diferencaRegistrada").GetInt32());

        var markdown = await http.GetStringAsync("/api/MfScoreLaboratorio/Consolidado/Markdown");
        Assert.Contains($"## {cenario}", markdown);
        Assert.Contains($"| Capacidade de formação de reserva | {semCapacidade} |", markdown);
        Assert.DoesNotContain("999", markdown.Split('\n').Single(linha => linha.StartsWith("| Capacidade de formação de reserva |")));
        Assert.Contains($"**Diferença do cálculo atual** — {diferencaAtual}", markdown);
        Assert.Contains("**Diferença histórica do benchmark** — -110", markdown);
        Assert.Contains("**Status histórico do benchmark** — Recalibrar", markdown);

        using var arquivo = new MemoryStream(await http.GetByteArrayAsync("/api/MfScoreLaboratorio/Consolidado/Excel"));
        using var planilha = new XLWorkbook(arquivo);
        var reserva = planilha.Worksheet("Indicadores").RowsUsed().Single(linha => linha.Cell(3).GetString() == "Capacidade de formação de reserva");
        Assert.Equal(cenario, reserva.Cell(2).GetString());
        Assert.Equal(semCapacidade, reserva.Cell(4).GetString());
        Assert.Equal(diferencaAtual, LerCelula(planilha, "Resumo", "Diferença do cálculo atual").GetValue<int>());
        Assert.Equal(-110, LerCelula(planilha, "Calibração", "Diferença histórica do benchmark").GetValue<int>());
        Assert.Equal("Recalibrar", LerCelula(planilha, "Calibração", "Status histórico do benchmark").GetString());

        static IXLCell LerCelula(XLWorkbook planilha, string aba, string cabecalho)
            => planilha.Worksheet(aba).Row(1).CellsUsed().Single(c => c.GetString() == cabecalho).CellBelow();
    }

    [Fact]
    public async Task ReincidenciaContaMesesDistintosDeVencimento()
    {
        var contexto = Contexto(DespesaPendente(-31), DespesaPendente(-30), DespesaPendente(-5));
        var (app, usuarios, _) = Configurar(contexto);
        await using var host = await Iniciar(app, usuarios);
        using var http = host.GetTestClient();
        var entrada = (await Buscar(http, $"/api/MfScoreLaboratorio/Usuarios/{Id}/Score")).GetProperty("dadosEntrada");
        Assert.Equal(3, entrada.GetProperty("quantidadeOcorrenciasAtrasoRecente").GetInt32());
        Assert.Equal(2, entrada.GetProperty("quantidadeMesesComOcorrenciaAtrasoRecente").GetInt32());
        Assert.Equal(300m, entrada.GetProperty("valorTotalEmAtraso").GetDecimal());

        static Lancamento DespesaPendente(int dias) => new()
        {
            Tipo = EnumTipoLancamento.Despesa, Valor = 100m,
            DataVencimento = Corte.AddDays(dias), StatusLancamento = EnumStatusLancamento.Pendente
        };
    }

    [Fact]
    public async Task ApiDistingueZeroMedidoDeProjecaoSemDenominador()
    {
        var contexto = Contexto(new Lancamento { Tipo = EnumTipoLancamento.Receita, Valor = 2000m, DataVencimento = Corte.AddDays(-10) },
            new Lancamento { Tipo = EnumTipoLancamento.Despesa, Valor = 100m, DataVencimento = Corte.AddDays(1),
                StatusLancamento = EnumStatusLancamento.Pendente });
        contexto.Ativos = [Ativo(100m)];
        var (app, usuarios, _) = Configurar(contexto);
        await using var host = await Iniciar(app, usuarios);
        using var http = host.GetTestClient();
        var painel = (await Buscar(http, $"/api/SaudeFinanceira/{Id}")).GetProperty("indicadores");
        var atual = painel.GetProperty("comprometimentoRenda");
        Assert.Equal(0m, atual.GetProperty("valorAtual").GetDecimal());
        Assert.False(atual.GetProperty("valorAtualNaoCalculavel").GetBoolean());
        var futuro = painel.GetProperty("comprometimentoFinanceiroFuturo");
        Assert.True(futuro.GetProperty("valorAtualNaoCalculavel").GetBoolean());
        Assert.Equal(JsonValueKind.Null, futuro.GetProperty("percentualComprometimento").ValueKind);
        Assert.Equal(100m, futuro.GetProperty("valorObrigacoesPrevistas").GetDecimal());
    }

    [Fact]
    public async Task JobRealBloqueiaCandidataAntesDeAcessarRepositorios()
    {
        var (app, usuarios, historico) = Configurar(Contexto());
        var logger = new Mock<ILogger<MfScoreJobs>>();
        await new MfScoreJobs(app, logger.Object).GerarHistoricoMensalAsync();
        Assert.Empty(usuarios.Invocations);
        Assert.Empty(historico.Invocations);
        Assert.Contains(logger.Invocations, x => x.Method.Name == "Log" &&
            x.Arguments[2]?.ToString()?.Contains("não gera registros no histórico oficial") == true);
    }

    [Fact]
    public async Task GeracaoOficialMantemIdempotenciaPorUsuarioCompetenciaEVersao()
    {
        var (app, usuarios, historico) = Configurar(Contexto());
        var existente = new HistoricoMfScore { UsuarioId = Id, CompetenciaAno = 2026, CompetenciaMes = 12,
            VersaoModelo = "mf-score-v2.5-1000", MfScoreFinal = 420 };
        var registros = new List<HistoricoMfScore> { existente };
        usuarios.Setup(x => x.BuscarIdsUsuariosAtivosAsync()).ReturnsAsync([Id]);
        historico.Setup(x => x.BuscarPorCompetenciaAsync(Id, 2026, 12, MfScoreCalculoAppService.VersaoModeloAtual))
            .ReturnsAsync(() => registros.SingleOrDefault(x => x.VersaoModelo == MfScoreCalculoAppService.VersaoModeloAtual));
        historico.Setup(x => x.AdicionarAsync(It.IsAny<HistoricoMfScore>())).Callback<HistoricoMfScore>(registros.Add).Returns(Task.CompletedTask);
        historico.Setup(x => x.SalvarAlteracoesAsync()).Returns(Task.CompletedTask);
        Task<ResultadoCalculoMfScoreInternoDTO?> CalculoOficial(string usuario, DateTime? referencia)
        {
            Assert.Equal(new DateTime(2026,12,1), referencia);
            return Task.FromResult<ResultadoCalculoMfScoreInternoDTO?>(new()
            {
                UsuarioId = usuario, DataReferencia = referencia!.Value,
                PainelSaude = new() { Resumo = new() { MfScore = new() { PontuacaoFinal = 530 } } },
                ContextoComplementar = new()
            });
        }
        Assert.True((await app.GerarHistoricoOficialAsync(Corte, CalculoOficial)).Sucesso);
        Assert.True((await app.GerarHistoricoOficialAsync(Corte, CalculoOficial)).Sucesso);
        Assert.Equal(2, registros.Count);
        Assert.Equal(420, existente.MfScoreFinal);
        Assert.Equal(530, registros[1].MfScoreFinal);
        Assert.Equal("mf-score-v2.6-1000", registros[1].VersaoModelo);
        historico.Verify(x => x.AdicionarAsync(It.IsAny<HistoricoMfScore>()), Times.Once);
    }

    private static ContextoAnaliseFinanceira Contexto(params Lancamento[] lancamentos) => new()
    {
        DataReferencia = Corte, Lancamentos = lancamentos,
        ConfiguracaoPerfilFinanceiro = PerfilFinanceiroInicialService.CriarConfiguracaoInicial(Guid.Empty, Corte)
    };

    private static (MfScoreCalculoAppService, Mock<IUsuarioRepository>, Mock<IHistoricoMfScoreRepository>) Configurar(ContextoAnaliseFinanceira contexto, string? cenario = null)
    {
        var analise = new Mock<IAnaliseFinanceiraAppService>(MockBehavior.Strict);
        var indicadores = new IndicadoresFinanceirosService(typeof(ICalculadorIndicadorFinanceiro).Assembly.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(ICalculadorIndicadorFinanceiro).IsAssignableFrom(t))
            .Select(t => (ICalculadorIndicadorFinanceiro)Activator.CreateInstance(t)!));
        analise.Setup(x => x.BuscarContextoAnaliseInternoAsync(Id, null)).ReturnsAsync(contexto);
        analise.Setup(x => x.BuscarPainelIndicadoresInternoAsync(Id, null)).ReturnsAsync(() => indicadores.Calcular(contexto));
        var historico = new Mock<IHistoricoMfScoreRepository>(MockBehavior.Strict);
        historico.Setup(x => x.BuscarRecentesPorUsuarioAsync(Id, 6)).ReturnsAsync([]);
        var usuarios = new Mock<IUsuarioRepository>(MockBehavior.Strict);
        var usuario = new Usuario { Id = Id, EhUsuarioSintetico = true, CodigoCenarioSimulacao = cenario };
        usuarios.Setup(x => x.BuscarResumoUsuarioAsync(Id)).ReturnsAsync(usuario);
        usuarios.Setup(x => x.BuscarUsuariosParaLaboratorioAsync()).ReturnsAsync([usuario]);
        return (new MfScoreCalculoAppService(analise.Object, new SaudeFinanceiraService(), historico.Object, usuarios.Object), usuarios, historico);
    }

    private static async Task<WebApplication> Iniciar(MfScoreCalculoAppService calculo, Mock<IUsuarioRepository> usuarios, bool lerBenchmark = false)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
        builder.WebHost.UseTestServer();
        builder.Services.AddControllers().AddApplicationPart(typeof(MfScoreLaboratorioController).Assembly);
        builder.Services.AddAuthentication("Sintetico").AddScheme<AuthenticationSchemeOptions, AutenticacaoSintetica>("Sintetico", _ => { });
        builder.Services.AddAuthorization();
        builder.Services.AddSingleton(usuarios.Object);
        builder.Services.AddSingleton<IMfScoreCalculoAppService>(calculo);
        builder.Services.AddSingleton<ISaudeFinanceiraAppService, SaudeFinanceiraAppService>();
        builder.Services.AddSingleton<IMfScoreLaboratorioAppService, MfScoreLaboratorioAppService>();
        if (lerBenchmark)
            builder.Services.AddSingleton<IBenchmarkMfScoreService, BenchmarkMfScoreService>();
        else
            builder.Services.AddSingleton(Mock.Of<IBenchmarkMfScoreService>());
        builder.Services.AddSingleton(new Mock<IGeradorBaseSimulacaoMfScoreService>(MockBehavior.Strict).Object);
        builder.Services.AddSingleton<ExcelWorkbookFactory>();
        builder.Services.AddSingleton<ExcelStyleHelper>();
        builder.Services.AddSingleton<IExcelReport<MfScoreLaboratorioExcelDados>, MfScoreLaboratorioExcelReport>();
        var host = builder.Build();
        host.UseAuthentication();
        host.UseAuthorization();
        host.MapControllers();
        await host.StartAsync();
        return host;
    }

    private static async Task<JsonElement> Buscar(HttpClient http, string rota)
        => (await http.GetFromJsonAsync<JsonElement>(rota)).GetProperty("dados");

    private sealed class AutenticacaoSintetica(IOptionsMonitor<AuthenticationSchemeOptions> opcoes,
        ILoggerFactory logger, UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(opcoes, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(
            new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Id)], Scheme.Name)), Scheme.Name)));
    }
}
