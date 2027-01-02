using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Cartao;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using MinhasFinancas.Infra.Migrations;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class ContasCartoesTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private const string Outro = "outro";
    private static readonly DateTime Hoje = new(2027, 3, 14, 10, 30, 0);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly Guid _conta = Guid.NewGuid();
    private readonly Guid _contaAlheia = Guid.NewGuid();
    private SqliteConnection _ancora = null!;

    public async Task InitializeAsync()
    {
        _ancora = new SqliteConnection(_conexao);
        await _ancora.OpenAsync();
        await using var db = Contexto();
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(new Usuario { Id = Titular }, new Usuario { Id = Outro });
        db.Conta.AddRange(
            new Conta { Id = _conta, UsuarioId = Titular, NomeConta = "Principal", Saldo = 1000m },
            new Conta { Id = _contaAlheia, UsuarioId = Outro, NomeConta = "Alheia" });
        await db.SaveChangesAsync();
    }

    [Fact]
    public void FaturasAgrupamComprasPendentesPorVencimento()
    {
        var cartao = Credito("10", "20");
        var resumo = Resumir([cartao],
            Compra(cartao, 3, 20, 1000m), Compra(cartao, 3, 20, 152.40m), Compra(cartao, 4, 20, 249m),
            Compra(cartao, 2, 20, 80m), Compra(cartao, 3, 20, 999m, EnumStatusLancamento.Pago),
            Compra(cartao, 3, 20, 999m, EnumStatusLancamento.Cancelado));

        var item = Assert.Single(resumo.Cartoes);
        Assert.Equal(6, item.QuantidadeLancamentos);
        Assert.Equal([80m, 1152.40m, 249m], item.Faturas.Select(x => x.Valor));
        Assert.Equal([true, false, false], item.Faturas.Select(x => x.Atrasada));
        Assert.Equal([true, true, false], item.Faturas.Select(x => x.Fechada));
        Assert.Equal(2, item.Faturas[1].LancamentoIds.Count);
        Assert.Equal(1481.40m, resumo.FaturasEmAberto);
    }

    [Theory]
    [InlineData("14", "20", 3, 20, true)]   // Fecha hoje: compras de hoje já vão para a próxima.
    [InlineData("15", "20", 3, 20, false)]
    [InlineData("28", "5", 4, 5, false)]    // Fecha no mês anterior ao do vencimento.
    [InlineData("10", "5", 4, 5, true)]
    [InlineData("31", "10", 4, 10, false)]
    [InlineData("", "", 4, 10, true)]       // Sem datas válidas, não impede o pagamento.
    public void FaturaFechaNoDiaDeFechamento(string fechamento, string vencimento, int mes, int dia, bool fechada)
    {
        var cartao = Credito(fechamento, vencimento);
        var fatura = Assert.Single(Resumir([cartao], Compra(cartao, mes, dia, 10m)).Cartoes[0].Faturas);
        Assert.Equal(fechada, fatura.Fechada);
    }

    [Fact]
    public void DebitoNaoTemFaturaESaldosSomamTodasAsContas()
    {
        var debito = new Cartao { Id = Guid.NewGuid(), Tipo = EnumTipoCartao.Debito };
        var resumo = new ContasCartoesService().Resumir(
            [Compra(debito, 3, 20, 50m)],
            [new Conta { Saldo = 3812.75m }, new Conta { Saldo = 500m, SaldoInvestimento = 12900m }], [debito], Hoje);

        Assert.Empty(resumo.Cartoes[0].Faturas);
        Assert.Equal(0m, resumo.FaturasEmAberto);
        Assert.Equal(4312.75m, resumo.SaldoContas);
        Assert.Equal(12900m, resumo.TotalInvestido);
    }

    [Fact]
    public async Task CartaoFuncionaComESemConta()
    {
        Assert.True((await Cartoes().CadastrarElementoAsync(Novo(null))).Sucesso);
        var cartao = await UnicoCartao();
        Assert.Null(cartao.ContaPagamentoId);

        Assert.True((await Cartoes().EditarElementoAsync(Titular, cartao.Id, Edicao(_conta))).Sucesso);
        Assert.Equal(_conta, (await UnicoCartao()).ContaPagamentoId);

        Assert.True((await Cartoes().EditarElementoAsync(Titular, cartao.Id, Edicao(null))).Sucesso);
        Assert.Null((await UnicoCartao()).ContaPagamentoId);
    }

    [Fact]
    public async Task NaoAceitaContaDeOutroUsuario()
    {
        var retorno = await Cartoes().CadastrarElementoAsync(Novo(_contaAlheia));
        Assert.False(retorno.Sucesso);
        await using var db = Contexto();
        Assert.Empty(db.Cartao);
    }

    [Fact]
    public async Task DatasSaoExigidasSoNoCredito()
    {
        var credito = Novo(null);
        credito.DiaFechamento = "32";
        Assert.False((await Cartoes().CadastrarElementoAsync(credito)).Sucesso);

        var debito = Novo(null);
        debito.Tipo = EnumTipoCartao.Debito;
        debito.DiaFechamento = debito.DiaVencimento = "";
        Assert.True((await Cartoes().CadastrarElementoAsync(debito)).Sucesso);
    }

    [Fact]
    public async Task ExcluirAContaMantemOCartaoSemConta()
    {
        await Cartoes().CadastrarElementoAsync(Novo(_conta));
        Assert.True((await Contas().DeletarElementoAsync(Titular, _conta)).Sucesso);
        Assert.Null((await UnicoCartao()).ContaPagamentoId);
    }

    [Fact]
    public async Task ExclusaoComLancamentosExplicaOMotivo()
    {
        await Cartoes().CadastrarElementoAsync(Novo(null));
        var cartao = await UnicoCartao();
        await using (var db = Contexto())
        {
            db.Lancamento.AddRange(
                new Lancamento { Id = Guid.NewGuid(), UsuarioId = Titular, ContaId = _conta },
                new Lancamento { Id = Guid.NewGuid(), UsuarioId = Titular, ContaId = _conta },
                new Lancamento { Id = Guid.NewGuid(), UsuarioId = Titular, CartaoId = cartao.Id });
            await db.SaveChangesAsync();
        }

        var conta = await Contas().DeletarElementoAsync(Titular, _conta);
        Assert.False(conta.Sucesso);
        Assert.StartsWith("2 lançamentos usam esta conta", conta.MensagemUsuario);

        var exclusao = await Cartoes().DeletarElementoAsync(Titular, cartao.Id);
        Assert.False(exclusao.Sucesso);
        Assert.StartsWith("1 lançamento usa este cartão", exclusao.MensagemUsuario);
    }

    [Fact]
    public async Task MigrationLigaSoNomesQueCorrespondemAUmaUnicaConta()
    {
        await using (var db = Contexto())
        {
            db.Conta.AddRange(
                new Conta { Id = Guid.NewGuid(), UsuarioId = Titular, NomeConta = "Repetida" },
                new Conta { Id = Guid.NewGuid(), UsuarioId = Titular, NomeConta = "repetida" });
            db.Cartao.AddRange(
                Antigo("igual", "  PRINCIPAL "), Antigo("repetido", "Repetida"), Antigo("alheio", "Alheia"),
                Antigo("vazio", ""), Antigo("diferente", "Banco X"));
            await db.SaveChangesAsync();
            await db.Database.ExecuteSqlRawAsync(conta_pagamento_cartao.LigarContasPeloNome);
        }

        await using var leitura = Contexto();
        var ligado = Assert.Single(await leitura.Cartao.Where(x => x.ContaPagamentoId != null).ToListAsync());
        Assert.Equal("igual", ligado.NomeCartao);
        Assert.Equal(_conta, ligado.ContaPagamentoId);
        Assert.Equal("  PRINCIPAL ", ligado.ContaPadraoPagamento);
    }

    private static ResumoContasCartoes Resumir(Cartao[] cartoes, params Lancamento[] lancamentos) =>
        new ContasCartoesService().Resumir(lancamentos, [], cartoes, Hoje);

    private static Cartao Credito(string fechamento, string vencimento) =>
        new() { Id = Guid.NewGuid(), DiaFechamento = fechamento, DiaVencimento = vencimento, Tipo = EnumTipoCartao.Credito };

    private static Lancamento Compra(
        Cartao cartao, int mes, int dia, decimal valor, EnumStatusLancamento status = EnumStatusLancamento.Pendente) => new()
    {
        Id = Guid.NewGuid(), CartaoId = cartao.Id, Valor = valor, StatusLancamento = status,
        Tipo = EnumTipoLancamento.Despesa, DataVencimento = new DateTime(2027, mes, dia)
    };

    private static Cartao Antigo(string nome, string conta) =>
        new() { Id = Guid.NewGuid(), UsuarioId = Titular, NomeCartao = nome, ContaPadraoPagamento = conta };

    private static CadastrarCartaoDTO Novo(Guid? conta) => new()
    {
        NomeCartao = "Azul", Bandeira = "Visa", Ultimos4Digitos = "0000", Instituicao = "Banco", UsuarioId = Titular,
        DiaFechamento = "10", DiaVencimento = "20", Tipo = EnumTipoCartao.Credito, ContaPagamentoId = conta
    };

    private static EditarCartaoDTO Edicao(Guid? conta) => new()
    {
        NomeCartao = "Azul", Bandeira = "Visa", Ultimos4Digitos = "0000", Instituicao = "Banco", UsuarioId = Titular,
        DiaFechamento = "10", DiaVencimento = "20", Tipo = EnumTipoCartao.Credito, ContaPagamentoId = conta
    };

    private async Task<Cartao> UnicoCartao()
    {
        await using var db = Contexto();
        return await db.Cartao.AsNoTracking().SingleAsync();
    }

    private CartaoAppService Cartoes()
    {
        var db = Contexto();
        return new CartaoAppService(Mapper(), new CartaoRepository(db), new ContaRepository(db), Usuarios());
    }

    private ContaAppService Contas() => new(Mapper(), new ContaRepository(Contexto()), Usuarios());

    private static IMapper Mapper() => new MapperConfiguration(x => x.AddProfile<MappingProfile>()).CreateMapper();

    private static IUsuarioAppService Usuarios()
    {
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        return usuarios.Object;
    }

    private ApplicationDbContext Contexto() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    public async Task DisposeAsync() => await _ancora.DisposeAsync();
}
