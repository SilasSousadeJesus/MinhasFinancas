using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Categoria;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Resources;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using System.Net;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class CategoriaTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private const string Outro = "outro";
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly Guid _lazer = Guid.NewGuid();
    private readonly Guid _cinema = Guid.NewGuid();
    private readonly Guid _viagem = Guid.NewGuid();
    private readonly Guid _casa = Guid.NewGuid();
    private readonly Guid _salario = Guid.NewGuid();
    private readonly Guid _alheia = Guid.NewGuid();
    private SqliteConnection _ancora = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        await using var db = Contexto();
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(new Usuario { Id = Titular }, new Usuario { Id = Outro });
        db.Categoria.AddRange(
            Nova(_lazer, "Lazer", EnumTipoCategoria.Despesa, Titular, (_cinema, "Cinema"), (_viagem, "Viagem")),
            Nova(_casa, "Casa", EnumTipoCategoria.Despesa, Titular),
            Nova(_salario, "Salário", EnumTipoCategoria.Receita, Titular),
            Nova(_alheia, "Alheia", EnumTipoCategoria.Despesa, Outro));
        db.Lancamento.AddRange(
            Lancamento(_lazer, null, 10m), Lancamento(_lazer, _cinema, 20m), Lancamento(_lazer, _cinema, 30m), Lancamento(null, null, 40m));
        await db.SaveChangesAsync();
    }

    public async Task DisposeAsync() => await _ancora.DisposeAsync();

    [Fact]
    public async Task ContaOsLancamentosDaCategoriaEDeCadaSubcategoria()
    {
        var categorias = (List<CategoriaComUsoDTO>)(await Executar(x => x.BuscarCategoriasComUsoAsync(Titular))).Dados!;

        Assert.Equal(3, categorias.Count);
        var lazer = categorias.Single(x => x.Id == _lazer);
        Assert.Equal(3, lazer.QuantidadeLancamentos);
        Assert.Equal(2, lazer.SubCategorias.Single(x => x.Id == _cinema).QuantidadeLancamentos);
        Assert.Equal(0, lazer.SubCategorias.Single(x => x.Id == _viagem).QuantidadeLancamentos);
        Assert.Equal(0, categorias.Single(x => x.Id == _casa).QuantidadeLancamentos);
    }

    [Fact]
    public async Task ExcluirCategoriaEmUsoSemDestinoExplicaOMotivoENaoMudaNada()
    {
        var retorno = await Executar(x => x.DeletarCategoriaAsync(Titular, _lazer, null));

        Assert.Equal((false, HttpStatusCode.Conflict), (retorno.Sucesso, retorno.HttpStatusCode));
        Assert.Contains("3 lançamentos em Lazer", retorno.MensagemUsuario);
        Assert.Equal(3, await Contar(x => x.CategoriaId == _lazer));
    }

    [Fact]
    public async Task ExcluirCategoriaMoveOsLancamentosEPreservaOsValores()
    {
        Assert.True((await Executar(x => x.DeletarCategoriaAsync(Titular, _lazer, _casa))).Sucesso);

        await using var db = Contexto();
        Assert.False(await db.Categoria.AnyAsync(x => x.Id == _lazer));
        Assert.False(await db.SubCategoria.AnyAsync(x => x.CategoriaId == _lazer));
        var movidos = await db.Lancamento.Where(x => x.CategoriaId == _casa).ToListAsync();
        Assert.Equal([10m, 20m, 30m], movidos.Select(x => x.Valor).Order());
        Assert.All(movidos, x => Assert.Null(x.SubCategoriaId));
        Assert.Equal(1, await Contar(x => x.CategoriaId == null));
    }

    [Fact]
    public async Task DestinoPrecisaSerOutraCategoriaDoMesmoTipoEDaMesmaPessoa()
    {
        foreach (var destino in new[] { _salario, _alheia, _lazer, Guid.NewGuid() })
            Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.DeletarCategoriaAsync(Titular, _lazer, destino))).HttpStatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await Executar(x => x.DeletarCategoriaAsync(Titular, _alheia, null))).HttpStatusCode);
        Assert.Equal(3, await Contar(x => x.CategoriaId == _lazer));
    }

    [Fact]
    public async Task ExcluirSemLancamentosNaoPedeDestino()
    {
        Assert.True((await Executar(x => x.DeletarCategoriaAsync(Titular, _casa, null))).Sucesso);
        Assert.True((await Executar(x => x.DeletarSubCategoriaAsync(Titular, _lazer, _viagem))).Sucesso);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task ExcluirSubcategoriaMoveOsLancamentosDentroDaCategoria(bool soCategoria)
    {
        Assert.Equal(HttpStatusCode.Conflict, (await Executar(x => x.DeletarSubCategoriaAsync(Titular, _lazer, _cinema))).HttpStatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.DeletarSubCategoriaAsync(Titular, _lazer, _cinema, _casa))).HttpStatusCode);

        Assert.True((await Executar(x => x.DeletarSubCategoriaAsync(Titular, _lazer, _cinema, soCategoria ? _lazer : _viagem))).Sucesso);

        Assert.Equal(3, await Contar(x => x.CategoriaId == _lazer));
        Assert.Equal(soCategoria ? 0 : 2, await Contar(x => x.SubCategoriaId == _viagem));
        Assert.Equal(0, await Contar(x => x.SubCategoriaId == _cinema));
    }

    [Fact]
    public async Task TipoSoMudaSemLancamentos()
    {
        EditarCategoriaDTO Edicao(string nome) => new() { NomeCategoria = nome, Icone = "x", Tipo = EnumTipoCategoria.Investimento, UsuarioId = Titular };

        Assert.Equal(HttpStatusCode.Conflict, (await Executar(x => x.EditarElementoAsync(Titular, _lazer, Edicao("Lazer")))).HttpStatusCode);
        Assert.True((await Executar(x => x.EditarElementoAsync(Titular, _casa, Edicao("Casa")))).Sucesso);
    }

    [Fact]
    public async Task CriaCategoriaComSubcategoriasDeUmaVez()
    {
        CadastrarCategoriaDTO Novo(params string[] subs) =>
            new() { NomeCategoria = "Pets", Icone = "x", Tipo = EnumTipoCategoria.Despesa, UsuarioId = Titular, SubCategorias = [.. subs] };

        Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.CadastrarElementoAsync(Novo("Ração", "ração")))).HttpStatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Executar(x => x.CadastrarElementoAsync(Novo("R")))).HttpStatusCode);
        Assert.True((await Executar(x => x.CadastrarElementoAsync(Novo(" Ração ", "Banho")))).Sucesso);

        await using var db = Contexto();
        var pets = await db.Categoria.Include(x => x.SubCategorias).SingleAsync(x => x.NomeCategoria == "Pets");
        Assert.Equal(["Banho", "Ração"], pets.SubCategorias!.Select(x => x.NomeSubCategoria).Order());
    }

    [Fact]
    public void CategoriasIniciaisTemAcentoECabemNoLimite()
    {
        var iniciais = CategoriasSubCategorias.ConstrutorCategoriasSubCategorias(Titular);
        var nomes = iniciais.Select(x => x.NomeCategoria).Concat(iniciais.SelectMany(x => x.SubCategorias!).Select(x => x.NomeSubCategoria)).ToList();

        Assert.Contains("Alimentação", nomes);
        Assert.Contains("Pró-labore", nomes);
        Assert.All(nomes, x => Assert.InRange(x.Length, 2, 20));
        Assert.True(Nomes.Iguais("Alimentacao", "Alimentação"));
        Assert.True(Nomes.Iguais("Pro labore", "Pró-labore"));
        Assert.False(Nomes.Iguais("Casa", "Causa"));
    }

    private async Task<int> Contar(System.Linq.Expressions.Expression<Func<Lancamento, bool>> filtro)
    {
        await using var db = Contexto();
        return await db.Lancamento.CountAsync(filtro);
    }

    private async Task<RetornoGenerico> Executar(Func<CategoriaAppService, Task<RetornoGenerico>> acao)
    {
        await using var db = Contexto();
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(Titular)).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        var mapper = new MapperConfiguration(x => x.AddProfile<MappingProfile>()).CreateMapper();
        return await acao(new CategoriaAppService(mapper, new CategoriaRepository(db), usuarios.Object));
    }

    private ApplicationDbContext Contexto() => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    private static Categoria Nova(Guid id, string nome, EnumTipoCategoria tipo, string usuario, params (Guid Id, string Nome)[] subs) => new()
    {
        Id = id, NomeCategoria = nome, Tipo = tipo, UsuarioId = usuario,
        SubCategorias = subs.Select(x => new SubCategoria { Id = x.Id, NomeSubCategoria = x.Nome, CategoriaId = id }).ToList()
    };

    private static Lancamento Lancamento(Guid? categoria, Guid? sub, decimal valor) => new()
    {
        Id = Guid.NewGuid(), UsuarioId = Titular, CategoriaId = categoria, SubCategoriaId = sub, Valor = valor,
        Descricao = "Exemplo", Tipo = EnumTipoLancamento.Despesa
    };
}
