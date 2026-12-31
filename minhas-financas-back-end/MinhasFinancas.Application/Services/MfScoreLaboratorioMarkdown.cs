using System.Globalization;
using System.Text;
using MinhasFinancas.Application.DTOs.MfScoreLaboratorio;
using MinhasFinancas.CrossCutting.Reports;

namespace MinhasFinancas.Application.Services
{
    internal static class MfScoreLaboratorioMarkdown
    {
        public static ArquivoRelatorioDTO Gerar(IReadOnlyList<LinhaConsolidadoMfScoreLaboratorioDTO> linhas)
        {
            var texto = new StringBuilder();
            texto.AppendLine("# Auditoria do Laboratório do MF Score").AppendLine();
            texto.AppendLine($"Gerado em {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC · {linhas.Count} usuário(s).").AppendLine();
            texto.AppendLine("Compare os cenários com a referência humana e cite os dados, pilares e penalizações que sustentam cada achado. Registre evidência insuficiente quando a causa não puder ser confirmada. Campos vazios são informações ausentes ou não aplicáveis.").AppendLine();

            var numeroUsuarioReal = 0;
            foreach (var linha in linhas)
            {
                var titulo = linha.Usuario.EhUsuarioSintetico
                    ? linha.Usuario.CodigoCenario
                    : $"Usuário real {++numeroUsuarioReal:D2}";
                if (string.IsNullOrWhiteSpace(titulo)) titulo = "Usuário sintético";
                texto.AppendLine($"## {Formatar(titulo)}").AppendLine();

                foreach (var aba in MfScoreLaboratorioExcelMapeador.Mapear([linha], titulo).Abas)
                {
                    var registros = aba.Linhas.ToArray();
                    if (registros.Length == 0) continue;
                    texto.AppendLine($"### {aba.Nome}").AppendLine();
                    if (aba.Nome is "Resumo" or "Calibração")
                    {
                        foreach (var (cabecalho, valor) in aba.Cabecalhos.Zip(registros[0]))
                        {
                            if (valor is not null && valor is not "")
                                texto.AppendLine($"- **{cabecalho}** — {Formatar(valor)}");
                        }
                    }
                    else
                    {
                        // A seção já identifica o usuário e o cenário.
                        EscreverLinha(texto, aba.Cabecalhos.Skip(2).Select(Formatar));
                        EscreverLinha(texto, Enumerable.Repeat("---", aba.Cabecalhos.Length - 2));
                        foreach (var registro in registros)
                            EscreverLinha(texto, registro.Skip(2).Select(Formatar));
                    }
                    texto.AppendLine();
                }
            }

            return new ArquivoRelatorioDTO
            {
                NomeArquivo = "mf-score-laboratorio.md",
                ContentType = "text/markdown; charset=utf-8",
                Conteudo = Encoding.UTF8.GetBytes(texto.ToString())
            };
        }

        private static void EscreverLinha(StringBuilder texto, IEnumerable<string> valores)
            => texto.AppendLine($"| {string.Join(" | ", valores)} |");

        private static string Formatar(object? valor)
        {
            var texto = valor switch
            {
                null => "",
                bool booleano => booleano ? "Sim" : "Não",
                DateTime data => data.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture),
                IFormattable numero => numero.ToString(null, CultureInfo.InvariantCulture),
                _ => valor.ToString() ?? ""
            };
            return texto.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;")
                .Replace("\\", "\\\\").Replace("|", "\\|").Replace("\r", " ").Replace("\n", " ");
        }
    }
}
