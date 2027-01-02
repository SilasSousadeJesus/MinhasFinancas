using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Domain.Services.AnaliseFinanceira.Modelos;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraSaudeFinanceira;

namespace MinhasFinancas.Domain.Services.AnaliseFinanceira
{
    /// <summary>Calcula quanto cada objetivo do plano pede por mês e compara com a sobra usada pelos indicadores.</summary>
    public static class ConstrutorLeituraPlanoEstrategico
    {
        public static LeituraPlanoEstrategico Construir(PlanoEstrategicoFinanceiro plano, ContextoAnaliseFinanceira contexto)
        {
            var hoje = contexto.DataReferencia.Date;
            var dados = IndicadoresFinanceirosService.ConstruirDadosReferencia(contexto);
            decimal? sobra = dados.ReceitaMensalAtual > 0m ? dados.EconomiaMensalAtual : null;
            var mes = hoje.ToString("MMMM", PtBr);
            var objetivos = Ordenar(plano.Objetivos).Select(x => Ler(x, hoje)).ToList();
            var pede = objetivos.Sum(x => x.ValorPorMes ?? 0m);
            var (frase, apoio) = Resumir(objetivos, pede, sobra, mes);

            return new(frase, apoio, mes, pede, sobra, objetivos);
        }

        /// <summary>Abertos primeiro, do mais importante para o menos importante e do prazo mais próximo para o mais distante.</summary>
        public static IEnumerable<ObjetivoPlanoEstrategico> Ordenar(IEnumerable<ObjetivoPlanoEstrategico> objetivos)
            => objetivos
                .OrderBy(x => EstaAberto(x) ? 0 : 1)
                .ThenByDescending(x => x.Prioridade)
                .ThenBy(x => x.DataAlvo ?? DateTime.MaxValue)
                .ThenBy(x => x.Ordem);

        public static PreviaObjetivoPlano Simular(decimal? valorAlvo, decimal? valorAtual, DateTime? dataAlvo, DateTime hoje)
        {
            if (Atingiu(valorAlvo, valorAtual))
            {
                return new(null, "Você chegou ao valor deste objetivo.");
            }

            if (dataAlvo?.Date < hoje.Date)
            {
                return new(null, "Esse prazo já passou. Escolha uma data futura.");
            }

            var porMes = CalcularPorMes(valorAlvo, valorAtual, dataAlvo, hoje);
            return new(porMes, porMes is { } valor ? $"Para chegar no prazo, guarde {Reais(valor)} por mês." : null);
        }

        /// <summary>O mês atual só conta quando o prazo termina nele. O valor arredonda para cima, para não faltar no fim.</summary>
        public static decimal? CalcularPorMes(decimal? valorAlvo, decimal? valorAtual, DateTime? dataAlvo, DateTime hoje)
        {
            if (valorAlvo is not > 0m || Atingiu(valorAlvo, valorAtual) || dataAlvo is not { } prazo || prazo.Date < hoje.Date)
            {
                return null;
            }

            var meses = Math.Max(1, (prazo.Year - hoje.Year) * 12 + prazo.Month - hoje.Month);
            return Math.Ceiling((valorAlvo.Value - (valorAtual ?? 0m)) / meses * 100m) / 100m;
        }

        public static string MesPorExtenso(DateTime data) => data.ToString("MMMM 'de' yyyy", PtBr);

        private static bool EstaAberto(ObjetivoPlanoEstrategico objetivo)
            => objetivo.Status is not (EnumStatusObjetivoPlanoEstrategico.Concluido or EnumStatusObjetivoPlanoEstrategico.Cancelado);

        private static bool Atingiu(decimal? valorAlvo, decimal? valorAtual) => valorAlvo > 0m && (valorAtual ?? 0m) >= valorAlvo;

        private static LeituraObjetivoPlano Ler(ObjetivoPlanoEstrategico objetivo, DateTime hoje)
        {
            var aberto = EstaAberto(objetivo);
            var situacao = objetivo.Status switch
            {
                EnumStatusObjetivoPlanoEstrategico.Concluido => SituacaoObjetivoPlano.Concluido,
                EnumStatusObjetivoPlanoEstrategico.Cancelado => SituacaoObjetivoPlano.Cancelado,
                _ when Atingiu(objetivo.ValorAlvo, objetivo.ValorAtual) => SituacaoObjetivoPlano.ValorAtingido,
                _ when objetivo.DataAlvo?.Date < hoje => SituacaoObjetivoPlano.PrazoVencido,
                _ => SituacaoObjetivoPlano.Aberto
            };
            var prazo = objetivo.DataAlvo is { } data ? MesPorExtenso(data) : null;

            return new(
                objetivo.Id,
                situacao,
                objetivo.ValorAlvo > 0m ? Math.Clamp(Math.Floor((objetivo.ValorAtual ?? 0m) / objetivo.ValorAlvo.Value * 100m), 0m, 100m) : null,
                aberto ? CalcularPorMes(objetivo.ValorAlvo, objetivo.ValorAtual, objetivo.DataAlvo, hoje) : null,
                prazo,
                situacao switch
                {
                    SituacaoObjetivoPlano.ValorAtingido => "Você chegou ao valor. Já pode concluir este objetivo.",
                    SituacaoObjetivoPlano.PrazoVencido => $"O prazo terminou em {prazo}. Escolha uma nova data ou conclua o objetivo.",
                    _ => null
                });
        }

        private static (string Frase, string Apoio) Resumir(IReadOnlyList<LeituraObjetivoPlano> objetivos, decimal pede, decimal? sobra, string mes)
        {
            var abertos = objetivos
                .Where(x => x.Situacao is not (SituacaoObjetivoPlano.Concluido or SituacaoObjetivoPlano.Cancelado))
                .ToList();
            if (abertos.Count == 0)
            {
                return objetivos.Any(x => x.Situacao == SituacaoObjetivoPlano.Concluido)
                    ? ("Você concluiu todos os objetivos", "Que tal escolher o próximo?")
                    : ("Nenhum objetivo em aberto", "Crie um objetivo para dar direção ao seu dinheiro.");
            }

            var vencidos = abertos.Count(x => x.Situacao == SituacaoObjetivoPlano.PrazoVencido);
            if (vencidos > 0)
            {
                return vencidos == 1
                    ? ("Um objetivo passou do prazo", "Escolha uma nova data para o cálculo por mês voltar a considerar esse objetivo.")
                    : ($"{vencidos} objetivos passaram do prazo", "Escolha novas datas para o cálculo por mês voltar a considerar esses objetivos.");
            }

            if (pede == 0m)
            {
                return abertos.Any(x => x.Situacao == SituacaoObjetivoPlano.ValorAtingido)
                    ? ("Há objetivo pronto para concluir", "Você já chegou ao valor. Conclua o objetivo ou defina um valor maior.")
                    : ("Defina valor e prazo para saber quanto guardar", "Com essas informações, a tela compara o plano com o que sobra no mês.");
            }

            if (sobra is not { } disponivel)
            {
                return ($"O plano pede {Reais(pede)} por mês", $"Registre a renda de {mes} para comparar com o que sobra.");
            }

            var falta = pede - disponivel;
            if (falta > 0m)
            {
                return ($"Faltam {Reais(falta)} por mês para cumprir os prazos", disponivel < 0m
                    ? $"Em {mes}, as despesas passam da renda. Reduza as despesas ou adie os prazos."
                    : "Você pode adiar um prazo, reduzir um valor ou aumentar o que sobra no mês.");
            }

            return ("O plano cabe no que sobra por mês", falta == 0m
                ? $"Ele usa tudo o que sobra em {mes}."
                : $"Ainda ficam {Reais(-falta)} livres por mês, depois de guardar para os objetivos com valor e prazo.");
        }
    }
}
