using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Application.DTOs.PlanoEstrategicoFinanceiro;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Application.Services;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Infra;
using MinhasFinancas.Infra.Data.Repositories;
using Moq;
using Xunit;

namespace MinhasFinancas.Testes;

public sealed class PlanoEstrategicoTestes : IAsyncLifetime
{
    private const string Titular = "titular";
    private static readonly DateTime Hoje = new(2027, 3, 14);
    private readonly string _conexao = $"Data Source={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly Relogio _relogio = new() { Agora = new(2027, 3, 14, 15, 0, 0, TimeSpan.Zero) };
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

    [Theory]
    [InlineData(8000, 3200, "2027-09-30", 800)]
    [InlineData(1000, 0, "2027-06-30", 333.34)]
    [InlineData(1000, 0, "2027-03-31", 1000)]
    [InlineData(1000, 0, "2027-03-14", 1000)]
    public void CalculaQuantoGuardarPorMes(double alvo, double atual, string prazo, double esperado)
        => Assert.Equal((decimal)esperado, ConstrutorLeituraPlanoEstrategico.CalcularPorMes((decimal)alvo, (decimal)atual, DateTime.Parse(prazo), Hoje));

    [Theory]
    [InlineData(null, 0, "2027-09-30")]
    [InlineData(1000, 0, null)]
    [InlineData(1000, 0, "2027-03-13")]
    [InlineData(1000, 1000, "2027-09-30")]
    public void SemValorPrazoOuFaltaNaoCalcula(int? alvo, int atual, string? prazo)
        => Assert.Null(ConstrutorLeituraPlanoEstrategico.CalcularPorMes(alvo, atual, prazo is null ? null : DateTime.Parse(prazo), Hoje));

    [Fact]
    public void ComparaOPlanoComASobraDoMes()
    {
        // Renda de 5.000 e despesas de 2.000: sobram 3.000.
        Objetivo[] objetivos = [new("Viagem", 1, 6000m, 0m, 6), new("Reserva", 3, 24000m, 0m, 12)];
        var falta = Ler(5000m, [.. objetivos, new("Curso", 2, null, null, null)]);
        Assert.Equal((3000m, 3000m, "março"), (falta.PedePorMes, falta.SobraDoMes, falta.Mes));
        Assert.Equal(("O plano cabe no que sobra por mês", "Ele usa tudo o que sobra em março."), (falta.Frase, falta.Apoio));

        Assert.Equal("Faltam R$\u00a0500,00 por mês para cumprir os prazos", Ler(4500m, objetivos).Frase);
        Assert.Equal("Ainda ficam R$\u00a01.000,00 livres por mês, depois de guardar para os objetivos com valor e prazo.", Ler(6000m, objetivos).Apoio);

        var vermelho = Ler(1000m, objetivos);
        Assert.Equal(("Faltam R$\u00a04.000,00 por mês para cumprir os prazos", "Em março, as despesas passam da renda. Reduza as despesas ou adie os prazos."), (vermelho.Frase, vermelho.Apoio));

        var semRenda = Ler(0m, objetivos);
        Assert.Null(semRenda.SobraDoMes);
        Assert.Equal(("O plano pede R$\u00a03.000,00 por mês", "Registre a renda de março para comparar com o que sobra."), (semRenda.Frase, semRenda.Apoio));
    }

    [Fact]
    public void AvisaPrazoVencidoValorAtingidoEFimDoPlano()
    {
        var vencido = Ler(5000m, [new("Viagem", 1, 6000m, 0m, -1)]);
        Assert.Equal("Um objetivo passou do prazo", vencido.Frase);
        Assert.Equal((SituacaoObjetivoPlano.PrazoVencido, "fevereiro de 2027", (decimal?)null), (vencido.Objetivos[0].Situacao, vencido.Objetivos[0].Prazo, vencido.Objetivos[0].ValorPorMes));

        // Quem chegou ao valor não está atrasado, mesmo depois do prazo.
        var atingido = Ler(5000m, [new("Viagem", 1, 6000m, 6000m, -1)]);
        Assert.Equal((SituacaoObjetivoPlano.ValorAtingido, 100m), (atingido.Objetivos[0].Situacao, atingido.Objetivos[0].Percentual));
        Assert.Equal("Há objetivo pronto para concluir", atingido.Frase);

        Assert.Equal("Defina valor e prazo para saber quanto guardar", Ler(5000m, [new("Curso", 1, 500m, 0m, null)]).Frase);
        Assert.Equal("Você concluiu todos os objetivos", Ler(5000m, [new("Curso", 1, 500m, 0m, 2, 2)]).Frase);
        Assert.Equal(("Nenhum objetivo em aberto", 0m), (Ler(5000m, [new("Curso", 1, 500m, 0m, 2, 3)]).Frase, Ler(5000m, [new("Curso", 1, 500m, 0m, 2, 3)]).PedePorMes));
    }

    [Fact]
    public async Task SemPlanoRespondeVazioEDepoisGravaNaOrdemDaPrioridade()
    {
        var vazio = Abrir(await Servico().BuscarVisaoGeralAsync(Titular));
        Assert.Null(vazio.Plano);
        Assert.Null(vazio.Leitura);
        Assert.Empty(vazio.Mudancas);

        Assert.False((await Servico().CadastrarAsync(Titular, Dados())).Sucesso);
        var criado = await Criar(Novo("Curso", 0), Novo("Reserva", 3, 24000m, 100m, 12), Novo("Viagem", 3, 6000m, 0m, 6));
        Assert.Equal(["Viagem", "Reserva", "Curso"], criado.Plano!.Objetivos.Select(x => x.Titulo));
        Assert.Equal([1, 2, 3], criado.Plano.Objetivos.Select(x => x.Ordem));
        Assert.Equal([0, 1, 0], criado.Plano.Objetivos.Select(x => (int)x.Status));
        Assert.Equal(criado.Plano.Objetivos.Select(x => x.Id!.Value), criado.Leitura!.Objetivos.Select(x => x.Id));
        Assert.Equal(["Plano criado com 3 objetivos"], Assert.Single(criado.Mudancas).Textos);

        // Um segundo plano esconderia o primeiro.
        Assert.False((await Servico().CadastrarAsync(Titular, Dados(Novo("Outro", 1)))).Sucesso);
    }

    [Fact]
    public async Task HistoricoJuntaODiaEReconheceObjetivoRenomeado()
    {
        var plano = (await Criar(Novo("Viagem", 1, 6000m, 0m, 6), Novo("Curso", 0))).Plano!;
        Passar(1);

        plano = (await Salvar(plano, x => x[0].ValorAtual = 500m)).Plano!;
        var dia = await Salvar(plano, x => { x[0].ValorAtual = 900m; x[0].Titulo = "Viagem ao Chile"; x[1].Status = EnumStatusObjetivoPlanoEstrategico.Concluido; });
        Assert.Equal(2, dia.Mudancas.Count);
        Assert.Equal(
            ["Viagem agora se chama Viagem ao Chile", "Viagem ao Chile: valor até agora definido em R$\u00a0900,00", "Curso: objetivo concluído"],
            dia.Mudancas[0].Textos);
        Assert.Equal(DateTimeKind.Utc, dia.Mudancas[0].Data.Kind);

        Passar(1);
        var depois = await Salvar(dia.Plano!, x =>
        {
            x[0].ValorAtual = 1200m;
            x[0].DataAlvo = new DateTime(2027, 12, 31);
            x[0].Prioridade = EnumPrioridadeObjetivoPlanoEstrategico.Critica;
            x.RemoveAt(1);
            x.Add(Novo("Carro", 1));
        });
        Assert.Equal(
            [
                "Viagem ao Chile: valor até agora de R$\u00a0900,00 para R$\u00a01.200,00",
                "Viagem ao Chile: prazo de setembro de 2027 para dezembro de 2027",
                "Viagem ao Chile: prioridade de média para máxima",
                "Novo objetivo: Carro",
                "Curso: objetivo excluído"
            ],
            depois.Mudancas[0].Textos);

        // Ir e voltar no mesmo dia não deixa rastro.
        Passar(1);
        var mudado = await Salvar(depois.Plano!, x => x[0].ValorAtual = 5000m);
        Assert.Equal(4, mudado.Mudancas.Count);
        Assert.Equal(3, (await Salvar(mudado.Plano!, x => x[0].ValorAtual = 1200m)).Mudancas.Count);
    }

    [Fact]
    public async Task SalvarSemMudancaNaoCriaVersaoEVersaoAntigaNaoGrava()
    {
        var criado = (await Criar(Novo("Viagem", 1, 6000m, 0m, 6))).Plano!;
        Assert.Equal(1, (await Salvar(criado, _ => { })).Plano!.NumeroVersao);

        var semObjetivos = await Salvar(criado, x => x.Clear());
        Assert.Equal((2, 0), (semObjetivos.Plano!.NumeroVersao, semObjetivos.Plano.Objetivos.Count));
        Assert.Equal(criado.Nome, semObjetivos.Plano.Nome);

        Assert.False((await Servico().AtualizarVersaoAsync(Titular, criado.Id, Dados(Novo("Outro", 1)))).Sucesso);
        await using var db = Contexto();
        Assert.Single(await db.PlanoEstrategicoFinanceiro.Where(x => x.Ativo).ToListAsync());
    }

    [Fact]
    public async Task RecusaValoresETextosForaDoLimite()
    {
        SalvarPlanoEstrategicoFinanceiroDTO[] invalidos =
        [
            Dados(Novo("Viagem", 1, -1m)), Dados(Novo("Viagem", 1, 1000m, -1m)), Dados(Novo("Viagem", 1, 1_000_000_000m)),
            Dados(Novo(" ", 1)), Dados(Novo(new string('a', 201), 1)), Dados(Novo("Viagem", 9))
        ];
        foreach (var dados in invalidos)
        {
            Assert.Equal(System.Net.HttpStatusCode.BadRequest, (await Servico().CadastrarAsync(Titular, dados)).HttpStatusCode);
        }
    }

    [Fact]
    public void SimularRespondeSemGravar()
    {
        PreviaObjetivoPlano Simular(decimal? alvo, decimal? atual, DateTime? prazo) => (PreviaObjetivoPlano)Servico().SimularObjetivo(new(alvo, atual, prazo)).Dados!;

        Assert.Equal(new(800m, "Para chegar no prazo, guarde R$\u00a0800,00 por mês."), Simular(8000m, 3200m, new(2027, 9, 30)));
        Assert.Equal(new(null, "Você chegou ao valor deste objetivo."), Simular(100m, 100m, null));
        Assert.Equal(new(null, "Esse prazo já passou. Escolha uma data futura."), Simular(100m, 0m, new(2027, 2, 28)));
        Assert.Equal(new(null, null), Simular(100m, 0m, null));
        Assert.False(Servico().SimularObjetivo(new(-1m, 0m, null)).Sucesso);
    }

    private sealed record Objetivo(string Titulo, int Prioridade, decimal? Alvo, decimal? Atual, int? Meses, int Status = 0);

    private static LeituraPlanoEstrategico Ler(decimal renda, Objetivo[] objetivos) => ConstrutorLeituraPlanoEstrategico.Construir(
        new()
        {
            Objetivos = objetivos.Select(x => new ObjetivoPlanoEstrategico
            {
                Titulo = x.Titulo, Prioridade = (EnumPrioridadeObjetivoPlanoEstrategico)x.Prioridade, ValorAlvo = x.Alvo, ValorAtual = x.Atual,
                DataAlvo = Prazo(x.Meses), Status = (EnumStatusObjetivoPlanoEstrategico)x.Status
            }).ToList()
        },
        Analise(renda));

    private static DateTime? Prazo(int? meses) => meses is { } quantidade ? new DateTime(2027, 3, 1).AddMonths(quantidade + 1).AddDays(-1) : null;

    private static ContextoAnaliseFinanceira Analise(decimal renda) => new()
    {
        DataReferencia = Hoje,
        Lancamentos = renda > 0m ? [Lancamento(EnumTipoLancamento.Receita, renda), Lancamento(EnumTipoLancamento.Despesa, 2000m)] : [],
        Ativos = [],
        Passivos = []
    };

    private static Lancamento Lancamento(EnumTipoLancamento tipo, decimal valor) => new()
    {
        Tipo = tipo, Valor = valor, DataVencimento = Hoje.AddDays(-3), DataEfetivacao = Hoje.AddDays(-3),
        StatusLancamento = tipo == EnumTipoLancamento.Receita ? EnumStatusLancamento.Recebido : EnumStatusLancamento.Pago
    };

    private static ObjetivoPlanoEstrategicoDTO Novo(string titulo, int prioridade, decimal? alvo = null, decimal? atual = null, int? meses = null) => new()
    {
        Titulo = titulo, Prioridade = (EnumPrioridadeObjetivoPlanoEstrategico)prioridade, ValorAlvo = alvo, ValorAtual = atual, DataAlvo = Prazo(meses)
    };

    private static SalvarPlanoEstrategicoFinanceiroDTO Dados(params ObjetivoPlanoEstrategicoDTO[] objetivos) => new() { Nome = "Meu plano", Objetivos = [.. objetivos] };

    private void Passar(int dias) => _relogio.Agora = _relogio.Agora.AddDays(dias);

    private async Task<VisaoGeralPlanoEstrategicoDTO> Criar(params ObjetivoPlanoEstrategicoDTO[] objetivos) => Abrir(await Servico().CadastrarAsync(Titular, Dados(objetivos)));

    private async Task<VisaoGeralPlanoEstrategicoDTO> Salvar(PlanoEstrategicoFinanceiroDetalheDTO plano, Action<List<ObjetivoPlanoEstrategicoDTO>> mudar)
    {
        _relogio.Agora = _relogio.Agora.AddMinutes(1);
        var dados = Dados([.. plano.Objetivos.Select(x => new ObjetivoPlanoEstrategicoDTO
        {
            Id = x.Id, Titulo = x.Titulo, Prioridade = x.Prioridade, Status = x.Status, ValorAlvo = x.ValorAlvo, ValorAtual = x.ValorAtual, DataAlvo = x.DataAlvo
        })]);
        mudar(dados.Objetivos);
        return Abrir(await Servico().AtualizarVersaoAsync(Titular, plano.Id, dados));
    }

    private static VisaoGeralPlanoEstrategicoDTO Abrir(RetornoGenerico retorno)
    {
        Assert.True(retorno.Sucesso, retorno.MensagemSistema);
        return (VisaoGeralPlanoEstrategicoDTO)retorno.Dados!;
    }

    private PlanoEstrategicoFinanceiroAppService Servico()
    {
        var usuarios = new Mock<IUsuarioAppService>();
        usuarios.Setup(x => x.BuscarUmUsuario(It.IsAny<string>())).ReturnsAsync(new RetornoGenerico { Sucesso = true });
        var analise = new Mock<IAnaliseFinanceiraAppService>();
        analise.Setup(x => x.BuscarContextoAnaliseInternoAsync(It.IsAny<string>(), It.IsAny<DateTime?>())).ReturnsAsync(() => Analise(5000m));
        return new(usuarios.Object, new PlanoEstrategicoFinanceiroRepository(Contexto()), analise.Object, _relogio);
    }

    private ApplicationDbContext Contexto() => new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_conexao).Options);

    private sealed class Relogio : TimeProvider
    {
        public DateTimeOffset Agora { get; set; }
        public override DateTimeOffset GetUtcNow() => Agora;
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
    }
}
