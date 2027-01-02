using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.DTOs.CompromissoFinanceiro;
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

public sealed class CompromissoFinanceiroTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private static readonly DateTime Criacao = new(2026, 11, 12, 10, 0, 0);
    private static readonly DateTime Encerramento = new(2026, 12, 20, 15, 30, 0);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private SqliteConnection _ancora = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        await using var db = Contexto();
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(new Usuario { Id = Titular }, new Usuario { Id = "outro" });
        await db.SaveChangesAsync();
    }

    public async Task DisposeAsync() => await _ancora.DisposeAsync();

    [Theory]
    [InlineData(EnumStatusCompromissoFinanceiro.Concluido)]
    [InlineData(EnumStatusCompromissoFinanceiro.Cancelado)]
    public async Task RetomarLimpaOEncerramentoEDesfazerDevolveADataOriginal(EnumStatusCompromissoFinanceiro status)
    {
        var id = await Gravar(status);

        Assert.True((await Executar(x => x.RetomarAsync(Titular, id))).Sucesso);
        var retomado = await Ler(id);
        Assert.Equal((EnumStatusCompromissoFinanceiro.EmAndamento, null, null), (retomado.Status, retomado.DataConclusao, retomado.DataCancelamento));

        var desfeito = await Executar(x => status == EnumStatusCompromissoFinanceiro.Concluido
            ? x.ConcluirAsync(Titular, id, Encerramento)
            : x.CancelarAsync(Titular, id, Encerramento));
        Assert.True(desfeito.Sucesso);
        var final = await Ler(id);
        Assert.Equal((status, Encerramento), (final.Status, final.DataConclusao ?? final.DataCancelamento));
    }

    [Fact]
    public async Task SemDataUsaOMomentoAtual()
    {
        var id = await Gravar(EnumStatusCompromissoFinanceiro.EmAndamento);
        var antes = DateTime.UtcNow;
        await Executar(x => x.ConcluirAsync(Titular, id));
        Assert.InRange((await Ler(id)).DataConclusao!.Value, antes, DateTime.UtcNow);
    }

    [Fact]
    public async Task RecusaDataAnteriorACriacaoOuFutura()
    {
        var id = await Gravar(EnumStatusCompromissoFinanceiro.EmAndamento);
        foreach (var data in new[] { Criacao.AddDays(-1), DateTime.UtcNow.AddDays(1) })
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.ConcluirAsync(Titular, id, data))).HttpStatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.CancelarAsync(Titular, id, data))).HttpStatusCode);
        }

        Assert.Equal(EnumStatusCompromissoFinanceiro.EmAndamento, (await Ler(id)).Status);
    }

    [Fact]
    public async Task NaoRetomaOQueJaEstaEmAndamento()
    {
        var id = await Gravar(EnumStatusCompromissoFinanceiro.EmAndamento);
        Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.RetomarAsync(Titular, id))).HttpStatusCode);
    }

    [Fact]
    public async Task RestaurarDevolveOExcluidoComoEstava()
    {
        var id = await Gravar(EnumStatusCompromissoFinanceiro.Concluido);
        Assert.Equal(HttpStatusCode.NotFound, (await Executar(x => x.RestaurarAsync(Titular, id))).HttpStatusCode);

        await Executar(x => x.ExcluirAsync(Titular, id));
        Assert.False((await Ler(id)).Ativo);
        Assert.Equal(HttpStatusCode.NotFound, (await Executar(x => x.RetomarAsync(Titular, id))).HttpStatusCode);

        Assert.True((await Executar(x => x.RestaurarAsync(Titular, id))).Sucesso);
        var restaurado = await Ler(id);
        Assert.Equal((true, EnumStatusCompromissoFinanceiro.Concluido, Encerramento), (restaurado.Ativo, restaurado.Status, restaurado.DataConclusao));
    }

    [Fact]
    public async Task NaoMexeNoCompromissoDeOutraPessoa()
    {
        var id = await Gravar(EnumStatusCompromissoFinanceiro.Concluido);
        Assert.Equal(HttpStatusCode.NotFound, (await Executar(x => x.RetomarAsync("outro", id))).HttpStatusCode);
        await Executar(x => x.ExcluirAsync(Titular, id));
        Assert.Equal(HttpStatusCode.NotFound, (await Executar(x => x.RestaurarAsync("outro", id))).HttpStatusCode);
    }

    [Theory]
    [InlineData(1000, 4000, true)]
    [InlineData(1001, 0, false)]
    [InlineData(10, 4001, false)]
    public async Task LimitaOTamanhoDosTextos(int descricao, int anotacao, bool aceito)
    {
        var retorno = await Executar(x => x.CadastrarElementoAsync(new SalvarCompromissoFinanceiroDTO
        {
            UsuarioId = Titular,
            Descricao = new string('a', descricao),
            Observacoes = new string('b', anotacao)
        }));
        Assert.Equal(aceito, retorno.Sucesso);
    }

    private async Task<Guid> Gravar(EnumStatusCompromissoFinanceiro status)
    {
        var compromisso = new CompromissoFinanceiro
        {
            Id = Guid.NewGuid(),
            UsuarioId = Titular,
            Descricao = "Guardar todo mês",
            Status = status,
            DataCriacao = Criacao,
            DataConclusao = status == EnumStatusCompromissoFinanceiro.Concluido ? Encerramento : null,
            DataCancelamento = status == EnumStatusCompromissoFinanceiro.Cancelado ? Encerramento : null
        };
        await using var db = Contexto();
        db.Add(compromisso);
        await db.SaveChangesAsync();
        return compromisso.Id;
    }

    private async Task<CompromissoFinanceiro> Ler(Guid id)
    {
        await using var db = Contexto();
        return await db.Set<CompromissoFinanceiro>().AsNoTracking().SingleAsync(x => x.Id == id);
    }

    private async Task<RetornoGenerico> Executar(Func<CompromissoFinanceiroAppService, Task<RetornoGenerico>> acao)
    {
        await using var db = Contexto();
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        return await acao(new CompromissoFinanceiroAppService(
            usuarios.Object, new CompromissoFinanceiroRepository(db), Mock.Of<IAnaliseFinanceiraHistoricaRepository>()));
    }

    private ApplicationDbContext Contexto()
        => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);
}
