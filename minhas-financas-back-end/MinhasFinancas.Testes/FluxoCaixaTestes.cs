using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using System.Net;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class FluxoCaixaTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private static readonly DateTime Hoje = new(2027, 3, 16);
    private static readonly Categoria Moradia = new() { NomeCategoria = "Moradia" };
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
    [InlineData(2027, 3, 2026, 10)]
    [InlineData(2026, 10, 2026, 10)]
    [InlineData(2027, 9, 2026, 10)]
    [InlineData(2027, 10, 2027, 10)]
    [InlineData(2026, 9, 2025, 10)]
    [InlineData(2025, 9, 2024, 10)]
    public void OPeriodoSoAndaQuandoOMesFicaDeFora(int ano, int mes, int anoInicial, int mesInicial)
        => Assert.Equal(new DateTime(anoInicial, mesInicial, 1), ConstrutorLeituraFluxoCaixa.PrimeiroMes(Hoje, ano, mes));

    [Fact]
    public void ResumeOMesAtual()
    {
        var mes = Ler(20m,
            Receita(2, 5, 1000m), Despesa(2, 5, 900m),
            Receita(3, 5, 800m), Receita(3, 25, 200m, pago: false),
            Despesa(3, 5, 400m, categoria: Moradia), Despesa(3, 12, 100m, pago: false, categoria: Moradia), Despesa(3, 16, 200m, pago: false))[5];

        Assert.Equal((2027, 3, MomentoMesFluxoCaixa.Atual, 300m), (mes.Ano, mes.Mes, mes.Momento, mes.Sobra));
        Assert.Equal("Em março, sobram R$\u00a0300,00", mes.Frase);
        Assert.Equal("R$\u00a0200,00 a mais que em fevereiro. É 30% da renda, acima da sua meta de 20%.", mes.Apoio);
        Assert.Equal((1000m, 80m, "R$\u00a0800,00 recebidos, R$\u00a0200,00 a receber"), (mes.Receitas.Total, mes.Receitas.ParteRealizada, mes.Receitas.Nota));
        Assert.Equal((700m, 57.1m, "R$\u00a0400,00 pagos, R$\u00a0300,00 a pagar"), (mes.Despesas.Total, mes.Despesas.ParteRealizada, mes.Despesas.Nota));

        Assert.Equal(["Moradia", "Sem categoria"], mes.Despesas.Categorias.Select(x => x.Nome));
        Assert.Equal((500m, 71.4m, "71,4% das despesas, 2 lançamentos"), (mes.Despesas.Categorias[0].Total, mes.Despesas.Categorias[0].Parte, mes.Despesas.Categorias[0].Detalhe));
        // O que vence hoje ainda não está atrasado, e receita não atrasa.
        Assert.Equal([false, true], mes.Despesas.Categorias[0].Itens.Select(x => x.Atrasado));
        Assert.False(mes.Despesas.Categorias[1].Itens[0].Atrasado);
        Assert.All(mes.Receitas.Categorias[0].Itens, x => Assert.False(x.Atrasado));
    }

    [Fact]
    public void AjustaOTextoAoMomentoEAoResultado()
    {
        var meses = Ler(20m,
            Receita(1, 5, 1000m), Despesa(1, 5, 1500m), Receita(2, 5, 1000m), Despesa(2, 5, 900m),
            Receita(4, 5, 1000m, pago: false), Despesa(5, 5, 50m, pago: false), Receita(6, 5, 70m, pago: false), Despesa(6, 5, 70m, pago: false));

        Assert.Equal(("Em janeiro, faltaram R$\u00a0500,00", "As despesas passaram das receitas."), (meses[3].Frase, meses[3].Apoio));
        Assert.Equal(("Tudo recebido", "Tudo pago"), (meses[3].Receitas.Nota, meses[3].Despesas.Nota));
        Assert.Equal("R$\u00a0600,00 a mais que em janeiro. É 10% da renda, abaixo da sua meta atual de 20%.", meses[4].Apoio);
        Assert.Equal(("Nenhuma receita ou despesa em março", null), (meses[5].Frase, meses[5].Apoio));
        Assert.Equal(("Em abril, devem sobrar R$\u00a01.000,00", "Conta só o que já está lançado. Novos gastos mudam este valor."), (meses[6].Frase, meses[6].Apoio));
        Assert.Equal(("R$\u00a01.000,00 a receber", "Nada lançado neste mês."), (meses[6].Receitas.Nota, meses[6].Despesas.Nota));
        Assert.Equal("Em maio, devem faltar R$\u00a050,00", meses[7].Frase);
        Assert.Equal("Em junho, receitas e despesas são iguais", meses[8].Frase);
    }

    [Fact]
    public void SemMetaNaoCompara()
        => Assert.Equal("É 100% da renda.", Ler(0m, Receita(3, 5, 1000m))[5].Apoio);

    [Fact]
    public void IgnoraCanceladosETiposQueNaoSaoReceitaNemDespesa()
    {
        var cancelado = Receita(3, 5, 999m);
        cancelado.StatusLancamento = EnumStatusLancamento.Cancelado;
        var deposito = Receita(3, 5, 999m);
        deposito.Tipo = EnumTipoLancamento.Deposito;
        var canceladaDespesa = Despesa(3, 5, 999m);
        canceladaDespesa.StatusLancamento = EnumStatusLancamento.Cancelado;

        Assert.Equal(10m, Ler(0m, cancelado, deposito, canceladaDespesa, Receita(3, 5, 10m))[5].Sobra);
    }

    [Fact]
    public async Task BuscaSoOsLancamentosDaPessoaEUsaAMetaVigente()
    {
        await using (var db = Contexto())
        {
            db.AddRange(DoBanco(Receita(3, 5, 1000m), Titular), DoBanco(Receita(9, 30, 500m, pago: false), Titular), DoBanco(Receita(3, 5, 777m), "outro"));
            db.Add(new PerfilFinanceiro
            {
                UsuarioId = Titular, Ativo = true,
                Configuracoes =
                [
                    new() { PercentualEconomiaMensalDesejado = 5m, DataInicioVigencia = Hoje.AddDays(-9), DataFimVigencia = Hoje.AddDays(-1) },
                    new() { PercentualEconomiaMensalDesejado = 30m, DataInicioVigencia = Hoje.AddDays(-1) }
                ]
            });
            await db.SaveChangesAsync();
        }

        var retorno = await Servico().BuscarMesesAsync(Titular, null, null);
        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        var meses = ((LeituraFluxoCaixa)retorno.Dados!).Meses;
        Assert.Equal((12, 1000m, 500m), (meses.Count, meses[5].Sobra, meses[11].Sobra));
        Assert.EndsWith("acima da sua meta de 30%.", meses[5].Apoio);

        Assert.Equal(HttpStatusCode.BadRequest, (await Servico().BuscarMesesAsync(Titular, 2027, 13)).HttpStatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Servico().BuscarMesesAsync(Titular, 1, 1)).HttpStatusCode);
    }

    private static IReadOnlyList<MesFluxoCaixa> Ler(decimal meta, params Lancamento[] lancamentos)
        => ConstrutorLeituraFluxoCaixa.Construir(lancamentos, new DateTime(2026, 10, 1), Hoje, meta).Meses;

    private static Lancamento Receita(int mes, int dia, decimal valor, bool pago = true) => new()
    {
        Tipo = EnumTipoLancamento.Receita, Valor = valor, Descricao = "Receita", DataVencimento = new(2027, mes, dia),
        StatusLancamento = pago ? EnumStatusLancamento.Recebido : EnumStatusLancamento.Pendente
    };

    private static Lancamento Despesa(int mes, int dia, decimal valor, bool pago = true, Categoria? categoria = null) => new()
    {
        Tipo = EnumTipoLancamento.Despesa, Valor = valor, Descricao = "Despesa", DataVencimento = new(2027, mes, dia), Categoria = categoria,
        StatusLancamento = pago ? EnumStatusLancamento.Pago : EnumStatusLancamento.Pendente
    };

    private static Lancamento DoBanco(Lancamento lancamento, string usuarioId)
    {
        lancamento.UsuarioId = usuarioId;
        return lancamento;
    }

    private FluxoCaixaAppService Servico()
    {
        var db = Contexto();
        return new(new LancamentoRepository(db), new PerfilFinanceiroRepository(db), new RelogioFixo());
    }

    private ApplicationDbContext Contexto() => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    private sealed class RelogioFixo : TimeProvider
    {
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
        public override DateTimeOffset GetUtcNow() => new(Hoje.AddHours(10), TimeSpan.Zero);
    }
}
