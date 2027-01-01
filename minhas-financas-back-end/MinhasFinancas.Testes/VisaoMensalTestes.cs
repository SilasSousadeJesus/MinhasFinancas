using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using Xunit;

namespace MinhasFinancas.Testes;

public class VisaoMensalTestes
{
    private static readonly DateTime Hoje = new(2027, 3, 14, 10, 30, 0);
    private readonly Cartao _cartao = new() { Id = Guid.NewGuid(), NomeCartao = "Roxo" };

    // Mesmo cenário sintético do protótipo aprovado.
    private List<Lancamento> Marco() =>
    [
        Realizado("Aluguel", 1, 1650m), Realizado("Salário", 5, 6840m, EnumTipoLancamento.Receita),
        Realizado("Mercado", 8, 612.40m), Realizado("Condomínio", 10, 480m), Realizado("Curso", 11, 700m),
        Realizado("Combustível", 13, 290m), Realizado("Cinema", 13, 180m),
        Pendente("Internet", 12, 119.90m), Pendente("Energia", 18, 214.60m),
        Pendente("Compra 1", 20, 1000m, cartao: _cartao.Id), Pendente("Compra 2", 20, 152.40m, cartao: _cartao.Id),
        Pendente("Projeto", 25, 1200m, EnumTipoLancamento.Receita)
    ];

    [Fact]
    public void CalculaSaldoPrevistoPontoMaisBaixoEDiasPassados()
    {
        var visao = Calcular(Marco(), 4312.75m);

        Assert.Equal(31, visao.Dias.Count);
        Assert.Equal(4312.75m, Dia(visao, 14).Saldo);
        Assert.False(Dia(visao, 14).Previsto);
        Assert.Equal(4192.85m, Dia(visao, 15).Saldo);
        Assert.Equal(new PontoMaisBaixoDoMes(new DateTime(2027, 3, 20), 2825.85m), visao.PontoMaisBaixo);
        Assert.Equal(4025.85m, visao.SaldoPrevistoFimDoMes);
        Assert.Equal(visao.SaldoPrevistoFimDoMes, Dia(visao, 31).Saldo);
        Assert.Equal(4782.75m, Dia(visao, 12).Saldo);
        Assert.Equal(-264.85m, Dia(visao, 4).Saldo);
    }

    [Fact]
    public void JuntaComprasDoCartaoPorVencimentoESeparaAtrasadas()
    {
        var visao = Calcular(Marco(), 4312.75m);

        Assert.Equal(["Internet", "Energia", "Cartão Roxo"], visao.ContasAPagar.Select(x => x.Descricao));
        Assert.Equal([true, false, false], visao.ContasAPagar.Select(x => x.Atrasada));
        Assert.Equal(1152.40m, visao.ContasAPagar[2].Valor);
        Assert.Equal(2, visao.ContasAPagar[2].LancamentoIds.Count);
        Assert.Equal(new MovimentoDoDia("Cartão Roxo", -1152.40m), Assert.Single(Dia(visao, 20).Movimentos));
    }

    [Fact]
    public void ResumeOMesEAsCategoriasPagas()
    {
        var visao = Calcular([.. Marco(), Pendente("Aporte", 6, 900m, EnumTipoLancamento.InvestimentoDeposito)], 4312.75m);
        Assert.Equal(new ResumoDoMes(900m, 900m, 0m), visao.Investimentos);
        Assert.Equal(4025.85m, visao.SaldoPrevistoFimDoMes);
        Assert.Equal(new ResumoDoMes(8040m, 6840m, 1200m), visao.Receitas);
        Assert.Equal(new ResumoDoMes(5399.30m, 3912.40m, 1486.90m), visao.Despesas);
        Assert.Equal(3912.40m, visao.DespesasPagasPorCategoria.Sum(x => x.Valor));
    }

    [Fact]
    public void PagarAtrasadaMantemAPrevisaoDoFimDoMes()
    {
        var antes = Calcular(Marco(), 4312.75m);
        var lancamentos = Marco();
        var internet = lancamentos.Single(x => x.Descricao == "Internet");
        internet.StatusLancamento = EnumStatusLancamento.Pago;
        internet.DataEfetivacao = Hoje;

        var depois = Calcular(lancamentos, 4312.75m - 119.90m);
        Assert.Equal(antes.SaldoPrevistoFimDoMes, depois.SaldoPrevistoFimDoMes);
        Assert.Equal(Dia(antes, 13).Saldo, Dia(depois, 13).Saldo);
    }

    [Fact]
    public void ReceitaAtrasadaECanceladosFicamForaDaPrevisao()
    {
        var cancelada = Pendente("Cancelada", 20, 900m);
        cancelada.StatusLancamento = EnumStatusLancamento.Cancelado;
        var visao = Calcular([Pendente("Venda", 10, 500m, EnumTipoLancamento.Receita), cancelada], 100m);
        Assert.Equal(100m, visao.SaldoPrevistoFimDoMes);
        Assert.Empty(visao.ContasAPagar);
    }

    [Fact]
    public void UltimoDiaDoMesIncluiOQueAindaEstaPendente()
    {
        var visao = new VisaoMensalService().Calcular(
            [Pendente("Internet", 31, 80m)], [new Conta { Saldo = 50m }], [], new DateTime(2027, 3, 31));
        Assert.Equal(50m, Dia(visao, 31).Saldo);
        Assert.Equal(-30m, visao.SaldoPrevistoFimDoMes);
        Assert.Equal(-30m, visao.PontoMaisBaixo.Saldo);
    }

    [Fact]
    public void SemDadosDevolveOMesZerado()
    {
        var visao = new VisaoMensalService().Calcular([], [], [], Hoje);
        Assert.False(visao.PossuiContas);
        Assert.False(visao.PossuiLancamentos);
        Assert.All(visao.Dias, x => Assert.Equal(0m, x.Saldo));
    }

    [Theory]
    [InlineData(742, 700, 799, "Muito Bom", 58)]
    [InlineData(700, 700, 799, "Muito Bom", 100)]
    [InlineData(1000, 900, 1000, null, null)]
    public void FaixaDoMfScoreSegueAClassificacao(int nota, int inicio, int fim, string? proxima, int? pontos)
    {
        var faixa = SaudeFinanceiraService.ObterFaixa(nota);
        Assert.Equal((inicio, fim, proxima, pontos),
            (faixa.Inicio, faixa.Fim, faixa.ProximaClassificacao, faixa.PontosParaProxima));
    }

    private VisaoMensalFinanceira Calcular(List<Lancamento> lancamentos, decimal saldo) =>
        new VisaoMensalService().Calcular(lancamentos, [new Conta { Saldo = saldo }], [_cartao], Hoje);

    private static SaldoDoDia Dia(VisaoMensalFinanceira visao, int dia) => visao.Dias.Single(x => x.Data.Day == dia);

    private static Lancamento Pendente(string descricao, int dia, decimal valor,
        EnumTipoLancamento tipo = EnumTipoLancamento.Despesa, Guid? cartao = null) => new()
    {
        Id = Guid.NewGuid(), Descricao = descricao, Valor = valor, Tipo = tipo, CartaoId = cartao,
        DataVencimento = new DateTime(2027, 3, dia), StatusLancamento = EnumStatusLancamento.Pendente
    };

    private static Lancamento Realizado(string descricao, int dia, decimal valor, EnumTipoLancamento tipo = EnumTipoLancamento.Despesa)
    {
        var lancamento = Pendente(descricao, dia, valor, tipo);
        lancamento.StatusLancamento = tipo == EnumTipoLancamento.Receita ? EnumStatusLancamento.Recebido : EnumStatusLancamento.Pago;
        lancamento.DataEfetivacao = lancamento.DataVencimento;
        return lancamento;
    }
}
