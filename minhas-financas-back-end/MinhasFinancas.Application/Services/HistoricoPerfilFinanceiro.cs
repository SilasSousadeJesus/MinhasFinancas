using MinhasFinancas.Application.DTOs.PerfilFinanceiro;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using static MinhasFinancas.Domain.Services.AnaliseFinanceira.ConstrutorLeituraSaudeFinanceira;

namespace MinhasFinancas.Application.Services
{
    /// <summary>Descreve cada versão do perfil pelo que mudou em relação à anterior.</summary>
    internal static class HistoricoPerfilFinanceiro
    {
        /// <param name="versoes">Da mais recente para a mais antiga.</param>
        public static List<MudancaPerfilFinanceiroDTO> Descrever(IReadOnlyList<ConfiguracaoPerfilFinanceiro> versoes)
        {
            return versoes
                .Select((versao, i) => new MudancaPerfilFinanceiroDTO(
                    versao.Id,
                    DateTime.SpecifyKind(versao.DataInicioVigencia, DateTimeKind.Utc),
                    i + 1 < versoes.Count ? Comparar(versoes[i + 1], versao) : [DescreverCriacao(versao)]))
                .Where(x => x.Textos.Count > 0)
                .ToList();
        }

        /// <summary>O texto gravado pelo sistema no perfil inicial não é uma anotação da pessoa.</summary>
        public static string? Anotacao(ConfiguracaoPerfilFinanceiro versao)
        {
            var texto = versao.Observacao?.Trim();
            return string.IsNullOrEmpty(texto) || texto == PerfilFinanceiroInicialService.ObservacaoPadrao ? null : texto;
        }

        private static string DescreverCriacao(ConfiguracaoPerfilFinanceiro versao)
            => versao.OrigemPerfilFinanceiro == EnumOrigemPerfilFinanceiro.PerfilInicialSistema
                ? "Perfil criado com os valores sugeridos"
                : "Perfil criado";

        private static List<string> Comparar(ConfiguracaoPerfilFinanceiro antes, ConfiguracaoPerfilFinanceiro depois)
        {
            var textos = new List<string>();

            void Mudou(string nome, decimal anterior, decimal novo, Func<decimal, string> formatar)
            {
                if (anterior == novo) return;
                var genero = nome.StartsWith("Meta") ? "a" : "o";
                textos.Add(anterior <= 0m ? $"{nome} definid{genero} em {formatar(novo)}"
                    : novo <= 0m ? $"{nome} removid{genero}, antes em {formatar(anterior)}"
                    : $"{nome} de {formatar(anterior)} para {formatar(novo)}");
            }

            Mudou("Meta de guardar", antes.PercentualEconomiaMensalDesejado, depois.PercentualEconomiaMensalDesejado, Percentual);
            Mudou("Meta de reserva", MesesDeReserva(antes), MesesDeReserva(depois), Meses);
            Mudou("Meta de patrimônio", antes.PatrimonioLiquidoAlvo ?? 0m, depois.PatrimonioLiquidoAlvo ?? 0m, Reais);
            Mudou("Limite de gastos", antes.PercentualMaximoComprometimentoRenda, depois.PercentualMaximoComprometimentoRenda, Percentual);
            Mudou("Limite de dívidas", antes.PercentualMaximoEndividamento, depois.PercentualMaximoEndividamento, Percentual);
            Mudou("Investimento mínimo", antes.PercentualMinimoInvestimento, depois.PercentualMinimoInvestimento, Percentual);

            if (Anotacao(antes) != Anotacao(depois))
            {
                textos.Add(Anotacao(depois) is null ? "Anotação removida" : Anotacao(antes) is null ? "Anotação criada" : "Anotação alterada");
            }

            if (textos.Count == 0 && antes.OrigemPerfilFinanceiro != depois.OrigemPerfilFinanceiro)
            {
                textos.Add("Valores sugeridos confirmados");
            }

            return textos;
        }

        private static decimal MesesDeReserva(ConfiguracaoPerfilFinanceiro versao)
            => versao.MesesReservaEmergenciaDesejados * versao.PercentualReservaEmergenciaDesejado / 100m;
    }
}
