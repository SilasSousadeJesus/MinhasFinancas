using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Projecao;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Interfaces;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using System.Net;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class ProjecaoTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private static readonly DateTime Inicio = new(2027, 3, 1);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly List<Lancamento> _lancamentos = [];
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
    public async Task ValorFixoPreencheSoOsMesesNaoInformados()
    {
        var id = await Cadastrar(x =>
        {
            x.DespesaMensalFixa = 3000;
            x.DividasManuaisMensais = [new() { MesReferencia = "2027-04", Valor = 0 }, new() { MesReferencia = "2027-05", Valor = 4500 }];
        });

        var projecao = await Buscar(id);
        Assert.Equal(3000, projecao.DespesaMensalFixa);
        Assert.Equal(new decimal[] { 3000, 0, 4500, 3000, 3000, 3000 }, projecao.ResultadoAtual!.Linhas.Select(x => x.DividasTotais));
        Assert.Equal(0, projecao.ResultadoAtual.MesesSemDespesasLancadas);
    }

    [Fact]
    public async Task EditarTrocaOValorFixoEManteAsRendasExtras()
    {
        var id = await Cadastrar(x => x.DespesaMensalFixa = 3000);
        var retorno = await Executar(x => x.EditarAsync(Titular, id, new EditarProjecaoDTO
        {
            Nome = "Carro",
            DataInicial = Inicio,
            ValorObjetivo = 100000,
            MesesLimite = 3,
            AtreladaADespesas = false,
            DespesaMensalFixa = 2000,
            Rendas = [new() { Nome = "Salário", ValorMensal = 5000 }],
            RendasExtrasMensais = [new() { MesReferencia = "2027-04", Valor = 700 }]
        }));

        Assert.True(retorno.Sucesso);
        var projecao = await Buscar(id);
        Assert.Equal((2000, 1), (projecao.DespesaMensalFixa, projecao.Rendas.Count));
        Assert.Equal(new decimal[] { 3000, 3700, 3000 }, projecao.ResultadoAtual!.Linhas.Select(x => x.SobraDoMes));
    }

    [Fact]
    public async Task SemValorFixoMesNaoInformadoContinuaZerado()
    {
        var id = await Cadastrar(x => x.DividasManuaisMensais = [new() { MesReferencia = "2027-03", Valor = 900 }]);
        var projecao = await Buscar(id);
        Assert.Equal(0, projecao.DespesaMensalFixa);
        Assert.Single(projecao.DividasManuaisMensais);
    }

    [Theory]
    [InlineData(9000, "2027-05", 1)]
    [InlineData(100000, null, 4)]
    public async Task ContaOsMesesSemDespesasAteOObjetivo(int objetivo, string? mesObjetivo, int semDespesas)
    {
        Despesa(Inicio.AddDays(4), 3000);
        Despesa(Inicio.AddMonths(1), 3000);
        _lancamentos.Add(new Lancamento { Tipo = EnumTipoLancamento.Receita, DataVencimento = Inicio.AddMonths(2), Valor = 50 });
        var id = await Cadastrar(x => (x.AtreladaADespesas, x.ValorObjetivo) = (true, objetivo));

        var resultado = (await Buscar(id)).ResultadoAtual!;
        Assert.Equal((mesObjetivo, semDespesas), (resultado.MesObjetivo, resultado.MesesSemDespesasLancadas));
        Assert.Equal(new[] { false, false, true, true, true, true }, resultado.Linhas.Select(x => x.SemDespesasLancadas));
    }

    [Fact]
    public async Task MediaUsaSoOsTresMesesAnterioresComDespesas()
    {
        var mesAtual = new DateTime(DateTime.Today.Year, DateTime.Today.Month, 1);
        var id = await Cadastrar(_ => { });
        Assert.Null((await Buscar(id)).MediaDespesasRecentes);

        Despesa(mesAtual, 9999);
        Despesa(mesAtual.AddMonths(-4), 9999);
        Despesa(mesAtual.AddDays(-1), 1000);
        Despesa(mesAtual.AddMonths(-1), 500);
        Despesa(mesAtual.AddMonths(-3), 2500);
        Assert.Equal(2000, (await Buscar(id)).MediaDespesasRecentes);
    }

    [Theory]
    [InlineData("", 10, 10, 6)]
    [InlineData("Carro", -1, 10, 6)]
    [InlineData("Carro", 10, -1, 6)]
    [InlineData("Carro", 10, 10, 241)]
    public async Task RecusaDadosInvalidosSemAlterarAProjecao(string nome, int objetivo, int despesa, int meses)
    {
        var id = await Cadastrar(_ => { });
        var retorno = await Executar(x => x.EditarAsync(Titular, id, new EditarProjecaoDTO
        {
            Nome = nome, ValorObjetivo = objetivo, DespesaMensalFixa = despesa, MesesLimite = meses
        }));

        Assert.Equal(HttpStatusCode.BadRequest, retorno.HttpStatusCode);
        Assert.Equal("Carro", (await Buscar(id)).Nome);
        Assert.Single((await Buscar(id)).Rendas);
    }

    private void Despesa(DateTime vencimento, decimal valor)
        => _lancamentos.Add(new Lancamento { Tipo = EnumTipoLancamento.Despesa, DataVencimento = vencimento, Valor = valor });

    private async Task<Guid> Cadastrar(Action<CadastrarProjecaoDTO> ajustar)
    {
        var dto = new CadastrarProjecaoDTO
        {
            UsuarioId = Titular,
            Nome = "Carro",
            DataInicial = Inicio,
            ValorObjetivo = 100000,
            MesesLimite = 6,
            AtreladaADespesas = false,
            Rendas = [new() { Nome = "Salário", ValorMensal = 5000 }]
        };
        ajustar(dto);
        return (Guid)(await Executar(x => x.CadastrarAsync(dto))).Dados!;
    }

    private async Task<DetalheProjecaoDTO> Buscar(Guid id)
        => (DetalheProjecaoDTO)(await Executar(x => x.BuscarUmAsync(Titular, id))).Dados!;

    private async Task<RetornoGenerico> Executar(Func<ProjecaoAppService, Task<RetornoGenerico>> acao)
    {
        await using var db = Contexto();
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        var lancamentos = new Mock<ILancamentoRepository>();
        lancamentos.Setup(x => x.BuscarTodosOsElementosAsync(Titular)).ReturnsAsync(_lancamentos);
        var mapper = new MapperConfiguration(x => x.AddProfile<MappingProfile>()).CreateMapper();
        return await acao(new ProjecaoAppService(mapper, usuarios.Object, lancamentos.Object, new ProjecaoRepository(db)));
    }

    private ApplicationDbContext Contexto()
        => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);
}
