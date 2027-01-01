using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Configurations;
using MinhasFinancas.Application.DTOs.Lancamento;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class SaldoContaLancamentoTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private const string Outro = "outro";
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly Guid _conta = Guid.NewGuid();
    private readonly Guid _segundaConta = Guid.NewGuid();
    private readonly Guid _contaAlheia = Guid.NewGuid();
    private readonly Guid _cartao = Guid.NewGuid();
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
            new Conta { Id = _segundaConta, UsuarioId = Titular, NomeConta = "Segunda", Saldo = 500m },
            new Conta { Id = _contaAlheia, UsuarioId = Outro, NomeConta = "Alheia", Saldo = 700m });
        db.Cartao.Add(new Cartao { Id = _cartao, UsuarioId = Titular, NomeCartao = "Roxo" });
        await db.SaveChangesAsync();
    }

    [Theory]
    [InlineData(EnumTipoLancamento.Despesa, EnumStatusLancamento.Pago, 880.10)]
    [InlineData(EnumTipoLancamento.Receita, EnumStatusLancamento.Recebido, 1119.90)]
    public async Task EfetivarAlteraOSaldoEDesfazerDevolve(EnumTipoLancamento tipo, EnumStatusLancamento status, decimal esperado)
    {
        var id = await Gravar(x => x.Tipo = tipo);

        Assert.True((await Servico().EfetivarLancamentoAsync(Titular, id)).Sucesso);
        Assert.Equal(esperado, await Saldo(_conta));
        Assert.Equal(status, (await Ler(id)).StatusLancamento);

        Assert.True((await Desfazer(id)).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
        var desfeito = await Ler(id);
        Assert.Equal(EnumStatusLancamento.Pendente, desfeito.StatusLancamento);
        Assert.Null(desfeito.DataEfetivacao);
        Assert.Null(desfeito.ValorSaldoAplicado);
    }

    [Fact]
    public async Task RepetirOPagamentoNaoDescontaDuasVezes()
    {
        var id = await Gravar();
        Assert.True((await Servico().EfetivarLancamentoAsync(Titular, id)).Sucesso);
        Assert.False((await Servico().EfetivarLancamentoAsync(Titular, id)).Sucesso);
        Assert.Equal(880.10m, await Saldo(_conta));
    }

    [Fact]
    public async Task LeituraAntigaNaoDescontaDuasVezes()
    {
        var id = await Gravar();
        var antigo = await Ler(id);
        Assert.True((await Servico().EfetivarLancamentoAsync(Titular, id)).Sucesso);

        var atual = antigo.Copiar();
        atual.StatusLancamento = EnumStatusLancamento.Pago;
        atual.DataEfetivacao = DateTime.Now;
        atual.AplicarSaldoNaConta(_conta);
        await using var db = Contexto();
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new LancamentoRepository(db).EditarComSaldoAsync([(antigo, atual)]));
        Assert.Equal(880.10m, await Saldo(_conta));
    }

    [Fact]
    public async Task SemContaVinculadaPedeAEscolhaEAceitaPagamentoForaDasContas()
    {
        var id = await Gravar(x => x.ContaId = null);

        var semEscolha = await Servico().EfetivarLancamentoAsync(Titular, id);
        Assert.False(semEscolha.Sucesso);
        Assert.Equal("Escolha a conta usada neste lançamento.", semEscolha.MensagemUsuario);
        Assert.Equal(EnumStatusLancamento.Pendente, (await Ler(id)).StatusLancamento);

        Assert.True((await Efetivar(new() { LancamentoIds = [id], SemConta = true })).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
        Assert.True((await Desfazer(id)).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
    }

    [Fact]
    public async Task FaturaSaiDaContaEscolhidaEPreservaOVinculoComOCartao()
    {
        var ids = new List<Guid>
        {
            await Gravar(x => { x.ContaId = null; x.CartaoId = _cartao; x.Valor = 100m; }),
            await Gravar(x => { x.ContaId = null; x.CartaoId = _cartao; x.Valor = 50.5m; })
        };

        Assert.True((await Efetivar(new() { LancamentoIds = ids, ContaId = _segundaConta })).Sucesso);
        Assert.Equal(349.5m, await Saldo(_segundaConta));
        Assert.Equal(1000m, await Saldo(_conta));
        var compra = await Ler(ids[0]);
        Assert.Equal(_cartao, compra.CartaoId);
        Assert.Null(compra.ContaId);

        Assert.True((await Desfazer([.. ids])).Sucesso);
        Assert.Equal(500m, await Saldo(_segundaConta));
    }

    [Fact]
    public async Task LoteComItemInvalidoNaoAlteraNada()
    {
        var pendente = await Gravar();
        var pago = await Gravar(Antigo);
        Assert.False((await Efetivar(new() { LancamentoIds = [pendente, pago] })).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
        Assert.Equal(EnumStatusLancamento.Pendente, (await Ler(pendente)).StatusLancamento);
    }

    [Fact]
    public async Task NaoUsaContaNemLancamentoDeOutroUsuario()
    {
        var id = await Gravar();
        Assert.False((await Efetivar(new() { LancamentoIds = [id], ContaId = _contaAlheia })).Sucesso);
        Assert.Equal(System.Net.HttpStatusCode.NotFound,
            (await Servico().EfetivarLancamentosAsync(Outro, new() { LancamentoIds = [id] })).HttpStatusCode);
        Assert.Equal(700m, await Saldo(_contaAlheia));
        Assert.Equal(1000m, await Saldo(_conta));
    }

    [Fact]
    public async Task EditarPagamentoAjustaADiferencaETrocaDeConta()
    {
        var id = await Gravar();
        await Servico().EfetivarLancamentoAsync(Titular, id);

        Assert.True((await Editar(id, x => x.Valor = 200m)).Sucesso);
        Assert.Equal(800m, await Saldo(_conta));

        Assert.True((await Editar(id, x => x.ContaId = _segundaConta)).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
        Assert.Equal(300m, await Saldo(_segundaConta));

        Assert.True((await Editar(id, x => x.StatusLancamento = EnumStatusLancamento.Pendente)).Sucesso);
        Assert.Equal(500m, await Saldo(_segundaConta));
    }

    [Fact]
    public async Task EditarPendenteParaPagoDescontaDaContaVinculada()
    {
        var id = await Gravar();
        Assert.True((await Editar(id, x =>
        {
            x.StatusLancamento = EnumStatusLancamento.Pago;
            x.DataEfetivacao = DateTime.Today;
        })).Sucesso);
        Assert.Equal(880.10m, await Saldo(_conta));
    }

    [Fact]
    public async Task ExcluirPagamentoDevolveOSaldo()
    {
        var id = await Gravar();
        await Servico().EfetivarLancamentoAsync(Titular, id);
        Assert.True((await Servico().DeletarElementoAsync(Titular, id)).Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
    }

    [Theory]
    [InlineData("editar")]
    [InlineData("desfazer")]
    [InlineData("excluir")]
    public async Task PagamentoAnteriorARegraNaoAlteraOSaldo(string acao)
    {
        var id = await Gravar(Antigo);
        RetornoGenerico retorno = acao switch
        {
            "editar" => await Editar(id, x => x.Valor = 900m),
            "desfazer" => await Desfazer(id),
            _ => await Servico().DeletarElementoAsync(Titular, id)
        };
        Assert.True(retorno.Sucesso);
        Assert.Equal(1000m, await Saldo(_conta));
    }

    [Fact]
    public async Task EditarParcelasPagasMoveOSaldoParaANovaConta()
    {
        var grupo = Guid.NewGuid();
        var id = await Gravar(x => { x.GrupoParcelamentoId = grupo; x.NumeroParcela = 1; x.TotalParcelas = 1; });
        await Servico().EfetivarLancamentoAsync(Titular, id);

        var retorno = await Servico().EditarParcelamentoEmLoteAsync(Titular, grupo, new EditarParcelamentoEmLoteDTO
        {
            DescricaoBase = "Curso", ContaId = _segundaConta,
            DataInicialParcelamento = DateTime.Today, AlterarParcelasEfetivadas = true
        });

        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        Assert.Equal(1000m, await Saldo(_conta));
        Assert.Equal(380.10m, await Saldo(_segundaConta));
    }

    private static void Antigo(Lancamento x)
    {
        x.StatusLancamento = EnumStatusLancamento.Pago;
        x.DataEfetivacao = DateTime.Today.AddDays(-10);
    }

    private async Task<Guid> Gravar(Action<Lancamento>? alterar = null)
    {
        var lancamento = new Lancamento
        {
            Id = Guid.NewGuid(), UsuarioId = Titular, Descricao = "Internet", Valor = 119.90m, ContaId = _conta,
            Tipo = EnumTipoLancamento.Despesa, DataLancamento = DateTime.Today, DataVencimento = DateTime.Today
        };
        alterar?.Invoke(lancamento);
        await using var db = Contexto();
        db.Lancamento.Add(lancamento);
        await db.SaveChangesAsync();
        return lancamento.Id;
    }

    private async Task<RetornoGenerico> Editar(Guid id, Action<EditarLancamentoDTO> alterar)
    {
        var x = await Ler(id);
        var dto = new EditarLancamentoDTO
        {
            Id = id, Valor = x.Valor, Descricao = x.Descricao, DataVencimento = x.DataVencimento,
            DataLancamento = x.DataLancamento, DataEfetivacao = x.DataEfetivacao, StatusLancamento = x.StatusLancamento,
            Tipo = x.Tipo, ContaId = x.ContaId, CartaoId = x.CartaoId
        };
        alterar(dto);
        return await Servico().EditarElementoAsync(Titular, id, dto);
    }

    private Task<RetornoGenerico> Efetivar(EfetivarLancamentosDTO dto) => Servico().EfetivarLancamentosAsync(Titular, dto);

    private Task<RetornoGenerico> Desfazer(params Guid[] ids) =>
        Servico().DesfazerEfetivacaoAsync(Titular, new DesfazerEfetivacaoDTO { LancamentoIds = [.. ids] });

    private async Task<decimal> Saldo(Guid conta)
    {
        await using var db = Contexto();
        return (await db.Conta.AsNoTracking().SingleAsync(x => x.Id == conta)).Saldo;
    }

    private async Task<Lancamento> Ler(Guid id)
    {
        await using var db = Contexto();
        return await db.Lancamento.AsNoTracking().SingleAsync(x => x.Id == id);
    }

    private ApplicationDbContext Contexto() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    private LancamentoAppService Servico()
    {
        var db = Contexto();
        var mapper = new MapperConfiguration(x => x.AddProfile<MappingProfile>()).CreateMapper();
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        return new LancamentoAppService(
            mapper, new LancamentoRepository(db), usuarios.Object,
            new ContaAppService(mapper, new ContaRepository(db), usuarios.Object),
            Mock.Of<IBemPatrimonialAppService>(), Mock.Of<ICategoriaAppService>(), Mock.Of<ICartaoAppService>(),
            Mock.Of<IExcelReport<LancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<ModeloImportacaoLancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<FluxoCaixaSimplesExcelReportData>>());
    }

    public async Task DisposeAsync() => await _ancora.DisposeAsync();
}
