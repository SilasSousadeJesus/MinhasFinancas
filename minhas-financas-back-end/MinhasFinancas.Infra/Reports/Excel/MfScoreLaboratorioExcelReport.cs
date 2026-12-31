using ClosedXML.Excel;
using MinhasFinancas.CrossCutting.Reports;

namespace MinhasFinancas.Infra.Reports.Excel
{
    public class MfScoreLaboratorioExcelReport(ExcelWorkbookFactory factory, ExcelStyleHelper style)
        : ExcelReportBase(factory, style), IExcelReport<MfScoreLaboratorioExcelDados>
    {
        public ArquivoRelatorioDTO Gerar(MfScoreLaboratorioExcelDados dados)
        {
            using var workbook = WorkbookFactory.Criar();

            foreach (var aba in dados.Abas)
            {
                var planilha = workbook.Worksheets.Add(aba.Nome);
                planilha.Cell(1, 1).InsertData(new[] { aba.Cabecalhos });
                planilha.Cell(2, 1).InsertData(aba.Linhas);
                StyleHelper.AplicarCabecalho(planilha.Range(1, 1, 1, aba.Cabecalhos.Length));
                var ultimaLinha = planilha.LastRowUsed()!.RowNumber();
                planilha.Range(1, 1, ultimaLinha, aba.Cabecalhos.Length).SetAutoFilter();
                planilha.SheetView.FreezeRows(1);
                for (var coluna = 1; coluna <= aba.Cabecalhos.Length; coluna++)
                {
                    planilha.Column(coluna).AdjustToContents(1, Math.Min(ultimaLinha, 100));
                    if (planilha.Column(coluna).Width > 55)
                    {
                        planilha.Column(coluna).Width = 55;
                        planilha.Column(coluna).Style.Alignment.WrapText = true;
                    }
                }
            }

            return CriarArquivo(workbook, "mf-score-laboratorio.xlsx");
        }
    }
}
