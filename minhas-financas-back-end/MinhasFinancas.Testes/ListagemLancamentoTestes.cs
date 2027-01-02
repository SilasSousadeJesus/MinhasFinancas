using AutoMapper;
using MinhasFinancas.Application.DTOs.Lancamento;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class ListagemLancamentoTestes
{
    private const string Titular = "titular";

    [Fact]
    public async Task TotaisSomamTodasAsPaginasSemCancelados()
    {
        var resultado = await Listar(new() { TamanhoPagina = 1 },
            Novo("Salário", 5000m, EnumTipoLancamento.Receita),
            Novo("Aluguel", 1500m, EnumTipoLancamento.Despesa, EnumStatusLancamento.Pago),
            Novo("Mercado", 500.50m, EnumTipoLancamento.Despesa),
            Novo("Cancelada", 900m, EnumTipoLancamento.Despesa, EnumStatusLancamento.Cancelado),
            Novo("Aporte", 300m, EnumTipoLancamento.InvestimentoDeposito));

        Assert.Single(resultado.Itens);
        Assert.Equal(5, resultado.TotalItens);
        Assert.Equal(5000m, resultado.Totais.Receitas);
        Assert.Equal(2000.50m, resultado.Totais.Despesas);
        Assert.Equal(2999.50m, resultado.Totais.Diferenca);
    }

    [Fact]
    public async Task TotaisAcompanhamOFiltro()
    {
        var resultado = await Listar(new() { BuscaDescricao = "merc" },
            Novo("Mercado", 500m, EnumTipoLancamento.Despesa),
            Novo("Aluguel", 1500m, EnumTipoLancamento.Despesa));

        Assert.Equal(500m, resultado.Totais.Despesas);
    }

    [Fact]
    public async Task AtrasadosTrazSomenteDespesaPendenteVencidaAntesDeHoje()
    {
        var resultado = await Listar(new() { Atrasados = true },
            Novo("Ontem", 10m, EnumTipoLancamento.Despesa, dias: -1),
            Novo("Hoje", 10m, EnumTipoLancamento.Despesa),
            Novo("Paga", 10m, EnumTipoLancamento.Despesa, EnumStatusLancamento.Pago, -1),
            Novo("Receita", 10m, EnumTipoLancamento.Receita, dias: -1));

        Assert.Equal("Ontem", Assert.Single(resultado.Itens).Descricao);
    }

    [Fact]
    public async Task PendentesNaoTrazemAporteJaAplicado()
    {
        var resultado = await Listar(new() { StatusLancamento = (int)EnumStatusLancamento.Pendente },
            Novo("Conta", 10m, EnumTipoLancamento.Despesa),
            Novo("Aporte", 10m, EnumTipoLancamento.InvestimentoDeposito));

        Assert.Equal("Conta", Assert.Single(resultado.Itens).Descricao);
    }

    private static Lancamento Novo(string descricao, decimal valor, EnumTipoLancamento tipo,
        EnumStatusLancamento status = EnumStatusLancamento.Pendente, int dias = 0) => new()
    {
        Id = Guid.NewGuid(), UsuarioId = Titular, Descricao = descricao, Valor = valor, Tipo = tipo,
        StatusLancamento = status, DataLancamento = DateTime.Today, DataVencimento = DateTime.Today.AddDays(dias)
    };

    private static async Task<ResultadoLancamentosDTO> Listar(FiltroListagemLancamentoDTO filtro, params Lancamento[] lancamentos)
    {
        var repositorio = new Mock<ILancamentoRepository>();
        repositorio.Setup(x => x.BuscarTodosOsElementosAsync(Titular)).ReturnsAsync([.. lancamentos]);
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(Titular)).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        var servico = new LancamentoAppService(
            Mock.Of<IMapper>(), repositorio.Object, usuarios.Object, Mock.Of<IContaAppService>(),
            Mock.Of<IBemPatrimonialAppService>(), Mock.Of<ICategoriaAppService>(), Mock.Of<ICartaoAppService>(),
            Mock.Of<IExcelReport<LancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<ModeloImportacaoLancamentosExcelReportData>>(),
            Mock.Of<IExcelReport<FluxoCaixaSimplesExcelReportData>>());

        var retorno = await servico.BuscarTodosOsElementosAsync(Titular, filtro);
        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        return Assert.IsType<ResultadoLancamentosDTO>(retorno.Dados);
    }
}
