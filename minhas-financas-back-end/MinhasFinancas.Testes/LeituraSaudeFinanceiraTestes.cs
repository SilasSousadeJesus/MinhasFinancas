using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Enums;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Indicadores;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using Xunit;

namespace MinhasFinancas.Testes;

public class LeituraSaudeFinanceiraTestes
{
    private static readonly DateTime Hoje = new(2027, 3, 14);
    private const string Versao = "versao-atual";

    [Fact]
    public void HistoricoTrazOMesIgnoraOMesAtualEPrefereAVersaoAtual()
    {
        var (painel, leitura) = Ler(Contexto(Receita(8000m), Despesa(5000m)),
            Nota(2027, 3, 900), Nota(2027, 2, 300, "antiga"), Nota(2027, 2, 700), Nota(2027, 1, 690),
            Nota(2026, 12, 680), Nota(2026, 11, 670), Nota(2026, 10, 660), Nota(2026, 9, 650));

        Assert.Equal(
            [(2026, 10, 660), (2026, 11, 670), (2026, 12, 680), (2027, 1, 690), (2027, 2, 700)],
            leitura.Historico.Select(x => (x.Ano, x.Mes, x.Nota)));
        Assert.Equal((2027, 3), (leitura.AnoReferencia, leitura.MesReferencia));
        Assert.Equal(painel.Resumo.MfScore.PontuacaoFinal - 700, leitura.Variacao);
    }

    [Fact]
    public void VariacaoNaoComparaVersoesDiferentesDoModelo()
    {
        Assert.Null(Ler(Contexto(Receita(8000m)), Nota(2027, 2, 700, "antiga")).Leitura.Variacao);
        Assert.Null(Ler(Contexto(Receita(8000m))).Leitura.Variacao);
    }

    [Fact]
    public void PassosSeguemOsPontosPerdidosEIgnoramAreasFortes()
    {
        var leitura = Ler(Contexto(Receita(8000m), Despesa(5000m))).Leitura;

        Assert.Equal(100m, leitura.Areas.Sum(x => x.Peso));
        var passos = leitura.PorOndeComecar.Select(codigo => leitura.Areas.Single(x => x.Codigo == codigo)).ToList();
        Assert.InRange(passos.Count, 1, 3);
        Assert.All(passos, x => Assert.True(x.Nota < 80));
        Assert.Equal(passos.OrderByDescending(x => x.PontosPerdidos).Select(x => x.Codigo), leitura.PorOndeComecar);
        Assert.Equal(CodigoPilarMfScoreFinanceiro.LiquidezEReserva, leitura.PorOndeComecar[0]);
    }

    [Fact]
    public void DescontosFechamComANotaFinalEAtrasoExplicaOsPontos()
    {
        var atrasada = Despesa(500m, Hoje.AddDays(-12), EnumStatusLancamento.Pendente);
        var (painel, leitura) = Ler(Contexto(Receita(8000m), Despesa(3000m), atrasada));
        var score = painel.Resumo.MfScore;

        Assert.Equal(score.PontuacaoFinal, score.PontuacaoBase - leitura.Descontos.Sum(x => x.Pontos) + leitura.AjusteArredondamento);
        Assert.Contains(leitura.Descontos, x => x.Descricao == "Conta atrasada há 12 dias");
        Assert.Equal((12, 500m), (leitura.Atraso!.Dias, leitura.Atraso.Valor));
        Assert.True(leitura.Atraso.Pontos > 0m);
        Assert.Single(leitura.PorOndeComecar, codigo => Area(leitura, codigo).Passo == "Coloque as contas em dia");
        Assert.Equal(DestinoAcaoSaudeFinanceira.LancamentosAtrasados, Area(leitura, CodigoPilarMfScoreFinanceiro.EndividamentoEObrigacoes).Destino);
    }

    [Fact]
    public void ContaPagaComAtrasoApareceComoDescontoSemAtrasoAtual()
    {
        var paga = Despesa(500m, Hoje.AddDays(-12));
        paga.DataEfetivacao = Hoje.AddDays(-2);
        var (painel, leitura) = Ler(Contexto(Receita(8000m), paga));
        var score = painel.Resumo.MfScore;

        Assert.Null(leitura.Atraso);
        Assert.Contains(leitura.Descontos, x => x.Descricao == "Conta paga com atraso nos últimos 90 dias");
        Assert.Equal(score.PontuacaoFinal, score.PontuacaoBase - leitura.Descontos.Sum(x => x.Pontos) + leitura.AjusteArredondamento);
    }

    [Fact]
    public void ReservaMostraCoberturaMetaEQuantoFalta()
    {
        var contexto = Contexto(Receita(8000m), Despesa(5000m));
        contexto.Ativos = [Dinheiro(10000m)];
        var area = Area(Ler(contexto).Leitura, CodigoPilarMfScoreFinanceiro.LiquidezEReserva);

        Assert.Equal("Sua reserva cobre 2 meses de despesas. Sua meta é 6 meses.", area.Frase);
        Assert.Contains("cerca de 7 meses", area.Acao);
        Assert.Equal("A meta é R$\u00a030.000,00. Faltam R$\u00a020.000,00.", area.Numeros[0].Nota);
        Assert.Equal("6,7 meses", area.Numeros[1].Valor);
    }

    [Fact]
    public void PassarDoLimiteDaPessoaApareceMesmoQuandoAFaixaDoMotorEBoa()
    {
        var contexto = Contexto(Receita(10000m), Despesa(7000m));
        contexto.ConfiguracaoPerfilFinanceiro!.PercentualMaximoComprometimentoRenda = 60m;
        var leitura = Ler(contexto);
        var numero = Area(leitura.Leitura, CodigoPilarMfScoreFinanceiro.FluxoDeCaixa).Numeros[2];

        Assert.Equal(StatusIndicadorFinanceiro.Bom, leitura.Painel.Indicadores.ComprometimentoRenda.Status);
        Assert.Equal((StatusIndicadorFinanceiro.Atencao, "Acima do seu limite", 60m), (numero.Status, numero.Situacao, numero.Marcador));
    }

    [Fact]
    public void SemRendaNaoInventaPercentual()
    {
        var leitura = Ler(Contexto(Despesa(5000m), Despesa(100m, Hoje.AddDays(5), EnumStatusLancamento.Pendente))).Leitura;
        var fluxo = Area(leitura, CodigoPilarMfScoreFinanceiro.FluxoDeCaixa);

        Assert.Equal("Há despesas neste mês, mas nenhuma receita registrada.", fluxo.Frase);
        Assert.Equal(("Sem cálculo", (StatusIndicadorFinanceiro?)null, (decimal?)null), (fluxo.Numeros[1].Valor, fluxo.Numeros[1].Status, fluxo.Numeros[1].Barra));
        Assert.All(leitura.RendaComprometida, x => Assert.Null(x.Percentual));
        Assert.Equal(100m, leitura.RendaComprometida[0].Obrigacoes);
    }

    [Fact]
    public void SemDadosESemPerfilIndicaOQueFalta()
    {
        var contexto = Contexto();
        contexto.ConfiguracaoPerfilFinanceiro = null;
        var (painel, leitura) = Ler(contexto);

        Assert.True(painel.Resumo.MfScore.DadosEssenciaisInsuficientes);
        Assert.Equal((false, false, false), (leitura.PossuiLancamentos, leitura.PossuiBensOuDividas, leitura.PerfilCompleto));
        Assert.Equal(5, leitura.Areas.Count);
        Assert.All(leitura.Areas, x => Assert.False(string.IsNullOrWhiteSpace(x.Passo) || string.IsNullOrWhiteSpace(x.Frase) || string.IsNullOrWhiteSpace(x.Acao)));
        Assert.Equal("Faltam 5 metas ou limites no seu perfil financeiro.", Area(leitura, CodigoPilarMfScoreFinanceiro.PlanejamentoEDisciplina).Frase);
    }

    private static (PainelSaudeFinanceira Painel, LeituraSaudeFinanceira Leitura) Ler(ContextoAnaliseFinanceira contexto, params NotaMensalMfScore[] historico)
    {
        var calculadores = typeof(ICalculadorIndicadorFinanceiro).Assembly.GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && typeof(ICalculadorIndicadorFinanceiro).IsAssignableFrom(t))
            .Select(t => (ICalculadorIndicadorFinanceiro)Activator.CreateInstance(t)!);
        var complemento = ConstrutorContextoComplementarMfScoreFinanceiro.Construir(contexto);
        var painel = new SaudeFinanceiraService().GerarPainel(new IndicadoresFinanceirosService(calculadores).Calcular(contexto), complemento);
        painel.Resumo.MfScore.VersaoModelo = Versao;
        return (painel, ConstrutorLeituraSaudeFinanceira.Construir(painel, contexto, complemento, historico));
    }

    private static AreaSaudeFinanceira Area(LeituraSaudeFinanceira leitura, CodigoPilarMfScoreFinanceiro codigo)
        => leitura.Areas.Single(x => x.Codigo == codigo);

    private static ContextoAnaliseFinanceira Contexto(params Lancamento[] lancamentos)
    {
        var perfil = PerfilFinanceiroInicialService.CriarConfiguracaoInicial(Guid.Empty, Hoje);
        perfil.MesesReservaEmergenciaDesejados = 6;
        perfil.PercentualReservaEmergenciaDesejado = 100m;
        return new() { DataReferencia = Hoje, Lancamentos = lancamentos, ConfiguracaoPerfilFinanceiro = perfil };
    }

    private static Lancamento Receita(decimal valor) => new()
    {
        Tipo = EnumTipoLancamento.Receita, Valor = valor, DataVencimento = Hoje.AddDays(-5), StatusLancamento = EnumStatusLancamento.Recebido
    };

    private static Lancamento Despesa(decimal valor, DateTime? vencimento = null, EnumStatusLancamento status = EnumStatusLancamento.Pago) => new()
    {
        Tipo = EnumTipoLancamento.Despesa, Valor = valor, DataVencimento = vencimento ?? Hoje.AddDays(-3), StatusLancamento = status,
        DataEfetivacao = status == EnumStatusLancamento.Pago ? vencimento ?? Hoje.AddDays(-3) : null
    };

    private static BemPatrimonial Dinheiro(decimal valor) => new()
    {
        Tipo = EnumBemPatrimonial.DinheiroEmConta, DataPermanencia = [new() { Valor = valor, DataPermanencia = Hoje }]
    };

    private static NotaMensalMfScore Nota(int ano, int mes, int nota, string versao = Versao)
        => new() { Ano = ano, Mes = mes, Nota = nota, VersaoModelo = versao };
}
