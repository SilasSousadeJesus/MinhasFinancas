using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using MinhasFinancas.Domain.Services.DashBoard.ClassesDoDashboard;
using System.Globalization;

namespace MinhasFinancas.Domain.Services.DashBoard
{
    public class Dashboard
    {
        private int anoCorrente;
        private int mesCorrente;
        private int mesAnterior;

        public Dashboard(List<Lancamento> listaLancamentos, PainelIndicadoresFinanceiros? indicadoresFinanceiros = null)
        {
            anoCorrente = DateTime.Now.Year;
            mesCorrente = DateTime.Now.Month;
            mesAnterior = mesCorrente == 1 ? 12 : mesCorrente - 1;
            IndicadoresFinanceiros = indicadoresFinanceiros ?? new PainelIndicadoresFinanceiros();

            Calcular(listaLancamentos);
        }

        public ReceitaDashBoard Receita { get; set; }
        public DespesaDashBoard Despesa { get; set; }
        public InvestimentoDashBoard Investimento { get; set; }
        public ResultadoDashBoard Resultado { get; set; }
        public ContasApagarDashboard ContasApagarDashboard { get; set; }
        public List<ReceitaDespesaMensal> ReceitasDespesasMensais { get; set; }
        public List<InvestimentoMensal> AcumuloInvestimentoMensal { get; set; }
        public List<LancamentosPorCategoriaDashboard> LancamentosPorCategoriaDeDespesaDashboard { get; set; }
        public RadarFinanceiroDashboard RadarFinanceiro { get; set; }
        public PainelIndicadoresFinanceiros IndicadoresFinanceiros { get; set; }
        public VisaoMensalFinanceira? VisaoMensal { get; set; }

        private void Calcular(List<Lancamento> listaLancamentos)
        {
            Receita = CalcularReceitas(listaLancamentos);
            Despesa = CalcularDespesas(listaLancamentos);
            Investimento = CalcularInvestimentos(listaLancamentos);
            Resultado = CalcularResultados(listaLancamentos);
            ReceitasDespesasMensais = CalcularReceitasDespesasMensais(listaLancamentos);
            ContasApagarDashboard = CalcularContasApagar(listaLancamentos);
            AcumuloInvestimentoMensal = CalcularAcumuloInvestimento(listaLancamentos);
            LancamentosPorCategoriaDeDespesaDashboard = AgruparLancamentosPorCategoriaDespesa(listaLancamentos);
            RadarFinanceiro = CalcularRadarFinanceiro(listaLancamentos);
        }

        private RadarFinanceiroDashboard CalcularRadarFinanceiro(List<Lancamento> listaLancamentos)
        {
            return new RadarFinanceiroDashboard
            {
                ProximosVencimentos = CalcularProximosVencimentos(listaLancamentos),
                ContasAtrasadas = CalcularContasAtrasadas(listaLancamentos),
                AlertasFinanceiros = CalcularAlertasFinanceiros(listaLancamentos),
                FluxoCaixaProximos30Dias = CalcularFluxoCaixaProximos30Dias(listaLancamentos)
            };
        }

        private ReceitaDashBoard CalcularReceitas(List<Lancamento> listaLancamentos)
        {
            var receitaAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var receitaMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var receitaMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            return new ReceitaDashBoard
            {
                ReceitaAnoCorrente = receitaAnoCorrente.ToString("C", new CultureInfo("pt-BR")),
                ReceitaMesCorrente = receitaMesCorrente.ToString("C", new CultureInfo("pt-BR")),
                ReceitaMesPassado = receitaMesAnterior.ToString("C", new CultureInfo("pt-BR"))
            };
        }

        private DespesaDashBoard CalcularDespesas(List<Lancamento> listaLancamentos)
        {
            var despesaAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var despesaMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var despesaMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            return new DespesaDashBoard
            {
                DespesasAnoCorrente = despesaAnoCorrente.ToString("C", new CultureInfo("pt-BR")),
                DespesasMesCorrente = despesaMesCorrente.ToString("C", new CultureInfo("pt-BR")),
                DespesasMesPassado = despesaMesAnterior.ToString("C", new CultureInfo("pt-BR"))
            };
        }

        private InvestimentoDashBoard CalcularInvestimentos(List<Lancamento> listaLancamentos)
        {
            var InvestimentoAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.InvestimentoDeposito && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var InvestimentoMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.InvestimentoDeposito && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var InvestimentoMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.InvestimentoDeposito && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            return new InvestimentoDashBoard
            {
                InvestimentoAnoCorrente = InvestimentoAnoCorrente.ToString("C", new CultureInfo("pt-BR")),
                InvestimentoMesCorrente = InvestimentoMesCorrente.ToString("C", new CultureInfo("pt-BR")),
                InvestimentoMesPassado = InvestimentoMesAnterior.ToString("C", new CultureInfo("pt-BR"))
            };
        }

        private ResultadoDashBoard CalcularResultados(List<Lancamento> listaLancamentos)
        {
            var receitaAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var despesaAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);


            var receitaMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var despesaMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);


            var receitaMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.Receita && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);

            var despesaMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .Sum(x => x.Valor);


            var ano = receitaAnoCorrente == 0 ? 0 : Math.Round((despesaAnoCorrente / receitaAnoCorrente) * 100, 1);
            var mesAtual = receitaMesCorrente == 0 ? 0 : Math.Round((despesaMesCorrente / receitaMesCorrente) * 100, 1);
            var mesPassado = receitaMesAnterior == 0 ? 0 : Math.Round((despesaMesAnterior / receitaMesAnterior) * 100, 1);

            return new ResultadoDashBoard
            {
                ResultadoAnoCorrente = $"{ano}",
                ResultadoMesCorrente = $"{mesAtual}",
                ResultadoMesPassado = $"{mesPassado}"
            };
        }

        private ContasApagarDashboard CalcularContasApagar(List<Lancamento> listaLancamentos)
        {
            var ContasApagarAnoCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento == EnumStatusLancamento.Pendente)
                .Sum(x => x.Valor);

            var ContasApagarMesCorrente = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesCorrente && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento == EnumStatusLancamento.Pendente)
                .Sum(x => x.Valor);

            var ContasApagarMesAnterior = listaLancamentos
                .Where(x => x.DataVencimento.Year == anoCorrente && x.DataVencimento.Month == mesAnterior && x.Tipo == EnumTipoLancamento.Despesa && x.StatusLancamento == EnumStatusLancamento.Pendente)
                .Sum(x => x.Valor);

            return new ContasApagarDashboard
            {
                ContasApagarAnoCorrente = ContasApagarAnoCorrente.ToString("C", new CultureInfo("pt-BR")),
                ContasApagarMesCorrente = ContasApagarMesCorrente.ToString("C", new CultureInfo("pt-BR")),
                ContasApagarMesPassado = ContasApagarMesAnterior.ToString("C", new CultureInfo("pt-BR"))
            };
        }

        private List<ReceitaDespesaMensal> CalcularReceitasDespesasMensais(List<Lancamento> listaLancamentos)
        {
            var receitasDespesasMensais = new Dictionary<string, (decimal Receita, decimal Despesa)>();

            foreach (var lancamento in listaLancamentos)
            {
                if (lancamento.StatusLancamento == EnumStatusLancamento.Cancelado)
                {
                    continue;
                }

                var key = $"{lancamento.DataVencimento.Year}-{lancamento.DataVencimento.Month:00}";

                if (!receitasDespesasMensais.ContainsKey(key))
                {
                    receitasDespesasMensais[key] = (0, 0);
                }

                if (lancamento.Tipo == EnumTipoLancamento.Receita)
                {
                    receitasDespesasMensais[key] = (receitasDespesasMensais[key].Receita + lancamento.Valor, receitasDespesasMensais[key].Despesa);
                }
                else if (lancamento.Tipo == EnumTipoLancamento.Despesa)
                {
                    receitasDespesasMensais[key] = (receitasDespesasMensais[key].Receita, receitasDespesasMensais[key].Despesa + lancamento.Valor);
                }
            }

            return receitasDespesasMensais.Select(kvp => new ReceitaDespesaMensal
            {
                MesAno = kvp.Key,
                Receita = kvp.Value.Receita.ToString("C", new CultureInfo("pt-BR")),
                Despesa = kvp.Value.Despesa.ToString("C", new CultureInfo("pt-BR"))
            }).ToList();
        }

        private List<InvestimentoMensal> CalcularAcumuloInvestimento(List<Lancamento> listaLancamentos)
        {
            var investimentosMensais = new Dictionary<string, decimal>();
            var acumulado = 0m;

            foreach (var lancamento in listaLancamentos
                .Where(x => x.Tipo == EnumTipoLancamento.InvestimentoDeposito)
                .Where(x => x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .OrderBy(x => x.DataVencimento))
            {
                var key = $"{lancamento.DataVencimento.Year}-{lancamento.DataVencimento.Month:00}";

                if (!investimentosMensais.ContainsKey(key))
                {
                    investimentosMensais[key] = 0;
                }

                investimentosMensais[key] += lancamento.Valor;
            }

            var resultado = new List<InvestimentoMensal>();

            foreach (var key in investimentosMensais.Keys.OrderBy(k => k))
            {
                acumulado += investimentosMensais[key];
                resultado.Add(new InvestimentoMensal
                {
                    Chave = key,
                    Valor = acumulado.ToString("C", new CultureInfo("pt-BR")),
                });
            }

            return resultado;
        }

        public List<LancamentosPorCategoriaDashboard> AgruparLancamentosPorCategoriaDespesa(List<Lancamento> lancamentos)
        {
            var lancamentosFiltrados = lancamentos.Where(x=> x.Tipo == EnumTipoLancamento.Despesa).ToList();

            var agrupados = lancamentosFiltrados
                .GroupBy(l => new
                {
                    CategoriaId = l.CategoriaId,
                    NomeCategoria = l.Categoria?.NomeCategoria ?? "Sem categoria",
                    Icone = l.Categoria?.Icone ?? "SemCategoria.png"
                })
                .Select(g => new LancamentosPorCategoriaDashboard
                {
                    Id = g.Key.CategoriaId ?? Guid.Empty,
                    Nome = g.Key.NomeCategoria,
                    Icone = g.Key.Icone,
                    Lancamentos = g.ToList()
                })
                .ToList();

            return agrupados;
        }

        private List<ProximoVencimentoDashboard> CalcularProximosVencimentos(List<Lancamento> listaLancamentos)
        {
            var hoje = DateTime.Today;
            var limite = hoje.AddDays(7);

            return listaLancamentos
                .Where(x =>
                    x.StatusLancamento == EnumStatusLancamento.Pendente &&
                    x.DataVencimento.Date >= hoje &&
                    x.DataVencimento.Date <= limite &&
                    (x.Tipo == EnumTipoLancamento.Despesa || x.Tipo == EnumTipoLancamento.Receita))
                .OrderBy(x => x.DataVencimento)
                .Take(5)
                .Select(x => new ProximoVencimentoDashboard
                {
                    Descricao = x.Descricao,
                    Categoria = x.Categoria?.NomeCategoria ?? "Sem categoria",
                    Valor = x.Valor.ToString("C", new CultureInfo("pt-BR")),
                    DataVencimento = x.DataVencimento,
                    Situacao = ObterSituacaoVencimento(x.DataVencimento.Date, hoje)
                })
                .ToList();
        }

        private List<ContaAtrasadaDashboard> CalcularContasAtrasadas(List<Lancamento> listaLancamentos)
        {
            var hoje = DateTime.Today;

            return listaLancamentos
                .Where(x =>
                    x.StatusLancamento == EnumStatusLancamento.Pendente &&
                    x.DataVencimento.Date < hoje &&
                    x.Tipo == EnumTipoLancamento.Despesa)
                .OrderBy(x => x.DataVencimento)
                .Select(x => new ContaAtrasadaDashboard
                {
                    Descricao = x.Descricao,
                    DiasEmAtraso = (hoje - x.DataVencimento.Date).Days,
                    Valor = x.Valor.ToString("C", new CultureInfo("pt-BR"))
                })
                .ToList();
        }

        private List<AlertaFinanceiroDashboard> CalcularAlertasFinanceiros(List<Lancamento> listaLancamentos)
        {
            var hoje = DateTime.Today;
            var alertas = new List<AlertaFinanceiroDashboard>();

            var contasVencidas = listaLancamentos.Count(x =>
                x.StatusLancamento == EnumStatusLancamento.Pendente &&
                x.DataVencimento.Date < hoje &&
                x.Tipo == EnumTipoLancamento.Despesa);

            if (contasVencidas > 0)
            {
                alertas.Add(new AlertaFinanceiroDashboard
                {
                    Codigo = "CONTAS_VENCIDAS",
                    Titulo = "Existem contas vencidas",
                    Descricao = $"{contasVencidas} conta(s) estao vencidas e ainda nao foram pagas.",
                    Severidade = "alta"
                });
            }

            var faturasProximas = listaLancamentos.Count(x =>
                x.StatusLancamento == EnumStatusLancamento.Pendente &&
                x.CartaoId.HasValue &&
                x.Tipo == EnumTipoLancamento.Despesa &&
                x.DataVencimento.Date >= hoje &&
                x.DataVencimento.Date <= hoje.AddDays(5));

            if (faturasProximas > 0)
            {
                alertas.Add(new AlertaFinanceiroDashboard
                {
                    Codigo = "FATURA_PROXIMA_VENCIMENTO",
                    Titulo = "Existe fatura proxima do vencimento",
                    Descricao = $"{faturasProximas} lancamento(s) em cartao vencem nos proximos 5 dias.",
                    Severidade = "media"
                });
            }

            var semCategoria = listaLancamentos.Count(x => x.CategoriaId == null);

            if (semCategoria > 0)
            {
                alertas.Add(new AlertaFinanceiroDashboard
                {
                    Codigo = "LANCAMENTOS_SEM_CATEGORIA",
                    Titulo = "Existem lancamentos sem categoria",
                    Descricao = $"{semCategoria} lancamento(s) ainda nao possuem categoria definida.",
                    Severidade = "media"
                });
            }

            var futurosInconsistentes = listaLancamentos.Count(x =>
                x.StatusLancamento != EnumStatusLancamento.Pendente &&
                !x.DataEfetivacao.HasValue);

            if (futurosInconsistentes > 0)
            {
                alertas.Add(new AlertaFinanceiroDashboard
                {
                    Codigo = "LANCAMENTOS_FUTUROS_INCONSISTENTES",
                    Titulo = "Existem lancamentos futuros inconsistentes",
                    Descricao = $"{futurosInconsistentes} lancamento(s) possuem status de efetivacao, mas nao informam DataEfetivacao.",
                    Severidade = "baixa"
                });
            }

            return alertas;
        }

        private FluxoCaixaProximos30DiasDashboard CalcularFluxoCaixaProximos30Dias(List<Lancamento> listaLancamentos)
        {
            var hoje = DateTime.Today;
            var limite = hoje.AddDays(30);

            var lancamentosPeriodo = listaLancamentos
                .Where(x =>
                    x.StatusLancamento == EnumStatusLancamento.Pendente &&
                    x.DataVencimento.Date >= hoje &&
                    x.DataVencimento.Date <= limite &&
                    (x.Tipo == EnumTipoLancamento.Receita || x.Tipo == EnumTipoLancamento.Despesa))
                .OrderBy(x => x.DataVencimento)
                .ToList();

            var receitasPrevistas = lancamentosPeriodo
                .Where(x => x.Tipo == EnumTipoLancamento.Receita)
                .Sum(x => x.Valor);

            var despesasPrevistas = lancamentosPeriodo
                .Where(x => x.Tipo == EnumTipoLancamento.Despesa)
                .Sum(x => x.Valor);

            var linhaDoTempo = lancamentosPeriodo
                .GroupBy(x => x.DataVencimento.Date)
                .OrderBy(g => g.Key)
                .Select(g => new FluxoCaixaTimelineItemDashboard
                {
                    Data = g.Key,
                    Receita = g.Where(x => x.Tipo == EnumTipoLancamento.Receita)
                        .Sum(x => x.Valor)
                        .ToString("C", new CultureInfo("pt-BR")),
                    Despesa = g.Where(x => x.Tipo == EnumTipoLancamento.Despesa)
                        .Sum(x => x.Valor)
                        .ToString("C", new CultureInfo("pt-BR")),
                    Saldo = (
                        g.Where(x => x.Tipo == EnumTipoLancamento.Receita).Sum(x => x.Valor) -
                        g.Where(x => x.Tipo == EnumTipoLancamento.Despesa).Sum(x => x.Valor))
                        .ToString("C", new CultureInfo("pt-BR"))
                })
                .ToList();

            return new FluxoCaixaProximos30DiasDashboard
            {
                ReceitasPrevistas = receitasPrevistas.ToString("C", new CultureInfo("pt-BR")),
                DespesasPrevistas = despesasPrevistas.ToString("C", new CultureInfo("pt-BR")),
                SaldoPrevisto = (receitasPrevistas - despesasPrevistas).ToString("C", new CultureInfo("pt-BR")),
                LinhaDoTempo = linhaDoTempo
            };
        }

        private static string ObterSituacaoVencimento(DateTime dataVencimento, DateTime hoje)
        {
            if (dataVencimento == hoje)
            {
                return "Vence hoje";
            }

            var dias = (dataVencimento - hoje).Days;
            return $"Vence em {dias} dia(s)";
        }

    }

}
