using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MinhasFinancas.API.Controllers;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Lancamento;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Interfaces;
using MinhasFinancas.Infra.Data.Repositories;
using MinhasFinancas.Infra.IA.Modelos;
using MinhasFinancas.Infra.IA.Provedores;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class LancamentoPorTextoTestes : IAsyncLifetime
{
    private const string UsuarioId = "titular";
    private const string OutroUsuario = "outro";
    private const string Api = "/api/Lancamento/";
    private static readonly DateTime Hoje = new(2026, 12, 31);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private SqliteConnection _ancora = null!;
    private WebApplication _host = null!;
    private HttpClient _http = null!;
    private readonly ProvedorSimulado _ia = new();
    private readonly Guid _cartao = Guid.NewGuid();
    private readonly Guid _cartaoAlheio = Guid.NewGuid();
    private readonly Guid _contaAlheia = Guid.NewGuid();
    private readonly Guid _categoriaAlheia = Guid.NewGuid();
    private readonly Guid _categoria = Guid.NewGuid();
    private readonly Guid _subcategoriaAlheia = Guid.NewGuid();

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        var servicos = builder.Services;
        servicos.AddControllers().AddApplicationPart(typeof(LancamentoController).Assembly);
        servicos.AddAuthentication("Sintetico")
            .AddScheme<AuthenticationSchemeOptions, AutenticacaoSintetica>("Sintetico", _ => { });
        servicos.AddAuthorization();
        servicos.AddDataProtection().UseEphemeralDataProtectionProvider();
        servicos.AddSingleton<TimeProvider, RelogioFixo>();
        servicos.AddSingleton<IProvedorIA>(_ia);
        servicos.AddDbContext<ApplicationDbContext>(opcoes => opcoes.UseSqlite(_conexao));
        servicos.AddAutoMapper(typeof(MappingProfile));
        servicos.AddScoped<ILancamentoRepository, LancamentoRepository>();
        servicos.AddScoped<ICartaoRepository, CartaoRepository>();
        servicos.AddScoped<IContaRepository, ContaRepository>();
        servicos.AddScoped<ICategoriaRepository, CategoriaRepository>();
        servicos.AddScoped<LancamentoAppService>();
        servicos.AddScoped<ILancamentoAppService>(sp => sp.GetRequiredService<LancamentoAppService>());
        servicos.AddScoped<LancamentoPorTextoAppService>();
        servicos.AddSingleton(Mock.Of<IContaAppService>());
        servicos.AddSingleton(Mock.Of<IBemPatrimonialAppService>());
        servicos.AddSingleton(Mock.Of<ICategoriaAppService>());
        servicos.AddSingleton(Mock.Of<ICartaoAppService>());
        servicos.AddSingleton(Mock.Of<IExcelReport<LancamentosExcelReportData>>());
        servicos.AddSingleton(Mock.Of<IExcelReport<ModeloImportacaoLancamentosExcelReportData>>());
        servicos.AddSingleton(Mock.Of<IExcelReport<FluxoCaixaSimplesExcelReportData>>());
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(UsuarioId)).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        servicos.AddSingleton(usuarios.Object);

        _host = builder.Build();
        _host.UseAuthentication();
        _host.UseAuthorization();
        _host.MapControllers();
        await _host.StartAsync();
        _http = _host.GetTestClient();

        await using var escopo = _host.Services.CreateAsyncScope();
        var db = escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(new Usuario { Id = UsuarioId }, new Usuario { Id = OutroUsuario });
        db.Cartao.AddRange(CriarCartao(_cartao, UsuarioId), CriarCartao(_cartaoAlheio, OutroUsuario));
        db.Conta.Add(new Conta { Id = _contaAlheia, UsuarioId = OutroUsuario, NomeConta = "Conta de outro usuário" });
        db.Categoria.AddRange(
            new Categoria { Id = _categoria, UsuarioId = UsuarioId, NomeCategoria = "Internet" },
            new Categoria { Id = _categoriaAlheia, UsuarioId = OutroUsuario, NomeCategoria = "Internet" });
        db.SubCategoria.Add(new SubCategoria { Id = _subcategoriaAlheia, CategoriaId = _categoriaAlheia });
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task ReceitaFuturaPreservaADataInformadaEPedeDataDaOperacao()
    {
        Extrair(e =>
        {
            e["tipo"] = "receita";
            e["situacao"] = "pendente";
            e["dataOperacao"] = null;
            e["dataEfetivacao"] = null;
            e["dataPrevista"] = "15 de janeiro de 2027";
            e["valor"] = 3000;
        });

        var proposta = await Interpretar("Vou receber R$ 3.000 de férias em 15 de janeiro de 2027.");
        Assert.Equal(EnumTipoLancamento.Receita, proposta.Tipo);
        Assert.Equal(EnumStatusLancamento.Pendente, proposta.StatusLancamento);
        Assert.Equal(new DateOnly(2027, 1, 15), proposta.DataVencimento);
        Assert.Null(proposta.DataLancamento);
        Assert.Null(proposta.DataEfetivacao);
        Assert.Contains(proposta.Pendencias, p => p.Contains("data da operação"));
        Assert.Empty(await Gravados());
        Assert.Equal(JsonValueKind.Object, _ia.Ultima!.EsquemaRespostaJson!.Value.ValueKind);
        Assert.DoesNotContain(UsuarioId, _ia.Ultima.PromptCompleto);
    }

    [Theory]
    [InlineData("receita", "Já recebi R$ 85 de reembolso ontem.", EnumStatusLancamento.Recebido)]
    [InlineData("despesa", "Paguei R$ 85 de internet ontem.", EnumStatusLancamento.Pago)]
    public async Task ConfirmacaoPreservaDataRealEStatus(string tipo, string texto, EnumStatusLancamento status)
    {
        Extrair(e => e["tipo"] = tipo);
        var proposta = await Interpretar(texto);
        var ontem = DateOnly.FromDateTime(Hoje.AddDays(-1));
        Assert.Equal(ontem, proposta.DataLancamento);
        Assert.Equal(ontem, proposta.DataEfetivacao);
        Assert.Null(proposta.DataVencimento);
        Assert.Equal(status, proposta.StatusLancamento);
        Assert.Empty(await Gravados());

        var dto = Cadastro();
        dto.Tipo = proposta.Tipo!.Value;
        dto.StatusLancamento = status;
        dto.DataEfetivacao = ontem.ToDateTime(TimeOnly.MinValue);
        dto.DataLancamento = dto.DataEfetivacao.Value;
        dto.DataVencimento = dto.DataEfetivacao.Value;
        dto.UsuarioId = OutroUsuario;
        Assert.Equal(HttpStatusCode.OK, (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).StatusCode);
        var lancamento = Assert.Single(await Gravados());
        Assert.Equal(UsuarioId, lancamento.UsuarioId);
        Assert.Equal(status, lancamento.StatusLancamento);
        Assert.Equal(dto.DataEfetivacao, lancamento.DataEfetivacao);
    }

    [Theory]
    [InlineData("R$ 2.400 no total", 2400, 10, "total", "240.00", "240.00")]
    [InlineData("R$ 100 no total", 100, 3, "total", "33.33", "33.34")]
    [InlineData("R$ 25 por parcela", 25, 4, "parcela", "25.00", "25.00")]
    public async Task PreviaEConfirmacaoUsamAsMesmasParcelasEPreservamCentavos(
        string textoValor, int valor, int quantidade, string baseValor, string primeira, string ultima)
    {
        Extrair(e =>
        {
            ConfigurarCompra(e);
            e["valor"] = valor;
            e["quantidadeParcelas"] = quantidade;
            e["baseValor"] = baseValor;
        });
        var proposta = await Interpretar($"Comprei um celular hoje no cartão Nubank por {textoValor} em {quantidade} parcelas.");
        Assert.Equal(_cartao, Assert.Single(proposta.OpcoesCartao).Id);
        Assert.Equal(EnumStatusLancamento.Pendente, proposta.StatusLancamento);
        var dto = Cadastro();
        dto.Valor = proposta.ValorTotal!.Value;
        dto.FrequenciaLancamento = EnumTipoFrequenciaLancamento.Parcelado;
        dto.QuantidadeParcelas = quantidade;
        dto.CartaoId = _cartao;
        dto.DataVencimento = default;

        var previa = await LerDados<PreviaLancamentoDTO>(await Enviar("PreverLancamentoPorTexto", dto, proposta.ChaveConfirmacao));
        Assert.Equal(new DateOnly(2027, 1, 15), previa.PrimeiroVencimento);
        Assert.Equal(quantidade, previa.Parcelas.Count);
        Assert.Equal(decimal.Parse(primeira, System.Globalization.CultureInfo.InvariantCulture), previa.Parcelas.First().Valor);
        Assert.Equal(decimal.Parse(ultima, System.Globalization.CultureInfo.InvariantCulture), previa.Parcelas.Last().Valor);
        Assert.Equal(dto.Valor, previa.Parcelas.Sum(x => x.Valor));
        Assert.Empty(await Gravados());
        Assert.Equal(1, _ia.Chamadas);

        dto.DataVencimento = previa.PrimeiroVencimento.ToDateTime(TimeOnly.MinValue);
        var resposta = await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao);
        resposta.EnsureSuccessStatusCode();
        // O reenvio preserva o cadastro que venceu a primeira confirmação.
        dto.Valor += 1;
        (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).EnsureSuccessStatusCode();
        var gravados = (await Gravados()).OrderBy(x => x.NumeroParcela).ToArray();
        Assert.Equal(quantidade, gravados.Length);
        Assert.All(gravados, x => Assert.Equal(gravados[0].Id, x.GrupoParcelamentoId));
        Assert.Equal(previa.Parcelas.Select(x => (x.Numero, x.Valor, x.Vencimento)),
            gravados.Select(x => (x.NumeroParcela!.Value, x.Valor, DateOnly.FromDateTime(x.DataVencimento))));
        Assert.All(gravados, x => Assert.Equal(EnumStatusLancamento.Pendente, x.StatusLancamento));
    }

    [Fact]
    public async Task ConfirmacoesSimultaneasGravamUmUnicoGrupoCompleto()
    {
        Extrair(ConfigurarCompra);
        var proposta = await Interpretar("Comprei hoje no cartão Nubank por R$ 85 no total em 3 parcelas.");
        var dto = Cadastro();
        dto.CartaoId = _cartao;
        dto.FrequenciaLancamento = EnumTipoFrequenciaLancamento.Parcelado;
        dto.QuantidadeParcelas = 3;
        dto.DataVencimento = new DateTime(2027, 1, 15);

        var respostas = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ =>
            Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)));
        Assert.All(respostas, x => Assert.Equal(HttpStatusCode.OK, x.StatusCode));
        var gravados = await Gravados();
        Assert.Equal(new int?[] { 1, 2, 3 }, gravados.Select(x => x.NumeroParcela).Order());
        Assert.Single(gravados.Select(x => x.GrupoParcelamentoId).Distinct());
        Assert.Equal(dto.Valor, gravados.Sum(x => x.Valor));
    }

    [Fact]
    public async Task ConfirmacaoRecusaClassificacaoOmitidaNoJson()
    {
        var proposta = await Interpretar("Paguei R$ 85 de internet ontem.");
        var dto = new
        {
            valor = 85,
            descricao = "Internet",
            dataLancamento = "2026-12-30",
            dataVencimento = "2026-12-30",
            tipo = EnumTipoLancamento.Despesa,
            frequenciaLancamento = EnumTipoFrequenciaLancamento.Pontual
        };
        Assert.Equal(HttpStatusCode.BadRequest, (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).StatusCode);
        Assert.Empty(await Gravados());
    }

    [Fact]
    public async Task EdicaoRecalculaVencimentoERetornoDesatualizadoNaoGrava()
    {
        var proposta = await Interpretar("Paguei R$ 85 de internet ontem.");
        var dto = Cadastro();
        dto.CartaoId = _cartao;
        dto.DataLancamento = new DateTime(2026, 12, 9);
        var anterior = await LerDados<PreviaLancamentoDTO>(await Enviar("PreverLancamentoPorTexto", dto, proposta.ChaveConfirmacao));
        Assert.Equal(new DateOnly(2026, 12, 15), anterior.PrimeiroVencimento);

        dto.DataLancamento = new DateTime(2026, 12, 10);
        dto.DataVencimento = anterior.PrimeiroVencimento.ToDateTime(TimeOnly.MinValue);
        Assert.Equal(HttpStatusCode.BadRequest, (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).StatusCode);
        var atual = await LerDados<PreviaLancamentoDTO>(await Enviar("PreverLancamentoPorTexto", dto, proposta.ChaveConfirmacao));
        Assert.Equal(new DateOnly(2027, 1, 15), atual.PrimeiroVencimento);
        Assert.Empty(await Gravados());
        Assert.Equal(1, _ia.Chamadas);
    }

    [Fact]
    public async Task AmbiguidadeDeValorMantemTotalAusenteEImpedeSalvarAPropostaIncompleta()
    {
        Extrair(e => { ConfigurarCompra(e); e["baseValor"] = "ambigua"; });
        var proposta = await Interpretar("Comprei um celular hoje no Nubank por R$ 85 em 3 parcelas.");
        Assert.Null(proposta.ValorTotal);
        Assert.Contains(proposta.Pendencias, p => p.Contains("valor total ou o valor de cada parcela"));
        var dto = Cadastro();
        dto.Valor = 0;
        Assert.Equal(HttpStatusCode.BadRequest, (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).StatusCode);
        Assert.Empty(await Gravados());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("15/01")]
    [InlineData("15 de janeiro")]
    [InlineData("15/01/2027")]
    public async Task DataOmitidaIncompletaOuInventadaPermaneceAusente(string? data)
    {
        Extrair(e => e["dataOperacao"] = data);
        var proposta = await Interpretar("Paguei R$ 85 pela internet em 15/01.");
        Assert.Null(proposta.DataLancamento);
        Assert.Contains(proposta.Pendencias, p => p.Contains("incluindo o ano"));
    }

    [Fact]
    public async Task CartaoInexistenteOuAmbiguoExigeEscolhaEFiltraPorTitular()
    {
        Extrair(e => { ConfigurarCompra(e); e["cartao"] = "Inexistente"; });
        var semCartao = await Interpretar("Comprei hoje no cartão Inexistente.");
        Assert.Empty(semCartao.OpcoesCartao);
        Assert.True(semCartao.UsaCartao);
        Assert.Equal(HttpStatusCode.BadRequest, (await Enviar("CadastrarLancamento", Cadastro(), semCartao.ChaveConfirmacao)).StatusCode);

        await using var escopo = _host.Services.CreateAsyncScope();
        var db = escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var segundo = CriarCartao(Guid.NewGuid(), UsuarioId);
        db.Cartao.Add(segundo);
        await db.SaveChangesAsync();

        Extrair(ConfigurarCompra);
        var doisCartoes = await Interpretar("Comprei hoje no cartão Nubank.");
        Assert.Equal(2, doisCartoes.OpcoesCartao.Count);
        Assert.DoesNotContain(doisCartoes.OpcoesCartao, x => x.Id == _cartaoAlheio);
        Assert.Contains(doisCartoes.Pendencias, p => p.Contains("correspondências"));
        Assert.Empty(await Gravados());
    }

    [Theory]
    [InlineData("cartao")]
    [InlineData("conta")]
    [InlineData("categoria")]
    [InlineData("subcategoria")]
    public async Task ConfirmacaoRecusaRegistrosDeOutroUsuario(string vinculo)
    {
        var proposta = await Interpretar("Paguei R$ 85 de internet ontem.");
        Assert.Equal(_categoria, proposta.CategoriaSugeridaId);
        var dto = Cadastro();
        switch (vinculo)
        {
            case "cartao": dto.CartaoId = _cartaoAlheio; break;
            case "conta": dto.ContaId = _contaAlheia; break;
            case "categoria": dto.CategoriaId = _categoriaAlheia; break;
            case "subcategoria": dto.CategoriaId = _categoria; dto.SubCategoriaId = _subcategoriaAlheia; break;
        }
        Assert.Equal(HttpStatusCode.BadRequest, (await Enviar("CadastrarLancamento", dto, proposta.ChaveConfirmacao)).StatusCode);
        Assert.Empty(await Gravados());
    }

    [Fact]
    public async Task AutenticacaoEChaveSaoVinculadasAoTitular()
    {
        var semSessao = await Enviar("InterpretarTexto", new { texto = "Paguei internet" }, usuario: null);
        Assert.Equal(HttpStatusCode.Unauthorized, semSessao.StatusCode);
        Assert.Equal(0, _ia.Chamadas);
        var proposta = await Interpretar("Paguei R$ 85 de internet ontem.");
        var outroUsuario = await Enviar("CadastrarLancamento", Cadastro(), proposta.ChaveConfirmacao, OutroUsuario);
        Assert.Equal(HttpStatusCode.BadRequest, outroUsuario.StatusCode);
        Assert.Empty(await Gravados());
    }

    [Theory]
    [InlineData("multipla", "Paguei internet e recebi o salário.", "separadamente")]
    [InlineData("hipotetica", "E se eu comprar um carro?", "deseja registrar")]
    public async Task IntencaoSemOperacaoUnicaNaoEmiteChave(string intencao, string texto, string orientacao)
    {
        Extrair(e => e["intencao"] = intencao);
        var resposta = await Enviar("InterpretarTexto", new { texto });
        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
        var json = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(orientacao, json.GetProperty("mensagemUsuario").GetString());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("dados").ValueKind);
        Assert.Empty(await Gravados());
    }

    [Theory]
    [InlineData("texto inválido")]
    [InlineData("{\"intencao\":\"unica\"}")]
    [InlineData("{\"intencao\":\"unica\",\"cartaoId\":\"inventado\"}")]
    public async Task RespostaInvalidaDaIaFalhaSemPersistir(string resposta)
    {
        _ia.Resposta = new RespostaIA { Sucesso = true, Conteudo = resposta };
        Assert.Equal(HttpStatusCode.BadGateway, (await Enviar("InterpretarTexto", new { texto = "Paguei internet" })).StatusCode);
        Assert.Empty(await Gravados());
    }

    [Theory]
    [InlineData(CategoriaErroIA.Timeout, HttpStatusCode.GatewayTimeout)]
    [InlineData(CategoriaErroIA.Transiente, HttpStatusCode.ServiceUnavailable)]
    public async Task FalhaDoProvedorNaoPersiste(CategoriaErroIA erro, HttpStatusCode status)
    {
        _ia.Resposta = new RespostaIA { Sucesso = false, CategoriaErro = erro };
        Assert.Equal(status, (await Enviar("InterpretarTexto", new { texto = "Paguei internet" })).StatusCode);
        Assert.Empty(await Gravados());
    }

    [Fact]
    public async Task CadastroManualPreservaStatusInicialPendente()
    {
        var dto = Cadastro();
        dto.StatusLancamento = EnumStatusLancamento.Pago;
        dto.DataEfetivacao = Hoje;
        (await Enviar("CadastrarLancamento", dto)).EnsureSuccessStatusCode();
        var lancamento = Assert.Single(await Gravados());
        Assert.Equal(EnumStatusLancamento.Pendente, lancamento.StatusLancamento);
        Assert.Null(lancamento.DataEfetivacao);
    }

    private void Extrair(Action<JsonObject> alterar)
    {
        var objeto = JsonNode.Parse(ProvedorSimulado.ExtracaoPadrao)!.AsObject();
        alterar(objeto);
        _ia.Resposta = new RespostaIA { Sucesso = true, Conteudo = objeto.ToJsonString() };
    }

    private static void ConfigurarCompra(JsonObject e)
    {
        e["descricao"] = "Celular";
        e["parcelado"] = true;
        e["quantidadeParcelas"] = 3;
        e["dataOperacao"] = "hoje";
        e["dataEfetivacao"] = null;
        e["usaCartao"] = true;
        e["cartao"] = "Nubank";
        e["categoria"] = null;
    }

    private static CadastrarLancamentoDTO Cadastro() => new()
    {
        UsuarioId = UsuarioId, Valor = 85m, Descricao = "Internet",
        Tipo = EnumTipoLancamento.Despesa, FrequenciaLancamento = EnumTipoFrequenciaLancamento.Pontual,
        StatusLancamento = EnumStatusLancamento.Pendente, DataLancamento = Hoje, DataVencimento = Hoje,
        ContaId = null, CartaoId = null, CategoriaId = null, SubCategoriaId = null
    };

    private static Cartao CriarCartao(Guid id, string usuarioId) => new()
    {
        Id = id, UsuarioId = usuarioId, NomeCartao = "Nubank", Instituicao = "Nubank",
        DiaFechamento = "10", DiaVencimento = "15", Tipo = EnumTipoCartao.Credito
    };

    private async Task<List<Lancamento>> Gravados()
    {
        await using var escopo = _host.Services.CreateAsyncScope();
        return await escopo.ServiceProvider.GetRequiredService<ApplicationDbContext>().Lancamento.AsNoTracking().ToListAsync();
    }

    private async Task<HttpResponseMessage> Enviar(string rota, object dados, string? chave = null, string? usuario = UsuarioId)
    {
        using var mensagem = new HttpRequestMessage(HttpMethod.Post, Api + rota) { Content = JsonContent.Create(dados) };
        if (chave is not null) mensagem.Headers.Add("X-Confirmacao-Lancamento", chave);
        if (usuario is not null) mensagem.Headers.Add("X-Usuario-Teste", usuario);
        return await _http.SendAsync(mensagem);
    }

    private async Task<PropostaLancamentoDTO> Interpretar(string texto) =>
        await LerDados<PropostaLancamentoDTO>(await Enviar("InterpretarTexto", new { texto }));

    private static async Task<T> LerDados<T>(HttpResponseMessage resposta)
    {
        resposta.EnsureSuccessStatusCode();
        var json = await resposta.Content.ReadFromJsonAsync<JsonElement>();
        return json.GetProperty("dados").Deserialize<T>(new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
    }

    public async Task DisposeAsync()
    {
        _http.Dispose();
        await _host.DisposeAsync();
        await _ancora.DisposeAsync();
    }

    private sealed class RelogioFixo : TimeProvider
    {
        public override TimeZoneInfo LocalTimeZone =>
            TimeZoneInfo.CreateCustomTimeZone("UTC-3", TimeSpan.FromHours(-3), "UTC-3", "UTC-3");

        public override DateTimeOffset GetUtcNow() => new(2027, 1, 1, 1, 0, 0, TimeSpan.Zero);
    }

    private sealed class AutenticacaoSintetica(IOptionsMonitor<AuthenticationSchemeOptions> opcoes,
        ILoggerFactory logger, UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(opcoes, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var usuario = Request.Headers["X-Usuario-Teste"].ToString();
            if (string.IsNullOrEmpty(usuario)) return Task.FromResult(AuthenticateResult.NoResult());
            var claims = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, usuario)], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(claims), Scheme.Name)));
        }
    }

    private sealed class ProvedorSimulado : IProvedorIA
    {
        public const string ExtracaoPadrao = """
            {
              "intencao": "unica", "tipo": "despesa", "descricao": "Internet",
              "valor": 85, "baseValor": "total", "parcelado": false, "quantidadeParcelas": null,
              "dataOperacao": "ontem", "dataPrevista": null, "dataEfetivacao": "ontem", "situacao": "realizada",
              "usaCartao": false, "cartao": null, "usaConta": false, "conta": null, "categoria": "Internet"
            }
            """;

        public RespostaIA Resposta { get; set; } = new() { Sucesso = true, Conteudo = ExtracaoPadrao };
        public RequisicaoIA? Ultima { get; private set; }
        public int Chamadas { get; private set; }

        public Task<RespostaIA> GerarRespostaAsync(RequisicaoIA requisicao, CancellationToken cancellationToken)
        {
            Ultima = requisicao;
            Chamadas++;
            return Task.FromResult(Resposta);
        }
    }
}