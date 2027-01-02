using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Lancamento;
using MinhasFinancas.Application.DTOs.Patrimonio;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class PatrimonioTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private const string Outro = "outro";
    private static readonly DateTime Hoje = new(2027, 3, 14);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly Guid _conta = Guid.NewGuid();
    private readonly Guid _categoria = Guid.NewGuid();
    private readonly Guid _carro = Guid.NewGuid();
    private readonly Guid _divida = Guid.NewGuid();
    private readonly Guid _bemAlheio = Guid.NewGuid();
    private SqliteConnection _ancora = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        await using var db = Contexto();
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(new Usuario { Id = Titular }, new Usuario { Id = Outro });
        db.Categoria.Add(new Categoria { Id = _categoria, UsuarioId = Titular });
        db.Conta.AddRange(
            new Conta { Id = _conta, UsuarioId = Titular, NomeConta = "Principal", Saldo = 1000m },
            new Conta { Id = Guid.NewGuid(), UsuarioId = Titular, NomeConta = "Segunda", Saldo = 500m },
            new Conta { Id = Guid.NewGuid(), UsuarioId = Outro, NomeConta = "Alheia", Saldo = 9000m });
        // Sem item de investimento: antes disso, depósitos e saques não chegavam à conta.
        db.BemPatrimonial.AddRange(
            Bem("Dinheiro em Conta", EnumBemPatrimonial.DinheiroEmConta, new(2026, 10, 1), (new(2026, 10, 1), 77m)),
            Bem("Carro", EnumBemPatrimonial.Automovel, new(2026, 10, 1), [(new(2026, 10, 1), 30000m)], _carro),
            Bem("Casa alheia", EnumBemPatrimonial.Imovel, new(2026, 10, 1), [(new(2026, 10, 1), 1m)], _bemAlheio, Outro));
        db.Passivo.Add(Divida(_divida, new(2026, 10, 1), (new(2026, 10, 1), 10000m)));
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task DinheiroEmContaEASomaDosSaldosEOSaldoNaoContaDuasVezes()
    {
        Assert.Equal(1500m, await DinheiroNaTela());

        var pagamento = await Gravar(EnumTipoLancamento.Despesa, 200m);
        Assert.True((await Lancamentos().EfetivarLancamentoAsync(Titular, pagamento)).Sucesso);
        Assert.Equal(1300m, await DinheiroNaTela());

        Assert.True((await Lancamentos().DesfazerEfetivacaoAsync(Titular, new DesfazerEfetivacaoDTO { LancamentoIds = [pagamento] })).Sucesso);
        Assert.Equal(1500m, await DinheiroNaTela());

        Assert.True((await Cadastrar(EnumTipoLancamento.Deposito, 100m)).Sucesso);
        Assert.Equal(1600m, await DinheiroNaTela());
        Assert.True((await Cadastrar(EnumTipoLancamento.Saque, 50m)).Sucesso);
        Assert.Equal(1550m, await DinheiroNaTela());

        // O valor guardado antes da mudança continua no banco.
        await using var db = Contexto();
        var registro = Assert.Single(await db.BemPatrimonial.Where(x => x.Tipo == EnumBemPatrimonial.DinheiroEmConta)
            .SelectMany(x => x.DataPermanencia).ToListAsync());
        Assert.Equal(77m, registro.Valor);
    }

    [Fact]
    public async Task VisaoGeralUsaOMesmoTotalEmTodosOsCampos()
    {
        var visao = await Visao();
        Assert.Equal(31500m, visao.Leitura!.TotalTem);
        Assert.Equal(visao.Resumo.PatrimonioLiquido, visao.Leitura.Liquido);
        Assert.Equal(21500m, visao.Leitura.Liquido);
        Assert.Null(visao.Leitura.Meta);
    }

    [Fact]
    public void SemContasOValorInformadoContinuaValendo()
    {
        var leitura = Ler([Bem("Carteira", EnumBemPatrimonial.DinheiroEmConta, new(2027, 3, 1), (new(2027, 3, 1), 300m))]);
        var item = Assert.Single(leitura.Tem);
        Assert.False(item.Automatico);
        Assert.Equal(300m, item.Valor);
    }

    [Fact]
    public void HistoricoVoltaOsMovimentosDaContaEUsaOValorDeCadaMes()
    {
        var conta = new Conta { Id = _conta, Saldo = 1000m };
        var recebido = new Lancamento { Tipo = EnumTipoLancamento.Receita, Valor = 400m, StatusLancamento = EnumStatusLancamento.Recebido, DataEfetivacao = new(2027, 3, 5) };
        recebido.AplicarSaldoNaConta(_conta);
        var deposito = new Lancamento { Tipo = EnumTipoLancamento.Deposito, Valor = 100m, ContaId = _conta, DataEfetivacao = new(2027, 2, 10) };
        var bens = new[]
        {
            Bem("Dinheiro", EnumBemPatrimonial.DinheiroEmConta, new(2027, 1, 5), (new(2027, 1, 5), 0m)),
            Bem("Carro", EnumBemPatrimonial.Automovel, new(2027, 1, 5), (new(2027, 1, 5), 20000m), (new(2027, 3, 2), 19000m))
        };

        var leitura = Ler(bens, [], new DinheiroNasContas([conta], [recebido, deposito]), 40000m);

        Assert.Equal([20500m, 20600m, 20000m], leitura.Meses.Select(x => x.Valor));
        Assert.Equal(-600m, leitura.Variacao);
        Assert.Equal(new MetaPatrimonio(40000m, 50m, 20000m), leitura.Meta);
        Assert.Equal([500m, 600m, 1000m], leitura.Tem.Single(x => x.Automatico).Historico.Select(x => x.Valor));
    }

    [Fact]
    public void AvisaSobreValorParadoEIgnoraARotinaAnual()
    {
        var leitura = Ler(
        [
            Bem("Parado", EnumBemPatrimonial.Automovel, new(2026, 10, 10), (new(2026, 10, 10), 10m), (new(2027, 1, 1), 10m)),
            Bem("Quase", EnumBemPatrimonial.Outro, new(2026, 12, 15), (new(2026, 12, 15), 10m)),
            Bem("Zerado", EnumBemPatrimonial.Investimento, new(2026, 1, 1), (new(2026, 1, 1), 0m)),
            Bem("Cadastro com data antiga", EnumBemPatrimonial.Outro, new(2027, 3, 1), (new(2020, 1, 1), 10m))
        ]);

        int? Parado(string nome) => leitura.Tem.Single(x => x.Nome == nome).MesesSemAtualizar;
        Assert.Equal(5, Parado("Parado"));
        Assert.Null(Parado("Quase"));
        Assert.Null(Parado("Zerado"));
        Assert.Null(Parado("Cadastro com data antiga"));
    }

    [Fact]
    public void MostraNoMaximoDozeMesesEDivideOsPercentuais()
    {
        var leitura = Ler(
        [
            Bem("Casa", EnumBemPatrimonial.Imovel, new(2024, 1, 1), (new(2024, 1, 1), 75m)),
            Bem("Carro", EnumBemPatrimonial.Automovel, new(2024, 1, 1), (new(2024, 1, 1), 25m))
        ]);
        Assert.Equal(12, leitura.Meses.Count);
        Assert.Equal((2026, 4), (leitura.Meses[0].Ano, leitura.Meses[0].Mes));
        Assert.Equal([75m, 25m], leitura.Tem.Select(x => x.Percentual));
        Assert.Equal(6, leitura.Tem[0].Historico.Count);
    }

    [Fact]
    public async Task AtualizaVariosValoresDeUmaVezESoOsDaPessoa()
    {
        Assert.False((await Patrimonio().AtualizarValoresAsync(Titular, [new() { Id = _carro, Valor = 1m }, new() { Id = _bemAlheio, Valor = 1m }])).Sucesso);
        Assert.False((await Patrimonio().AtualizarValoresAsync(Titular, [new() { Id = _carro, Valor = -1m }])).Sucesso);
        Assert.Equal(5, Item((await Visao()).Leitura!, _carro).MesesSemAtualizar);

        Assert.True((await Patrimonio().AtualizarValoresAsync(Titular, [new() { Id = _carro, Valor = 30000m }, new() { Id = _divida, Valor = 9000m }])).Sucesso);
        var leitura = (await Visao()).Leitura!;
        Assert.Null(Item(leitura, _carro).MesesSemAtualizar);
        Assert.Equal(Hoje, Item(leitura, _carro).AtualizadoEm);
        Assert.Equal(9000m, Item(leitura, _divida).Valor);
        Assert.Equal(1000m, leitura.Variacao);
    }

    [Fact]
    public async Task RemoverPreservaOHistoricoEDesfazerDevolveOValor()
    {
        Assert.False((await Patrimonio().RemoverItemAsync(Outro, _carro)).Sucesso);
        foreach (var id in new[] { _carro, _divida })
            Assert.True((await Patrimonio().RemoverItemAsync(Titular, id)).Sucesso);

        var removido = (await Visao()).Leitura!;
        Assert.Equal(1500m, removido.Liquido);
        Assert.Equal(21500m, removido.Meses[^2].Valor);
        Assert.Empty(removido.Deve);

        Assert.False((await Patrimonio().RestaurarItemAsync(Outro, _carro)).Sucesso);
        foreach (var id in new[] { _carro, _divida })
            Assert.True((await Patrimonio().RestaurarItemAsync(Titular, id)).Sucesso);
        Assert.Equal(21500m, (await Visao()).Leitura!.Liquido);
    }

    [Fact]
    public void AnaliseDeMesPassadoUsaOSaldoDaquelaData()
    {
        var conta = new Conta { Id = _conta, Saldo = 1000m };
        var deposito = new Lancamento { Tipo = EnumTipoLancamento.Deposito, Valor = 100m, ContaId = _conta, DataEfetivacao = new(2027, 3, 10) };
        var dinheiro = new DinheiroNasContas([conta], [deposito]);
        var bens = new[] { Bem("Dinheiro", EnumBemPatrimonial.DinheiroEmConta, new(2027, 1, 1), (new(2027, 1, 1), 7m)) };

        decimal Valor(DateTime data) => Assert.Single(Assert.Single(dinheiro.Aplicar(bens, data, Hoje)).DataPermanencia!).Valor;
        Assert.Equal(900m, Valor(new(2027, 2, 28)));
        Assert.Equal(1000m, Valor(Hoje));
        Assert.Equal(7m, bens[0].DataPermanencia!.Single().Valor);
    }

    private static ItemPatrimonio Item(LeituraPatrimonio leitura, Guid id) => leitura.Tem.Concat(leitura.Deve).Single(x => x.Id == id);

    private static LeituraPatrimonio Ler(BemPatrimonial[] bens, Passivo[]? dividas = null, DinheiroNasContas? dinheiro = null, decimal alvo = 0m) =>
        new PatrimonioService().Ler(bens, dividas ?? [], dinheiro ?? new DinheiroNasContas([], []), alvo, Hoje);

    private static BemPatrimonial Bem(string nome, EnumBemPatrimonial tipo, DateTime cadastro, params (DateTime Data, decimal Valor)[] valores) =>
        Bem(nome, tipo, cadastro, valores, Guid.NewGuid());

    private static BemPatrimonial Bem(string nome, EnumBemPatrimonial tipo, DateTime cadastro, (DateTime Data, decimal Valor)[] valores, Guid id, string usuario = Titular) =>
        new()
        {
            Id = id, NomeBemPatrimonial = nome, Descricao = "", Tipo = tipo, Ativo = true, UsuarioId = usuario, DataCadastro = cadastro,
            DataPermanencia = valores.Select(x => new PermanenciaBemMaterial { Id = Guid.NewGuid(), BemPatrimonialId = id, DataPermanencia = x.Data, Valor = x.Valor }).ToList()
        };

    private static Passivo Divida(Guid id, DateTime cadastro, params (DateTime Data, decimal Valor)[] valores) =>
        new()
        {
            Id = id, NomePassivo = "Financiamento", Descricao = "", Ativo = true, UsuarioId = Titular, DataCadastro = cadastro,
            DataPermanencia = valores.Select(x => new PermanenciaPassivo { Id = Guid.NewGuid(), PassivoId = id, DataPermanencia = x.Data, Valor = x.Valor }).ToList()
        };

    private async Task<decimal> DinheiroNaTela() => (await Visao()).Leitura!.Tem.Single(x => x.Automatico).Valor;

    private async Task<VisaoGeralPatrimonioDTO> Visao()
    {
        var retorno = await Patrimonio().BuscarVisaoGeralAsync(Titular);
        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        return (VisaoGeralPatrimonioDTO)retorno.Dados!;
    }

    private async Task<Guid> Gravar(EnumTipoLancamento tipo, decimal valor)
    {
        var id = Guid.NewGuid();
        await using var db = Contexto();
        db.Lancamento.Add(new Lancamento { Id = id, UsuarioId = Titular, Tipo = tipo, Valor = valor, ContaId = _conta, DataVencimento = Hoje, DataLancamento = Hoje });
        await db.SaveChangesAsync();
        return id;
    }

    private Task<RetornoGenerico> Cadastrar(EnumTipoLancamento tipo, decimal valor) =>
        Lancamentos().CadastrarElementoAsync(new CadastrarLancamentoDTO
        {
            UsuarioId = Titular, Tipo = tipo, Valor = valor, ContaId = _conta, CategoriaId = _categoria, CartaoId = null, SubCategoriaId = null, Descricao = "Movimento", Observacao = "",
            DataVencimento = Hoje, DataEfetivacao = Hoje, StatusLancamento = EnumStatusLancamento.Pago
        });

    private ApplicationDbContext Contexto() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    private static IMapper Mapeador() => new MapperConfiguration(x => x.AddProfile<MappingProfile>()).CreateMapper();

    private static IUsuarioAppService Usuarios()
    {
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        return usuarios.Object;
    }

    private PatrimonioAppService Patrimonio()
    {
        var db = Contexto();
        return new PatrimonioAppService(
            Usuarios(), new PatrimonioRepository(db), new ContaRepository(db), new LancamentoRepository(db),
            new PerfilFinanceiroRepository(db), new PatrimonioService(), new RelogioFixo(), Mapeador());
    }

    private LancamentoAppService Lancamentos()
    {
        var db = Contexto();
        var mapper = Mapeador();
        return new LancamentoAppService(
            mapper, new LancamentoRepository(db), Usuarios(), new ContaAppService(mapper, new ContaRepository(db), Usuarios()),
            Mock.Of<IBemPatrimonialAppService>(), Mock.Of<ICategoriaAppService>(), Mock.Of<ICartaoAppService>(),
            Mock.Of<IExcelReport<LancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<ModeloImportacaoLancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<FluxoCaixaSimplesExcelReportData>>());
    }

    public async Task DisposeAsync() => await _ancora.DisposeAsync();

    private sealed class RelogioFixo : TimeProvider
    {
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
        public override DateTimeOffset GetUtcNow() => new(Hoje.AddHours(10), TimeSpan.Zero);
    }
}
