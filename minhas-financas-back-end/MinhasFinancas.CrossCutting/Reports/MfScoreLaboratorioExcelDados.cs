namespace MinhasFinancas.CrossCutting.Reports
{
    public record MfScoreLaboratorioExcelDados(IReadOnlyList<AbaMfScoreLaboratorioExcel> Abas);

    public record AbaMfScoreLaboratorioExcel(
        string Nome, string[] Cabecalhos, IEnumerable<object?[]> Linhas);
}
