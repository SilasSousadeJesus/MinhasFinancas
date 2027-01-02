using MinhasFinancas.Application.DTOs.PlanoEstrategicoFinanceiro;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraPlanoEstrategico;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraSaudeFinanceira;

namespace MinhasFinancas.Application.Services
{
    /// <summary>Descreve o que mudou no plano em cada dia. Cada gravação cria uma versão, então o dia junta idas e voltas.</summary>
    internal static class HistoricoPlanoEstrategico
    {
        /// <param name="versoes">Versões do mesmo plano, da mais recente para a mais antiga.</param>
        public static List<MudancaPlanoEstrategicoDTO> Descrever(IEnumerable<PlanoEstrategicoFinanceiro> versoes, TimeZoneInfo fuso)
        {
            var dias = versoes
                .GroupBy(x => TimeZoneInfo.ConvertTimeFromUtc(EmUtc(x.DataCadastro), fuso).Date)
                .Select(x => x.First())
                .ToList();

            return dias
                .Select((versao, i) => new MudancaPlanoEstrategicoDTO(
                    versao.Id,
                    EmUtc(versao.DataCadastro),
                    i + 1 < dias.Count ? Comparar(dias[i + 1], versao) : [DescreverCriacao(versao)]))
                .Where(x => x.Textos.Count > 0)
                .ToList();
        }

        public static List<string> Comparar(PlanoEstrategicoFinanceiro antes, PlanoEstrategicoFinanceiro depois)
        {
            var textos = new List<string>();
            var anteriores = antes.Objetivos.ToList();
            var pares = new Dictionary<ObjetivoPlanoEstrategico, ObjetivoPlanoEstrategico>();

            // Os identificadores mudam a cada versão. O título liga os objetivos e, se ele mudou, a data de criação.
            Ligar((a, b) => string.Equals(a.Titulo, b.Titulo, StringComparison.OrdinalIgnoreCase));
            Ligar((a, b) => a.DataCriacao == b.DataCriacao);

            foreach (var objetivo in Ordenar(depois.Objetivos))
            {
                if (pares.TryGetValue(objetivo, out var anterior))
                {
                    CompararObjetivo(anterior, objetivo, textos);
                }
                else
                {
                    textos.Add($"Novo objetivo: {objetivo.Titulo}");
                }
            }

            textos.AddRange(anteriores.Select(x => $"{x.Titulo}: objetivo excluído"));

            if (antes.Nome != depois.Nome)
            {
                textos.Add($"O plano agora se chama {depois.Nome}");
            }

            if (antes.Descricao != depois.Descricao || antes.Observacao != depois.Observacao)
            {
                textos.Add("O que orienta o plano foi alterado");
            }

            return textos;

            void Ligar(Func<ObjetivoPlanoEstrategico, ObjetivoPlanoEstrategico, bool> iguais)
            {
                foreach (var objetivo in depois.Objetivos.Where(x => !pares.ContainsKey(x)))
                {
                    if (anteriores.Find(x => iguais(x, objetivo)) is { } anterior)
                    {
                        pares[objetivo] = anterior;
                        anteriores.Remove(anterior);
                    }
                }
            }
        }

        private static void CompararObjetivo(ObjetivoPlanoEstrategico antes, ObjetivoPlanoEstrategico depois, List<string> textos)
        {
            var nome = depois.Titulo;
            if (antes.Titulo != nome)
            {
                textos.Add($"{antes.Titulo} agora se chama {nome}");
            }

            if (antes.Status != depois.Status)
            {
                var situacao = depois.Status switch
                {
                    EnumStatusObjetivoPlanoEstrategico.Concluido => "objetivo concluído",
                    EnumStatusObjetivoPlanoEstrategico.Cancelado => "objetivo cancelado",
                    _ when antes.Status is EnumStatusObjetivoPlanoEstrategico.Concluido or EnumStatusObjetivoPlanoEstrategico.Cancelado => "objetivo reaberto",
                    _ => null
                };
                if (situacao != null) textos.Add($"{nome}: {situacao}");
            }

            Mudou("valor até agora", antes.ValorAtual ?? 0m, depois.ValorAtual ?? 0m, x => x == 0m ? null : Reais(x));
            Mudou("valor total", antes.ValorAlvo ?? 0m, depois.ValorAlvo ?? 0m, x => x == 0m ? null : Reais(x));
            Mudou("prazo", antes.DataAlvo?.Date, depois.DataAlvo?.Date, x => x is { } data ? MesPorExtenso(data) : null);
            Mudou("prioridade", antes.Prioridade, depois.Prioridade, Prioridade);

            if (antes.Descricao != depois.Descricao || antes.Observacao != depois.Observacao)
            {
                textos.Add($"{nome}: anotação alterada");
            }

            void Mudou<T>(string campo, T anterior, T novo, Func<T, string?> formatar)
            {
                if (EqualityComparer<T>.Default.Equals(anterior, novo)) return;
                var (de, para) = (formatar(anterior), formatar(novo));
                if (de == para)
                {
                    textos.Add($"{nome}: {campo} ajustado");
                    return;
                }

                textos.Add(de is null ? $"{nome}: {campo} definido em {para}"
                    : para is null ? $"{nome}: {campo} removido, antes em {de}"
                    : $"{nome}: {campo} de {de} para {para}");
            }
        }

        private static string DescreverCriacao(PlanoEstrategicoFinanceiro versao) => versao.Objetivos.Count switch
        {
            0 => "Plano criado",
            1 => "Plano criado com 1 objetivo",
            var quantidade => $"Plano criado com {quantidade} objetivos"
        };

        private static string Prioridade(EnumPrioridadeObjetivoPlanoEstrategico prioridade) => prioridade switch
        {
            EnumPrioridadeObjetivoPlanoEstrategico.Critica => "máxima",
            EnumPrioridadeObjetivoPlanoEstrategico.Alta => "alta",
            EnumPrioridadeObjetivoPlanoEstrategico.Media => "média",
            _ => "baixa"
        };

        private static DateTime EmUtc(DateTime data) => DateTime.SpecifyKind(data, DateTimeKind.Utc);
    }
}
