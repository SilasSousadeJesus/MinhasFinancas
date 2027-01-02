using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.DTOs.PerfilFinanceiro;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Indicadores;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class PerfilFinanceiroTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private static readonly DateTime Hoje = new(2027, 3, 14);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private SqliteConnection _ancora = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        await using var db = Contexto();
        await db.Database.EnsureCreatedAsync();
        db.Users.Add(new Usuario { Id = Titular });
        await db.SaveChangesAsync();
    }

    public async Task DisposeAsync() => await _ancora.DisposeAsync();

    [Fact]
    public void ComparaCadaMetaELimiteComOMes()
    {
        var leitura = Ler(Analise(20m, 6, 100m, 50000m, 60m, 40m));

        Assert.Equal((5, 2), (leitura.Definidos, leitura.EmDia));
        Confere(leitura, CodigoItemPerfilFinanceiro.Economia, "20% da renda", "R$\u00a02.000,00 por mês", "30%", "Em março, sobram R$\u00a03.000,00.", "Acima da meta");
        Confere(leitura, CodigoItemPerfilFinanceiro.Reserva, "6 meses de despesas", "R$\u00a042.000,00", "2 meses", "Você tem R$\u00a014.000,00. Faltam R$\u00a028.000,00.", "Em andamento");
        Confere(leitura, CodigoItemPerfilFinanceiro.Patrimonio, "R$\u00a050.000,00", "Bens menos dívidas", "48%", "Você tem R$\u00a024.000,00. Faltam R$\u00a026.000,00.", "Em andamento");
        Confere(leitura, CodigoItemPerfilFinanceiro.Gastos, "até 60% da renda", "R$\u00a06.000,00 por mês", "70%", "Em março, as despesas somam R$\u00a07.000,00. Passam R$\u00a01.000,00 do limite.", "Acima do limite");
        // O financiamento de R$ 10.000 pesa 35%: 3.500 sobre 34.000.
        Confere(leitura, CodigoItemPerfilFinanceiro.Dividas, "até 40% do que você tem", "Financiamentos pesam menos nesta conta", "10,3%", "Você deve R$\u00a010.000,00 e tem R$\u00a034.000,00.", "Dentro do limite");
        Assert.Equal((70m, 60m), (Item(leitura, CodigoItemPerfilFinanceiro.Gastos).Barra, Item(leitura, CodigoItemPerfilFinanceiro.Gastos).Marcador));
    }

    [Fact]
    public void UsaOsMesmosValoresDosIndicadores()
    {
        var contexto = Analise(20m, 6, 50m, 50000m, 60m, 40m);
        var calculadores = typeof(ICalculadorIndicadorFinanceiro).Assembly.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(ICalculadorIndicadorFinanceiro).IsAssignableFrom(t))
            .Select(t => (ICalculadorIndicadorFinanceiro)Activator.CreateInstance(t)!);
        var painel = new IndicadoresFinanceirosService(calculadores).Calcular(contexto);
        var leitura = Ler(contexto);

        // 50% de 6 meses equivale a 3 meses.
        Assert.Equal(3m, Item(leitura, CodigoItemPerfilFinanceiro.Reserva).Alvo);
        Assert.Equal(ConstrutorLeituraSaudeFinanceira.Reais(painel.ReservaEmergenciaAtual.ValorIdeal), Item(leitura, CodigoItemPerfilFinanceiro.Reserva).Detalhe);
        Assert.Equal(ConstrutorLeituraSaudeFinanceira.Percentual(painel.PercentualEconomia.ValorAtual), Item(leitura, CodigoItemPerfilFinanceiro.Economia).Hoje);
        Assert.Equal(ConstrutorLeituraSaudeFinanceira.Percentual(painel.ComprometimentoRenda.ValorAtual), Item(leitura, CodigoItemPerfilFinanceiro.Gastos).Hoje);
        Assert.Equal(ConstrutorLeituraSaudeFinanceira.Percentual(painel.Endividamento.ValorAtual), Item(leitura, CodigoItemPerfilFinanceiro.Dividas).Hoje);
    }

    [Fact]
    public void SemDadosNaoInventaResultado()
    {
        var contexto = Analise(20m, 6, 100m, 50000m, 60m, 40m);
        contexto.Lancamentos = [];
        contexto.Ativos = [];
        contexto.Passivos = [];
        var leitura = Ler(contexto);

        Assert.Equal((5, 0), (leitura.Definidos, leitura.EmDia));
        Assert.All(leitura.Itens.Where(x => x.Codigo != CodigoItemPerfilFinanceiro.Patrimonio), x =>
        {
            Assert.Equal(SituacaoItemPerfilFinanceiro.SemDados, x.Situacao);
            Assert.Null(x.Hoje);
            Assert.Null(x.Barra);
        });
    }

    [Fact]
    public void MetaZeradaFicaADefinirENaoContaNoPlacar()
    {
        var leitura = Ler(Analise(0m, 0, 100m, null, 0m, 0m));

        Assert.Equal((0, 0), (leitura.Definidos, leitura.EmDia));
        Assert.All(leitura.Itens, x => Assert.Equal((SituacaoItemPerfilFinanceiro.SemAlvo, "A definir"), (x.Situacao, x.Rotulo)));
        Assert.Equal("30%", Item(leitura, CodigoItemPerfilFinanceiro.Economia).Hoje);
    }

    [Fact]
    public void LimiteEMetaExatosContamComoEmDiaEMesNoVermelhoApareceNaFrase()
    {
        var exato = Ler(Analise(30m, 2, 100m, 24000m, 70m, 40m));
        Assert.Equal(5, exato.EmDia);
        Assert.Equal("Na meta", Item(exato, CodigoItemPerfilFinanceiro.Economia).Rotulo);

        var vermelho = Analise(20m, 6, 100m, null, 60m, 40m);
        vermelho.Lancamentos = [Lancamento(EnumTipoLancamento.Receita, 1000m), Lancamento(EnumTipoLancamento.Despesa, 1500m)];
        var item = Item(Ler(vermelho), CodigoItemPerfilFinanceiro.Economia);
        Assert.Equal("Em março, as despesas passam da renda em R$\u00a0500,00.", item.Frase);
        Assert.Equal((SituacaoItemPerfilFinanceiro.Fora, (decimal?)0m), (item.Situacao, item.Barra));
        Assert.Equal("150%", Item(Ler(vermelho), CodigoItemPerfilFinanceiro.Gastos).Hoje);
    }

    [Fact]
    public async Task HistoricoDizSoOQueMudouEEscondeOTextoDoSistema()
    {
        var inicial = await Visao();
        Assert.True(inicial.UsaPerfilFinanceiroInicial);
        Assert.Null(inicial.ConfiguracaoVigente!.Observacao);
        Assert.Equal(["Perfil criado com os valores sugeridos"], Assert.Single(inicial.Mudancas).Textos);

        var confirmado = await Salvar(Dados());
        Assert.False(confirmado.UsaPerfilFinanceiroInicial);
        Assert.Equal(["Valores sugeridos confirmados"], confirmado.Mudancas[0].Textos);

        var alterado = await Salvar(Dados(x => { x.MesesReservaEmergenciaDesejados = 3; x.PatrimonioLiquidoAlvo = 1000m; x.Observacao = "Foco na reserva"; }));
        Assert.Equal(
            ["Meta de reserva de 6 meses para 3 meses", "Meta de patrimônio definida em R$\u00a01.000,00", "Anotação criada"],
            alterado.Mudancas[0].Textos);
        Assert.Equal(DateTimeKind.Utc, alterado.Mudancas[0].Data.Kind);
        Assert.Equal(3, alterado.Mudancas.Count);

        var semLimite = await Salvar(Dados(x => { x.MesesReservaEmergenciaDesejados = 3; x.PatrimonioLiquidoAlvo = 1000m; x.Observacao = "Foco na reserva"; x.PercentualMaximoEndividamento = 0m; }));
        Assert.Equal(["Limite de dívidas removido, antes em 50%"], semLimite.Mudancas[0].Textos);

        // Salvar sem mudança não cria outra versão.
        Assert.Equal(4, (await Salvar(Dados(x => { x.MesesReservaEmergenciaDesejados = 3; x.PatrimonioLiquidoAlvo = 1000m; x.Observacao = "Foco na reserva"; x.PercentualMaximoEndividamento = 0m; }))).Historico.Count);

        // O investimento mínimo saiu da tela, mas continua guardado.
        Assert.Equal(10m, alterado.ConfiguracaoVigente!.PercentualMinimoInvestimento);
    }

    [Fact]
    public async Task SimularMostraOResultadoSemGravar()
    {
        await Visao();
        var retorno = await Servico().SimularConfiguracaoAsync(Titular, Dados(x => x.PercentualEconomiaMensalDesejado = 40m));

        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        var item = Item((LeituraPerfilFinanceiro)retorno.Dados!, CodigoItemPerfilFinanceiro.Economia);
        Assert.Equal(("40% da renda", "Abaixo da meta"), (item.Resumo, item.Rotulo));

        var depois = await Visao();
        Assert.Equal(20m, depois.ConfiguracaoVigente!.PercentualEconomiaMensalDesejado);
        Assert.Single(depois.Historico);
        Assert.False((await Servico().SimularConfiguracaoAsync(Titular, Dados(x => x.PercentualEconomiaMensalDesejado = -1m))).Sucesso);
    }

    private static void Confere(LeituraPerfilFinanceiro leitura, CodigoItemPerfilFinanceiro codigo, string resumo, string detalhe, string hoje, string frase, string rotulo)
    {
        var item = Item(leitura, codigo);
        Assert.Equal((resumo, detalhe, hoje, frase, rotulo), (item.Resumo, item.Detalhe, item.Hoje, item.Frase, item.Rotulo));
    }

    private static ItemPerfilFinanceiro Item(LeituraPerfilFinanceiro leitura, CodigoItemPerfilFinanceiro codigo) => leitura.Itens.Single(x => x.Codigo == codigo);

    private static LeituraPerfilFinanceiro Ler(ContextoAnaliseFinanceira contexto) => ConstrutorLeituraPerfilFinanceiro.Construir(contexto);

    /// <summary>Renda de 10.000, despesas de 7.000, 14.000 guardados, carro de 20.000 e financiamento de 10.000.</summary>
    private static ContextoAnaliseFinanceira Analise(decimal economia, int meses, decimal reserva, decimal? alvo, decimal gastos, decimal dividas) => new()
    {
        DataReferencia = Hoje,
        Lancamentos = [Lancamento(EnumTipoLancamento.Receita, 10000m), Lancamento(EnumTipoLancamento.Despesa, 7000m)],
        Ativos = [Bem(EnumBemPatrimonial.DinheiroEmConta, 14000m), Bem(EnumBemPatrimonial.Automovel, 20000m)],
        Passivos = [new() { Tipo = EnumPassivo.Financiamento, DataPermanencia = [new() { Valor = 10000m, DataPermanencia = Hoje }] }],
        ConfiguracaoPerfilFinanceiro = new()
        {
            PercentualEconomiaMensalDesejado = economia, MesesReservaEmergenciaDesejados = meses, PercentualReservaEmergenciaDesejado = reserva,
            PatrimonioLiquidoAlvo = alvo, PercentualMaximoComprometimentoRenda = gastos, PercentualMaximoEndividamento = dividas
        }
    };

    private static Lancamento Lancamento(EnumTipoLancamento tipo, decimal valor) => new()
    {
        Tipo = tipo, Valor = valor, DataVencimento = Hoje.AddDays(-3), DataEfetivacao = Hoje.AddDays(-3),
        StatusLancamento = tipo == EnumTipoLancamento.Receita ? EnumStatusLancamento.Recebido : EnumStatusLancamento.Pago
    };

    private static BemPatrimonial Bem(EnumBemPatrimonial tipo, decimal valor) => new() { Tipo = tipo, DataPermanencia = [new() { Valor = valor, DataPermanencia = Hoje }] };

    private static SalvarPerfilFinanceiroDTO Dados(Action<SalvarPerfilFinanceiroDTO>? mudar = null)
    {
        var dados = new SalvarPerfilFinanceiroDTO
        {
            PercentualEconomiaMensalDesejado = 20m, PercentualReservaEmergenciaDesejado = 100m, MesesReservaEmergenciaDesejados = 6,
            PercentualMaximoComprometimentoRenda = 50m, PercentualMaximoEndividamento = 50m, PercentualMinimoInvestimento = 10m, PatrimonioLiquidoAlvo = 0m
        };
        mudar?.Invoke(dados);
        return dados;
    }

    private async Task<VisaoGeralPerfilFinanceiroDTO> Visao() => Abrir(await Servico().BuscarVisaoGeralAsync(Titular));

    private async Task<VisaoGeralPerfilFinanceiroDTO> Salvar(SalvarPerfilFinanceiroDTO dados) => Abrir(await Servico().SalvarConfiguracaoAsync(Titular, dados));

    private static VisaoGeralPerfilFinanceiroDTO Abrir(RetornoGenerico retorno)
    {
        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        var visao = (VisaoGeralPerfilFinanceiroDTO)retorno.Dados!;
        Assert.NotNull(visao.Leitura);
        return visao;
    }

    private PerfilFinanceiroAppService Servico()
    {
        var repositorio = new PerfilFinanceiroRepository(Contexto());
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        var analise = new Mock<IAnaliseFinanceiraAppService>();
        analise.Setup(x => x.BuscarContextoAnaliseInternoAsync(It.IsAny<string>(), It.IsAny<DateTime?>()))
            .ReturnsAsync(() => Analise(20m, 6, 100m, 0m, 50m, 50m));
        return new(usuarios.Object, repositorio, new PerfilFinanceiroInicialService(repositorio), analise.Object);
    }

    private ApplicationDbContext Contexto() => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);
}
