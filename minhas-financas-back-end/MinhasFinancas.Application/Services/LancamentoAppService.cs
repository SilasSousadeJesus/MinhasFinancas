using AutoMapper;
using MinhasFinancas.Application.DTOs.Banco;
using MinhasFinancas.Application.DTOs.Lancamento;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.CrossCutting.Reports;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;
using Microsoft.EntityFrameworkCore;
using System.Globalization;
using System.Text;
using ClosedXML.Excel;

namespace MinhasFinancas.Application.Services
{
    public class LancamentoAppService : ILancamentoAppService
    {

        private readonly IMapper _mapper;
        private readonly ILancamentoRepository _lancamentoRepository;
        private readonly IContaAppService _contaAppService;
        private readonly IUsuarioAppService _usuarioAppService;
        private readonly IBemPatrimonialAppService  _bemPatrimonialAppService;
        private readonly ICategoriaAppService _categoriaAppService;
        private readonly ICartaoAppService _cartaoAppService;
        private readonly IExcelReport<LancamentosExcelReportData> _lancamentosExcelReport;
        private readonly IExcelReport<ModeloImportacaoLancamentosExcelReportData> _modeloImportacaoLancamentosExcelReport;
        private readonly IExcelReport<FluxoCaixaSimplesExcelReportData> _fluxoCaixaSimplesExcelReport;
        public LancamentoAppService(IMapper mapper, ILancamentoRepository lancamentoRepository, IUsuarioAppService usuarioAppService, IContaAppService contaAppService, IBemPatrimonialAppService bemPatrimonialAppService, ICategoriaAppService categoriaAppService, ICartaoAppService cartaoAppService, IExcelReport<LancamentosExcelReportData> lancamentosExcelReport, IExcelReport<ModeloImportacaoLancamentosExcelReportData> modeloImportacaoLancamentosExcelReport, IExcelReport<FluxoCaixaSimplesExcelReportData> fluxoCaixaSimplesExcelReport)
        {
            _mapper = mapper;
            _lancamentoRepository = lancamentoRepository;
            _usuarioAppService = usuarioAppService;
            _contaAppService = contaAppService;
            _bemPatrimonialAppService = bemPatrimonialAppService;
            _categoriaAppService = categoriaAppService;
            _cartaoAppService = cartaoAppService;
            _lancamentosExcelReport = lancamentosExcelReport;
            _modeloImportacaoLancamentosExcelReport = modeloImportacaoLancamentosExcelReport;
            _fluxoCaixaSimplesExcelReport = fluxoCaixaSimplesExcelReport;
        }

        public async Task<RetornoGenerico> BuscarTodosOsElementosAsync(string id)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorusuario = await _usuarioAppService.BuscarUmUsuario(id);

                if (!buscaPorusuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorusuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorusuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorusuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var lista = await _lancamentoRepository.BuscarTodosOsElementosAsync(id);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = $"{lista.Count} elemento(s) encontrado(s)";
                retorno.MensagemUsuario = $"{lista.Count} elemento(s)  encontrado(s)";
                retorno.Dados = lista;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel buscar a lista de lançamentos";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BuscarTodosOsElementosAsync(string id, FiltroListagemLancamentoDTO filtro)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorusuario = await _usuarioAppService.BuscarUmUsuario(id);

                if (!buscaPorusuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorusuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorusuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorusuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var query = (await CriarQueryFiltradaLancamentosAsync(id, filtro)).AsQueryable();
                query = AplicarOrdenacao(query, filtro);

                var pagina = filtro.Pagina < 1 ? 1 : filtro.Pagina;
                var tamanhoPagina = filtro.TamanhoPagina < 1 ? 10 : filtro.TamanhoPagina;
                var totalItens = query.Count();
                var totalPaginas = totalItens == 0 ? 1 : (int)Math.Ceiling(totalItens / (double)tamanhoPagina);
                var itens = query.Skip((pagina - 1) * tamanhoPagina).Take(tamanhoPagina).ToList();

                var resultado = new ResultadoLancamentosDTO
                {
                    Itens = itens,
                    PaginaAtual = pagina,
                    TamanhoPagina = tamanhoPagina,
                    TotalItens = totalItens,
                    TotalPaginas = totalPaginas,
                    Totais = SomarTotais(query),
                };

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = $"{totalItens} elemento(s) encontrado(s)";
                retorno.MensagemUsuario = $"{totalItens} elemento(s) encontrado(s)";
                retorno.Dados = resultado;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel buscar a lista de lançamentos";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BuscarFluxoCaixaSimplesAsync(string usuarioId, int ano, int mes)
        {
            var retorno = new RetornoGenerico();

            try
            {
                if (mes < 1 || mes > 12)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.BadRequest;
                    retorno.MensagemSistema = "Mês informado fora do intervalo permitido.";
                    retorno.MensagemUsuario = "Informe um mes valido.";
                    retorno.Dados = null;
                    return retorno;
                }

                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var dataInicial = new DateTime(ano, mes, 1);
                var resultado = await MontarFluxoCaixaSimplesAsync(usuarioId, ano, mes);

                var referencia = dataInicial.ToString("MMMM yyyy", new CultureInfo("pt-BR"));

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = $"Fluxo de caixa simples carregado para {referencia}.";
                retorno.MensagemUsuario = $"Fluxo de caixa simples carregado para {referencia}.";
                retorno.Dados = resultado;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível carregar o fluxo de caixa simples.";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> ExportarLancamentosExcelAsync(string usuarioId, FiltroListagemLancamentoDTO filtro)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var itens = (await CriarQueryFiltradaLancamentosAsync(usuarioId, filtro))
                    .OrderBy(x => x.DataVencimento)
                    .ThenBy(x => x.Tipo)
                    .ThenBy(x => x.Descricao)
                    .ToList();

                var mesReferencia = filtro.DataInicialVencimento?.ToString("yyyy-MM")
                    ?? filtro.DataInicialLancamento?.ToString("yyyy-MM")
                    ?? DateTime.Now.ToString("yyyy-MM");

                var arquivo = _lancamentosExcelReport.Gerar(new LancamentosExcelReportData
                {
                    NomeArquivo = $"Lancamentos_{mesReferencia}.xlsx",
                    Subtitulo = $"Gerado em {DateTime.Now:dd/MM/yyyy HH:mm} • {itens.Count} lançamento(s)",
                    Itens = itens.Select(x => new LancamentoExcelReportRow
                    {
                        Descricao = x.Descricao,
                        Tipo = ObterDescricaoTipoLancamento(x.Tipo),
                        Valor = x.Valor,
                        DataVencimento = x.DataVencimento,
                        DataEfetivacao = x.DataEfetivacao,
                        Status = ObterDescricaoStatusLancamento(x.StatusLancamento),
                        DataLancamento = x.DataLancamento,
                    }).ToList(),
                });

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Relatório de lançamentos gerado com sucesso.";
                retorno.MensagemUsuario = "Relatório de lançamentos gerado com sucesso.";
                retorno.Dados = arquivo;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível exportar os lançamentos.";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BaixarModeloImportacaoLancamentosExcelAsync(string usuarioId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);
                if (!buscaPorUsuario.Sucesso)
                {
                    return new RetornoGenerico(false, buscaPorUsuario.MensagemSistema, buscaPorUsuario.MensagemUsuario, HttpStatusCode.NotFound);
                }

                var categoriasResponse = await _categoriaAppService.BuscarTodosOsElementosAsync(usuarioId);
                var contasResponse = await _contaAppService.BuscarTodosOsElementosAsync(usuarioId);
                var cartoesResponse = await _cartaoAppService.BuscarTodosOsElementosAsync(usuarioId);
                var categorias = categoriasResponse.Dados as List<Categoria> ?? [];
                var contas = contasResponse.Dados as List<Conta> ?? [];
                var cartoes = cartoesResponse.Dados as List<Cartao> ?? [];

                var arquivo = _modeloImportacaoLancamentosExcelReport.Gerar(new ModeloImportacaoLancamentosExcelReportData
                {
                    Categorias = categorias.Select(x => x.NomeCategoria).ToList(),
                    Subcategorias = categorias.SelectMany(x => x.SubCategorias ?? []).Select(x => x.NomeSubCategoria).ToList(),
                    Contas = contas.Select(x => x.NomeConta).ToList(),
                    Cartoes = cartoes.Select(x => x.NomeCartao).ToList(),
                });

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Modelo de importação gerado com sucesso.";
                retorno.MensagemUsuario = "Modelo de importação gerado com sucesso.";
                retorno.Dados = arquivo;
                return retorno;
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(false, FalhaInterna.Registrar(ex), "Não foi possível gerar o modelo de importação.", HttpStatusCode.InternalServerError);
            }
        }

        public async Task<RetornoGenerico> ImportarLancamentosExcelAsync(string usuarioId, Stream arquivo)
        {
            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);
                if (!buscaPorUsuario.Sucesso)
                {
                    return new RetornoGenerico(false, buscaPorUsuario.MensagemSistema, buscaPorUsuario.MensagemUsuario, HttpStatusCode.NotFound);
                }

                var categoriasResponse = await _categoriaAppService.BuscarTodosOsElementosAsync(usuarioId);
                var contasResponse = await _contaAppService.BuscarTodosOsElementosAsync(usuarioId);
                var cartoesResponse = await _cartaoAppService.BuscarTodosOsElementosAsync(usuarioId);
                var categorias = categoriasResponse.Dados as List<Categoria> ?? [];
                var contas = contasResponse.Dados as List<Conta> ?? [];
                var cartoes = cartoesResponse.Dados as List<Cartao> ?? [];

                using var workbook = new XLWorkbook(arquivo);
                var planilha = workbook.Worksheets.FirstOrDefault(x => string.Equals(x.Name, "Lancamentos", StringComparison.OrdinalIgnoreCase));
                if (planilha == null)
                {
                    return new RetornoGenerico(false, "A aba Lancamentos não foi encontrada.", "Use o modelo de importação disponibilizado pelo sistema.", HttpStatusCode.BadRequest);
                }

                var linhaCabecalhos = EncontrarLinhaCabecalhos(planilha);
                if (!linhaCabecalhos.HasValue)
                {
                    return new RetornoGenerico(false, "Cabeçalho não encontrado.", "Use o modelo de importação disponibilizado pelo sistema.", HttpStatusCode.BadRequest);
                }

                var cabecalhos = CriarMapaCabecalhos(planilha, linhaCabecalhos.Value);
                var obrigatorios = new[] { "Descricao", "Valor", "Tipo", "DataVencimento", "DataLancamento", "FrequenciaLancamento" };
                var ausentes = obrigatorios.Where(x => !cabecalhos.ContainsKey(x)).ToList();
                if (ausentes.Count > 0)
                {
                    return new RetornoGenerico(false, "Cabeçalhos obrigatórios ausentes.", $"A planilha não contém as colunas obrigatórias: {string.Join(", ", ausentes)}.", HttpStatusCode.BadRequest);
                }

                var resultado = new ResultadoImportacaoLancamentosDTO();
                var lancamentosValidos = new List<(int Linha, CadastrarLancamentoDTO Lancamento)>();
                var ultimaLinha = planilha.LastRowUsed()?.RowNumber() ?? 1;

                for (var linha = linhaCabecalhos.Value + 1; linha <= ultimaLinha; linha++)
                {
                    if (LinhaEstaVazia(planilha, linha, cabecalhos.Values))
                    {
                        continue;
                    }

                    resultado.TotalLinhas++;
                    var erros = new List<string>();
                    var dto = CriarLancamentoDaLinha(planilha, linha, cabecalhos, usuarioId, categorias, contas, cartoes, erros);
                    if (erros.Count > 0)
                    {
                        resultado.Erros.Add(new ErroImportacaoLancamentoDTO
                        {
                            Linha = linha,
                            Mensagem = string.Join(" ", erros),
                        });
                        continue;
                    }

                    lancamentosValidos.Add((linha, dto!));
                }

                if (resultado.TotalLinhas == 0)
                {
                    return new RetornoGenerico(false, "A planilha não possui lançamentos.", "Preencha ao menos uma linha antes de importar.", HttpStatusCode.BadRequest);
                }

                foreach (var item in lancamentosValidos)
                {
                    var cadastro = await CadastrarElementoAsync(item.Lancamento);
                    if (cadastro.Sucesso)
                    {
                        resultado.TotalImportados++;
                    }
                    else
                    {
                        resultado.Erros.Add(new ErroImportacaoLancamentoDTO
                        {
                            Linha = item.Linha,
                            Mensagem = cadastro.MensagemUsuario,
                        });
                    }
                }

                var mensagem = resultado.Erros.Count == 0
                    ? $"{resultado.TotalImportados} lançamento(s) importado(s) com sucesso."
                    : $"{resultado.TotalImportados} lançamento(s) importado(s). {resultado.Erros.Count} linha(s) apresentaram erro.";

                return new RetornoGenerico(true, mensagem, mensagem, HttpStatusCode.OK, resultado);
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(false, FalhaInterna.Registrar(ex), "Não foi possível ler a planilha. Baixe um novo modelo e tente novamente.", HttpStatusCode.BadRequest);
            }
        }

        private static int? EncontrarLinhaCabecalhos(IXLWorksheet planilha)
        {
            for (var linha = 1; linha <= Math.Min(planilha.LastRowUsed()?.RowNumber() ?? 1, 10); linha++)
            {
                var cabecalhos = CriarMapaCabecalhos(planilha, linha);
                if (cabecalhos.ContainsKey("Descricao") && cabecalhos.ContainsKey("Valor"))
                {
                    return linha;
                }
            }

            return null;
        }

        private static Dictionary<string, int> CriarMapaCabecalhos(IXLWorksheet planilha, int linha)
        {
            var mapa = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            foreach (var celula in planilha.Row(linha).CellsUsed())
            {
                var nome = NormalizarCabecalho(celula.GetString());
                if (!string.IsNullOrWhiteSpace(nome))
                {
                    mapa[nome] = celula.Address.ColumnNumber;
                }
            }

            return mapa;
        }

        private static string NormalizarCabecalho(string valor)
        {
            var normalizado = RemoverAcentos(valor).Trim().ToLowerInvariant();
            var somenteLetras = new string(normalizado.Where(char.IsLetter).ToArray());

            return somenteLetras switch
            {
                "descricao" => "Descricao",
                "valor" => "Valor",
                "tipo" => "Tipo",
                "datavencimento" or "vencimento" => "DataVencimento",
                "datalancamento" => "DataLancamento",
                "observacao" => "Observacao",
                "frequencialancamento" or "frequencia" => "FrequenciaLancamento",
                "quantidadeparcelas" or "qtdparcelas" => "QuantidadeParcelas",
                "numerodiautil" or "diautil" => "NumeroDiaUtil",
                "categoria" => "Categoria",
                "subcategoria" => "Subcategoria",
                "conta" => "Conta",
                "cartao" => "Cartao",
                _ => valor.Trim(),
            };
        }

        private static string RemoverAcentos(string valor)
        {
            var decomposicao = valor.Normalize(NormalizationForm.FormD);
            return new string(decomposicao.Where(x => CharUnicodeInfo.GetUnicodeCategory(x) != UnicodeCategory.NonSpacingMark).ToArray())
                .Normalize(NormalizationForm.FormC);
        }

        private static bool LinhaEstaVazia(IXLWorksheet planilha, int linha, IEnumerable<int> colunas)
        {
            return colunas.All(coluna => string.IsNullOrWhiteSpace(planilha.Cell(linha, coluna).GetString()));
        }

        private static CadastrarLancamentoDTO? CriarLancamentoDaLinha(
            IXLWorksheet planilha,
            int linha,
            IReadOnlyDictionary<string, int> cabecalhos,
            string usuarioId,
            IReadOnlyCollection<Categoria> categorias,
            IReadOnlyCollection<Conta> contas,
            IReadOnlyCollection<Cartao> cartoes,
            List<string> erros)
        {
            string Texto(string nome) => cabecalhos.TryGetValue(nome, out var coluna) ? planilha.Cell(linha, coluna).GetString().Trim() : string.Empty;
            var descricao = Texto("Descricao");
            var tipoTexto = Texto("Tipo");
            var frequenciaTexto = Texto("FrequenciaLancamento");
            var categoriaTexto = Texto("Categoria");
            var subcategoriaTexto = Texto("Subcategoria");
            var contaTexto = Texto("Conta");
            var cartaoTexto = Texto("Cartao");

            if (string.IsNullOrWhiteSpace(descricao)) erros.Add("Descrição é obrigatória.");
            if (!TryObterDecimal(planilha, linha, cabecalhos, "Valor", out var valor) || valor <= 0) erros.Add("Valor deve ser maior que zero.");
            if (!Enum.TryParse<EnumTipoLancamento>(tipoTexto, true, out var tipo)) erros.Add("Tipo é inválido.");
            if (!Enum.TryParse<EnumTipoFrequenciaLancamento>(frequenciaTexto, true, out var frequencia)) erros.Add("FrequenciaLancamento é inválida.");
            if (!TryObterData(planilha, linha, cabecalhos, "DataVencimento", out var dataVencimento)) erros.Add("DataVencimento é inválida.");
            if (!TryObterData(planilha, linha, cabecalhos, "DataLancamento", out var dataLancamento)) erros.Add("DataLancamento é inválida.");

            var categoria = EncontrarPorNome(categorias, categoriaTexto, x => x.NomeCategoria);
            if (!string.IsNullOrWhiteSpace(categoriaTexto) && categoria == null) erros.Add("Categoria não encontrada.");
            var subcategoria = categoria?.SubCategorias?.FirstOrDefault(x => NomesIguais(x.NomeSubCategoria, subcategoriaTexto));
            if (!string.IsNullOrWhiteSpace(subcategoriaTexto) && subcategoria == null) erros.Add("Subcategoria não encontrada na categoria informada.");

            var conta = EncontrarPorNome(contas, contaTexto, x => x.NomeConta);
            if (!string.IsNullOrWhiteSpace(contaTexto) && conta == null) erros.Add("Conta não encontrada.");
            var cartao = EncontrarPorNome(cartoes, cartaoTexto, x => x.NomeCartao);
            if (!string.IsNullOrWhiteSpace(cartaoTexto) && cartao == null) erros.Add("Cartão não encontrado.");
            if (conta != null && cartao != null) erros.Add("Informe apenas conta ou cartão.");

            var quantidadeParcelas = TryObterInteiro(planilha, linha, cabecalhos, "QuantidadeParcelas");
            var numeroDiaUtil = TryObterInteiro(planilha, linha, cabecalhos, "NumeroDiaUtil");
            if (frequencia == EnumTipoFrequenciaLancamento.Parcelado && (!quantidadeParcelas.HasValue || quantidadeParcelas <= 1)) erros.Add("QuantidadeParcelas deve ser maior que 1 para lançamento parcelado.");
            if (frequencia == EnumTipoFrequenciaLancamento.DiaUtil && (!numeroDiaUtil.HasValue || numeroDiaUtil <= 0)) erros.Add("NumeroDiaUtil deve ser maior que zero para lançamento por dia útil.");

            if (erros.Count > 0) return null;

            return new CadastrarLancamentoDTO
            {
                Descricao = descricao,
                Valor = valor,
                Tipo = tipo,
                DataVencimento = dataVencimento,
                DataLancamento = dataLancamento,
                Observacao = Texto("Observacao"),
                FrequenciaLancamento = frequencia,
                QuantidadeParcelas = quantidadeParcelas,
                NumeroDiaUtil = numeroDiaUtil,
                CategoriaId = categoria?.Id,
                SubCategoriaId = subcategoria?.Id,
                ContaId = conta?.Id,
                CartaoId = cartao?.Id,
                Vinculo = cartao != null ? EnumVinculoLancamento.CartaoCredito : conta != null ? EnumVinculoLancamento.Conta : EnumVinculoLancamento.Avulso,
                UsuarioId = usuarioId,
            };
        }

        private static bool TryObterDecimal(IXLWorksheet planilha, int linha, IReadOnlyDictionary<string, int> cabecalhos, string nome, out decimal valor)
        {
            valor = 0;
            if (!cabecalhos.TryGetValue(nome, out var coluna)) return false;
            var celula = planilha.Cell(linha, coluna);
            return celula.TryGetValue(out valor)
                || decimal.TryParse(celula.GetString(), NumberStyles.Number | NumberStyles.AllowCurrencySymbol, new CultureInfo("pt-BR"), out valor);
        }

        private static bool TryObterData(IXLWorksheet planilha, int linha, IReadOnlyDictionary<string, int> cabecalhos, string nome, out DateTime data)
        {
            data = default;
            if (!cabecalhos.TryGetValue(nome, out var coluna)) return false;
            var celula = planilha.Cell(linha, coluna);
            return celula.TryGetValue(out data)
                || DateTime.TryParse(celula.GetString(), new CultureInfo("pt-BR"), DateTimeStyles.None, out data);
        }

        private static int? TryObterInteiro(IXLWorksheet planilha, int linha, IReadOnlyDictionary<string, int> cabecalhos, string nome)
        {
            if (!cabecalhos.TryGetValue(nome, out var coluna) || string.IsNullOrWhiteSpace(planilha.Cell(linha, coluna).GetString())) return null;
            return planilha.Cell(linha, coluna).TryGetValue<int>(out var valor) ? valor : null;
        }

        private static T? EncontrarPorNome<T>(IEnumerable<T> itens, string nome, Func<T, string> seletor) where T : class
        {
            return string.IsNullOrWhiteSpace(nome) ? null : itens.FirstOrDefault(x => NomesIguais(seletor(x), nome));
        }

        private static bool NomesIguais(string primeiro, string segundo)
        {
            return string.Equals(primeiro.Trim(), segundo.Trim(), StringComparison.OrdinalIgnoreCase);
        }

        public async Task<RetornoGenerico> ExportarFluxoCaixaSimplesExcelAsync(string usuarioId, ExportarFluxoCaixaSimplesExcelDTO filtro)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var periodos = ConstruirPeriodosFluxoCaixa(filtro);
                var meses = new List<FluxoCaixaSimplesExcelSheetData>();

                foreach (var periodo in periodos)
                {
                    var fluxo = await MontarFluxoCaixaSimplesAsync(usuarioId, periodo.Year, periodo.Month);

                    meses.Add(new FluxoCaixaSimplesExcelSheetData
                    {
                        NomeAba = periodo.ToString("MMMM yyyy", new CultureInfo("pt-BR")),
                        Referencia = periodo.ToString("MMMM yyyy", new CultureInfo("pt-BR")),
                        ReceitasTotal = fluxo.ReceitasTotal,
                        DespesasTotal = fluxo.DespesasTotal,
                        SaldoMes = fluxo.SaldoMes,
                        Receitas = fluxo.Receitas.Select(x => new FluxoCaixaSimplesExcelItemData
                        {
                            Descricao = x.Descricao,
                            Categoria = x.Categoria ?? "-",
                            DataVencimento = x.DataVencimento,
                            Valor = x.Valor,
                        }).ToList(),
                        Despesas = fluxo.Despesas.Select(x => new FluxoCaixaSimplesExcelItemData
                        {
                            Descricao = x.Descricao,
                            Categoria = x.Categoria ?? "-",
                            DataVencimento = x.DataVencimento,
                            Valor = x.Valor,
                        }).ToList(),
                    });
                }

                var arquivo = _fluxoCaixaSimplesExcelReport.Gerar(new FluxoCaixaSimplesExcelReportData
                {
                    NomeArquivo = ConstruirNomeArquivoFluxoCaixa(filtro, periodos),
                    Meses = meses,
                });

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Relatório de fluxo de caixa gerado com sucesso.";
                retorno.MensagemUsuario = "Relatório de fluxo de caixa gerado com sucesso.";
                retorno.Dados = arquivo;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = ex is InvalidOperationException || ex is ArgumentOutOfRangeException
                    ? HttpStatusCode.BadRequest
                    : HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = ex is InvalidOperationException || ex is ArgumentOutOfRangeException
                    ? ex.Message
                    : "Não foi possível exportar o fluxo de caixa simples.";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BuscarUmElementoAsync(string usuarioId, Guid lancamentoId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var lancamento = await _lancamentoRepository.BuscarUmElementoAsync(usuarioId, lancamentoId);

                retorno.Sucesso = lancamento != null ? true : false;
                retorno.HttpStatusCode = lancamento != null ? HttpStatusCode.OK : HttpStatusCode.NotFound;
                retorno.MensagemSistema = lancamento != null ? "Lançamento encontrado" : "Lançamento não encontrado";
                retorno.MensagemUsuario = lancamento != null ? "Lançamento encontrado" : "Lançamento não encontrado";
                retorno.Dados = lancamento;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel encontrar a lancamento";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BuscarParcelamentoAsync(string usuarioId, Guid grupoParcelamentoId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var parcelas = await _lancamentoRepository.BuscarPorGrupoParcelamentoAsync(usuarioId, grupoParcelamentoId);

                if (parcelas.Count == 0)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = "Grupo de parcelamento não encontrado.";
                    retorno.MensagemUsuario = "Parcelamento não encontrado.";
                    retorno.Dados = null;
                    return retorno;
                }

                var primeiraParcela = parcelas
                    .OrderBy(x => x.NumeroParcela ?? int.MaxValue)
                    .ThenBy(x => x.DataVencimento)
                    .First();

                var parcelasEfetivadas = parcelas
                    .Count(x => x.StatusLancamento == EnumStatusLancamento.Pago || x.StatusLancamento == EnumStatusLancamento.Recebido);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Parcelamento carregado com sucesso.";
                retorno.MensagemUsuario = "Parcelamento carregado com sucesso.";
                retorno.Dados = new DetalheParcelamentoDTO
                {
                    GrupoParcelamentoId = grupoParcelamentoId,
                    DescricaoBase = ExtrairDescricaoBaseParcelamento(
                        primeiraParcela.Descricao,
                        primeiraParcela.NumeroParcela,
                        primeiraParcela.TotalParcelas),
                    Observacao = primeiraParcela.Observacao ?? string.Empty,
                    ContaId = primeiraParcela.ContaId,
                    CartaoId = primeiraParcela.CartaoId,
                    CategoriaId = primeiraParcela.CategoriaId,
                    SubCategoriaId = primeiraParcela.SubCategoriaId,
                    DataInicialParcelamento = primeiraParcela.DataVencimento.Date,
                    TotalParcelas = primeiraParcela.TotalParcelas ?? parcelas.Count,
                    PossuiParcelasEfetivadas = parcelasEfetivadas > 0,
                    QuantidadeParcelasEfetivadas = parcelasEfetivadas,
                    Tipo = primeiraParcela.Tipo,
                    Parcelas = parcelas.Select(x => new ParcelaDetalheDTO
                    {
                        Id = x.Id,
                        Descricao = x.Descricao,
                        NumeroParcela = x.NumeroParcela ?? 0,
                        TotalParcelas = x.TotalParcelas ?? parcelas.Count,
                        Valor = x.Valor,
                        DataVencimento = x.DataVencimento,
                        StatusLancamento = x.StatusLancamento,
                        DataEfetivacao = x.DataEfetivacao,
                    }).ToList(),
                };
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível carregar o parcelamento.";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> EditarParcelamentoEmLoteAsync(string usuarioId, Guid grupoParcelamentoId, EditarParcelamentoEmLoteDTO dto)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var parcelas = await _lancamentoRepository.BuscarPorGrupoParcelamentoAsync(usuarioId, grupoParcelamentoId);

                if (parcelas.Count == 0)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = "Grupo de parcelamento não encontrado.";
                    retorno.MensagemUsuario = "Parcelamento não encontrado.";
                    retorno.Dados = null;
                    return retorno;
                }

                ValidarEdicaoLoteParcelamento(dto, parcelas);

                var alteracoes = new List<(Lancamento Anterior, Lancamento Atual)>();

                foreach (var parcela in parcelas)
                {
                    if (!PodeEditarParcelaDoGrupo(parcela, dto.AlterarParcelasEfetivadas))
                    {
                        continue;
                    }

                    var anterior = parcela.Copiar();
                    var numeroParcela = parcela.NumeroParcela ?? 0;
                    var totalParcelas = parcela.TotalParcelas ?? parcelas.Count;
                    var descricaoBase = dto.DescricaoBase.Trim();

                    parcela.Descricao = $"{descricaoBase} {numeroParcela}/{totalParcelas}";
                    parcela.Observacao = dto.Observacao?.Trim() ?? string.Empty;
                    parcela.CategoriaId = dto.CategoriaId;
                    parcela.SubCategoriaId = dto.SubCategoriaId;
                    parcela.ContaId = dto.ContaId;
                    parcela.CartaoId = dto.CartaoId;
                    parcela.Vinculo = DeterminarVinculo(dto.ContaId, dto.CartaoId);
                    parcela.DataVencimento = dto.DataInicialParcelamento.Date.AddMonths(numeroParcela - 1);

                    parcela.AtualizarSaldoAplicado(anterior);
                    alteracoes.Add((anterior, parcela));
                }

                if (alteracoes.Count == 0)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.BadRequest;
                    retorno.MensagemSistema = "Nenhuma parcela elegível para atualização.";
                    retorno.MensagemUsuario = "Nenhuma parcela elegível para atualização.";
                    retorno.Dados = null;
                    return retorno;
                }

                await _lancamentoRepository.EditarComSaldoAsync(alteracoes);

                var parcelasEfetivadasIgnoradas = parcelas.Any(x =>
                    !PodeEditarParcelaDoGrupo(x, dto.AlterarParcelasEfetivadas) &&
                    (x.StatusLancamento == EnumStatusLancamento.Pago || x.StatusLancamento == EnumStatusLancamento.Recebido));

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Parcelamento atualizado com sucesso.";
                retorno.MensagemUsuario = parcelasEfetivadasIgnoradas && !dto.AlterarParcelasEfetivadas
                    ? "Parcelamento atualizado. Parcelas efetivadas foram preservadas."
                    : "Parcelamento atualizado com sucesso.";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = ex is InvalidOperationException
                    ? HttpStatusCode.BadRequest
                    : HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = ex is InvalidOperationException
                    ? ex.Message
                    : "Não foi possível atualizar o parcelamento.";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> CadastrarElementoAsync(CadastrarLancamentoDTO elementoDTO)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorUsuario = await _usuarioAppService.BuscarUmUsuario(elementoDTO.UsuarioId);

                if (!buscaPorUsuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorUsuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorUsuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorUsuario.MensagemUsuario;
                    retorno.Dados = null;

                    return retorno;
                }

                var lancamentos = GerarLancamentosProgramados(elementoDTO);

                foreach (var lancamento in lancamentos)
                {
                    await AplicarImpactosFinanceirosSeNecessarioAsync(lancamento);
                }

                await PersistirLancamentosAsync(lancamentos);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = lancamentos.Count == 1
                    ? "Lançamento cadastrado com sucesso"
                    : $"{lancamentos.Count} lançamentos cadastrados com sucesso";
                retorno.MensagemUsuario = lancamentos.Count == 1
                    ? "Lançamento cadastrado"
                    : $"{lancamentos.Count} lançamentos cadastrados";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel criar o Lançamento";
                retorno.Dados = null;
                return retorno;
            }
        }

        internal async Task<bool> CadastroPorTextoExisteAsync(string usuarioId, Guid id) =>
            await _lancamentoRepository.BuscarUmElementoAsync(usuarioId, id) is not null
            || (await _lancamentoRepository.BuscarPorGrupoParcelamentoAsync(usuarioId, id)).Count > 0;

        internal async Task PersistirCadastroPorTextoAsync(
            string usuarioId, Guid id, List<Lancamento> lancamentos)
        {
            // A chave primária protege inclusive reenvios concorrentes em instâncias diferentes.
            lancamentos[0].Id = id;
            if (lancamentos.Count > 1)
            {
                foreach (var parcela in lancamentos)
                    parcela.GrupoParcelamentoId = id;
            }

            try
            {
                await PersistirLancamentosAsync(lancamentos);
            }
            catch (DbUpdateException)
            {
                if (!await CadastroPorTextoExisteAsync(usuarioId, id))
                    throw;
            }
        }

        private Task PersistirLancamentosAsync(List<Lancamento> lancamentos)
        {
            foreach (var lancamento in lancamentos)
                lancamento.AplicarSaldoNaConta(lancamento.ContaId);

            return _lancamentoRepository.CadastrarComSaldoAsync(lancamentos);
        }

        internal List<Lancamento> GerarLancamentosProgramados(CadastrarLancamentoDTO elementoDTO, bool porTexto = false)
        {
            ValidarRecorrencia(elementoDTO);
            if (!porTexto)
                PrepararCadastroInicial(elementoDTO);

            return elementoDTO.FrequenciaLancamento switch
            {
                EnumTipoFrequenciaLancamento.Parcelado => GerarLancamentosParcelados(elementoDTO),
                EnumTipoFrequenciaLancamento.Fixo => GerarLancamentosFixos(elementoDTO),
                EnumTipoFrequenciaLancamento.DiaUtil => GerarLancamentosDiaUtil(elementoDTO),
                _ => new List<Lancamento> { CriarLancamentoBase(elementoDTO) },
            };
        }

        private void ValidarRecorrencia(CadastrarLancamentoDTO elementoDTO)
        {
            if (elementoDTO.FrequenciaLancamento == EnumTipoFrequenciaLancamento.Parcelado
                && (!elementoDTO.QuantidadeParcelas.HasValue || elementoDTO.QuantidadeParcelas.Value <= 1))
            {
                throw new InvalidOperationException("Lançamento parcelado exige quantidade de parcelas maior que 1.");
            }

            if (elementoDTO.FrequenciaLancamento == EnumTipoFrequenciaLancamento.DiaUtil
                && (!elementoDTO.NumeroDiaUtil.HasValue || elementoDTO.NumeroDiaUtil.Value <= 0))
            {
                throw new InvalidOperationException("Lançamento dia útil exige um número de dia útil maior que zero.");
            }
        }

        private List<Lancamento> GerarLancamentosParcelados(CadastrarLancamentoDTO elementoDTO)
        {
            var quantidadeParcelas = elementoDTO.QuantidadeParcelas!.Value;
            var lancamentos = new List<Lancamento>(quantidadeParcelas);
            var grupoParcelamentoId = Guid.NewGuid();
            var valorBase = Math.Round(elementoDTO.Valor / quantidadeParcelas, 2, MidpointRounding.AwayFromZero);
            var acumulado = 0m;

            for (var parcela = 1; parcela <= quantidadeParcelas; parcela++)
            {
                var valorParcela = parcela == quantidadeParcelas
                    ? elementoDTO.Valor - acumulado
                    : valorBase;

                acumulado += valorParcela;

                var lancamento = CriarLancamentoBase(
                    elementoDTO,
                    parcela - 1,
                    $"{elementoDTO.Descricao} {parcela}/{quantidadeParcelas}",
                    valorParcela);

                lancamento.GrupoParcelamentoId = grupoParcelamentoId;
                lancamento.NumeroParcela = parcela;
                lancamento.TotalParcelas = quantidadeParcelas;

                lancamentos.Add(lancamento);
            }

            return lancamentos;
        }

        private List<Lancamento> GerarLancamentosFixos(CadastrarLancamentoDTO elementoDTO)
        {
            return GerarLancamentosMensaisProgramados(
                elementoDTO,
                12,
                null,
                EnumTipoProgramacaoLancamento.Fixo,
                (_, lancamento) => lancamento);
        }

        private List<Lancamento> GerarLancamentosDiaUtil(CadastrarLancamentoDTO elementoDTO)
        {
            return GerarLancamentosMensaisProgramados(
                elementoDTO,
                12,
                null,
                EnumTipoProgramacaoLancamento.DiaUtil,
                (_, lancamento) =>
                {
                    var numeroDiaUtil = elementoDTO.NumeroDiaUtil!.Value;
                    lancamento.DataVencimento = CalcularDataDiaUtil(lancamento.DataVencimento, numeroDiaUtil);
                    lancamento.NumeroDiaUtil = numeroDiaUtil;
                    return lancamento;
                });
        }

        private List<Lancamento> GerarLancamentosMensaisProgramados(
            CadastrarLancamentoDTO elementoDTO,
            int quantidadeMeses,
            decimal? valor,
            EnumTipoProgramacaoLancamento tipoProgramacao,
            Func<int, Lancamento, Lancamento> configurarLancamento)
        {
            var lancamentos = new List<Lancamento>(quantidadeMeses);
            var grupoLancamentoProgramadoId = Guid.NewGuid();

            for (var indice = 0; indice < quantidadeMeses; indice++)
            {
                var lancamento = CriarLancamentoBase(elementoDTO, indice, valor: valor);
                lancamento.GrupoLancamentoProgramadoId = grupoLancamentoProgramadoId;
                lancamento.TipoProgramacao = tipoProgramacao;
                lancamentos.Add(configurarLancamento(indice, lancamento));
            }

            return lancamentos;
        }

        private static DateTime CalcularDataDiaUtil(DateTime dataBase, int numeroDiaUtil)
        {
            var dataAtual = new DateTime(dataBase.Year, dataBase.Month, 1);
            var contadorDiaUtil = 0;

            while (dataAtual.Month == dataBase.Month)
            {
                if (dataAtual.DayOfWeek != DayOfWeek.Saturday && dataAtual.DayOfWeek != DayOfWeek.Sunday)
                {
                    contadorDiaUtil++;

                    if (contadorDiaUtil == numeroDiaUtil)
                    {
                        return dataAtual;
                    }
                }

                dataAtual = dataAtual.AddDays(1);
            }

            throw new InvalidOperationException(
                $"Não foi possível localizar o {numeroDiaUtil}º dia útil em {dataBase:MM/yyyy}.");
        }

        private Lancamento CriarLancamentoBase(
            CadastrarLancamentoDTO elementoDTO,
            int mesesParaAdicionar = 0,
            string? descricao = null,
            decimal? valor = null)
        {
            var lancamento = _mapper.Map<Lancamento>(elementoDTO);
            lancamento.Id = Guid.NewGuid();
            lancamento.Descricao = descricao ?? elementoDTO.Descricao;
            lancamento.Valor = valor ?? elementoDTO.Valor;
            lancamento.DataVencimento = elementoDTO.DataVencimento.AddMonths(mesesParaAdicionar);
            lancamento.DataLancamento = elementoDTO.DataLancamento;
            ValidarStatusLancamento(lancamento);

            return lancamento;
        }

        private static void PrepararCadastroInicial(CadastrarLancamentoDTO elementoDTO)
        {
            elementoDTO.StatusLancamento = EnumStatusLancamento.Pendente;
            elementoDTO.DataEfetivacao = null;
        }

        private static void ValidarStatusLancamento(Lancamento lancamento)
        {
            if (lancamento.StatusLancamento == EnumStatusLancamento.Pendente || lancamento.StatusLancamento == EnumStatusLancamento.Cancelado)
            {
                lancamento.DataEfetivacao = null;
            }

            if ((lancamento.StatusLancamento == EnumStatusLancamento.Pago || lancamento.StatusLancamento == EnumStatusLancamento.Recebido)
                && !lancamento.DataEfetivacao.HasValue)
            {
                throw new InvalidOperationException("Lancamentos efetivados exigem DataEfetivacao preenchida.");
            }

            if (EhMovimentoDeEntrada(lancamento.Tipo) && lancamento.StatusLancamento == EnumStatusLancamento.Pago)
            {
                throw new InvalidOperationException("Movimentos de entrada nao podem usar o status Pago.");
            }

            if (EhMovimentoDeSaida(lancamento.Tipo) && lancamento.StatusLancamento == EnumStatusLancamento.Recebido)
            {
                throw new InvalidOperationException("Movimentos de saida nao podem usar o status Recebido.");
            }
        }

        private static EnumStatusLancamento DeterminarStatusDeEfetivacao(Lancamento lancamento)
        {
            if (lancamento.StatusLancamento == EnumStatusLancamento.Cancelado)
            {
                throw new InvalidOperationException("Lancamentos cancelados nao podem ser efetivados.");
            }

            if (lancamento.StatusLancamento == EnumStatusLancamento.Pago || lancamento.StatusLancamento == EnumStatusLancamento.Recebido)
            {
                throw new InvalidOperationException("Este lancamento ja foi efetivado.");
            }

            return lancamento.Tipo switch
            {
                EnumTipoLancamento.Despesa => EnumStatusLancamento.Pago,
                EnumTipoLancamento.Receita => EnumStatusLancamento.Recebido,
                _ => throw new InvalidOperationException("A efetivacao rapida esta disponivel apenas para receitas e despesas."),
            };
        }

        private static bool EhMovimentoDeEntrada(EnumTipoLancamento tipo)
        {
            return tipo == EnumTipoLancamento.Receita
                || tipo == EnumTipoLancamento.Deposito
                || tipo == EnumTipoLancamento.InvestimentoSaque;
        }

        private static bool EhMovimentoDeSaida(EnumTipoLancamento tipo)
        {
            return tipo == EnumTipoLancamento.Despesa
                || tipo == EnumTipoLancamento.Saque
                || tipo == EnumTipoLancamento.InvestimentoDeposito
                || tipo == EnumTipoLancamento.Transferencia;
        }

        private async Task AplicarImpactosFinanceirosSeNecessarioAsync(Lancamento lancamento)
        {
            if (lancamento.ContaId == null)
            {
                return;
            }

            var buscarContaVinculada = await _contaAppService.BuscarUmElementoAsync(lancamento.UsuarioId, (Guid)lancamento.ContaId);
            List<BemPatrimonial> buscarBensMateriais = _bemPatrimonialAppService.BuscarTodosOsElementosAsync(lancamento.UsuarioId).Result.Dados;
            var investimentos = buscarBensMateriais.FirstOrDefault(x => x.Tipo == EnumBemPatrimonial.Investimento);
            var dinheiroEmConta = buscarBensMateriais.FirstOrDefault(x => x.Tipo == EnumBemPatrimonial.DinheiroEmConta);

            if (buscarContaVinculada?.Dados == null || investimentos == null || dinheiroEmConta == null)
            {
                return;
            }

            PermanenciaBemMaterial permancenciaInvestimento = _bemPatrimonialAppService.BuscarUltimaDataPermanencia(investimentos.Id).Result.Dados;
            PermanenciaBemMaterial permancenciaDinheiroEmConta = _bemPatrimonialAppService.BuscarUltimaDataPermanencia(dinheiroEmConta.Id).Result.Dados;

            var contaDTO = new EditarContaDTO()
            {
                Descricao = buscarContaVinculada.Dados.Descricao,
                Instituicao = buscarContaVinculada.Dados.Instituicao,
                NomeConta = buscarContaVinculada.Dados.NomeConta,
                Saldo = buscarContaVinculada.Dados.Saldo,
                Tipo = buscarContaVinculada.Dados.Tipo,
                SaldoInvestimento = buscarContaVinculada.Dados.SaldoInvestimento
            };

            switch (lancamento.Tipo)
            {
                case EnumTipoLancamento.InvestimentoDeposito:
                    permancenciaInvestimento.Valor += lancamento.Valor;
                    contaDTO.SaldoInvestimento += lancamento.Valor;
                    await _contaAppService.EditarElementoAsync(lancamento.UsuarioId, (Guid)lancamento.ContaId, contaDTO);
                    await _bemPatrimonialAppService.EditarUltimaDataPermanencia(permancenciaInvestimento);
                    break;

                case EnumTipoLancamento.InvestimentoSaque:
                    permancenciaInvestimento.Valor -= lancamento.Valor;
                    contaDTO.SaldoInvestimento -= lancamento.Valor;
                    await _contaAppService.EditarElementoAsync(lancamento.UsuarioId, (Guid)lancamento.ContaId, contaDTO);
                    await _bemPatrimonialAppService.EditarUltimaDataPermanencia(permancenciaInvestimento);
                    break;

                case EnumTipoLancamento.Saque:
                    contaDTO.Saldo -= lancamento.Valor;
                    permancenciaDinheiroEmConta.Valor -= lancamento.Valor;
                    await _contaAppService.EditarElementoAsync(lancamento.UsuarioId, (Guid)lancamento.ContaId, contaDTO);
                    await _bemPatrimonialAppService.EditarUltimaDataPermanencia(permancenciaDinheiroEmConta);
                    break;

                case EnumTipoLancamento.Deposito:
                    contaDTO.Saldo += lancamento.Valor;
                    permancenciaDinheiroEmConta.Valor += lancamento.Valor;
                    await _contaAppService.EditarElementoAsync(lancamento.UsuarioId, (Guid)lancamento.ContaId, contaDTO);
                    await _bemPatrimonialAppService.EditarUltimaDataPermanencia(permancenciaDinheiroEmConta);
                    break;
            }
        }

        public async Task<RetornoGenerico> DeletarElementoAsync(string idPatrono, Guid idElemento)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorLancamento = await BuscarUmElementoAsync(idPatrono, idElemento);

                if (!buscaPorLancamento.Sucesso)
                {
                    retorno.Sucesso = buscaPorLancamento.Sucesso;
                    retorno.HttpStatusCode = buscaPorLancamento.HttpStatusCode;
                    retorno.MensagemSistema = buscaPorLancamento.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorLancamento.MensagemUsuario;
                    retorno.Dados = null;

                    return retorno;
                }

                await _lancamentoRepository.DeletarComSaldoAsync((Lancamento)buscaPorLancamento.Dados);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Lancamento deletada com sucesso";
                retorno.MensagemUsuario = "Lancamento Deletada";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel deletar o Lancamento";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> EditarElementoAsync(string idPatrono, Guid elementoId, EditarLancamentoDTO elementoDTO)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorBanco = await BuscarUmElementoAsync(idPatrono, elementoId);

                if (!buscaPorBanco.Sucesso)
                {
                    retorno.Sucesso = buscaPorBanco.Sucesso;
                    retorno.HttpStatusCode = buscaPorBanco.HttpStatusCode;
                    retorno.MensagemSistema = buscaPorBanco.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorBanco.MensagemUsuario;
                    retorno.Dados = null;

                    return retorno;
                }

                var lancamento = _mapper.Map<Lancamento>(elementoDTO);
                lancamento.Id = elementoId;
                lancamento.UsuarioId = idPatrono;
                ValidarStatusLancamento(lancamento);

                var anterior = (Lancamento)buscaPorBanco.Dados;
                lancamento.AtualizarSaldoAplicado(anterior);

                await _lancamentoRepository.EditarComSaldoAsync([(anterior, lancamento)]);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Lançamento Editado com sucesso";
                retorno.MensagemUsuario = "Lançamento Editado";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = ex is InvalidOperationException
                    ? HttpStatusCode.BadRequest
                    : HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = ex is InvalidOperationException
                    ? ex.Message
                    : "Não foi possível editar o lançamento";
                retorno.Dados = null;
                return retorno;
            }
        }

        public Task<RetornoGenerico> EfetivarLancamentoAsync(string usuarioId, Guid lancamentoId) =>
            EfetivarLancamentosAsync(usuarioId, new EfetivarLancamentosDTO { LancamentoIds = [lancamentoId] });

        public async Task<RetornoGenerico> EfetivarLancamentosAsync(string usuarioId, EfetivarLancamentosDTO dto)
        {
            try
            {
                var lancamentos = await BuscarParaAlterarStatusAsync(usuarioId, dto.LancamentoIds);
                if (lancamentos is null)
                    return CriarRetornoStatus(HttpStatusCode.NotFound, "Lançamento não encontrado.");

                var buscaContas = await _contaAppService.BuscarTodosOsElementosAsync(usuarioId);
                if (!buscaContas.Sucesso)
                    return buscaContas;

                var contas = ((List<Conta>)buscaContas.Dados).Select(x => x.Id).ToHashSet();
                var alteracoes = new List<(Lancamento Anterior, Lancamento Atual)>();

                foreach (var anterior in lancamentos)
                {
                    var atual = anterior.Copiar();
                    atual.StatusLancamento = DeterminarStatusDeEfetivacao(anterior);
                    atual.DataEfetivacao = DateTime.Now;

                    var contaId = dto.SemConta ? null : dto.ContaId ?? anterior.ContaId;
                    if (contaId.HasValue && !contas.Contains(contaId.Value))
                        throw new InvalidOperationException("A conta escolhida não foi encontrada.");
                    if (contaId is null && !dto.SemConta && contas.Count > 0)
                        throw new InvalidOperationException("Escolha a conta usada neste lançamento.");

                    atual.AplicarSaldoNaConta(contaId);
                    alteracoes.Add((anterior, atual));
                }

                await _lancamentoRepository.EditarComSaldoAsync(alteracoes);

                return CriarRetornoStatus(HttpStatusCode.OK, alteracoes.Count > 1
                    ? $"{alteracoes.Count} lançamentos atualizados"
                    : alteracoes[0].Atual.StatusLancamento == EnumStatusLancamento.Pago
                        ? "Lançamento marcado como pago"
                        : "Lançamento marcado como recebido");
            }
            catch (Exception ex)
            {
                return CriarErroStatus(ex, "Não foi possível efetivar o lançamento.");
            }
        }

        public async Task<RetornoGenerico> DesfazerEfetivacaoAsync(string usuarioId, DesfazerEfetivacaoDTO dto)
        {
            try
            {
                var lancamentos = await BuscarParaAlterarStatusAsync(usuarioId, dto.LancamentoIds);
                if (lancamentos is null)
                    return CriarRetornoStatus(HttpStatusCode.NotFound, "Lançamento não encontrado.");

                if (lancamentos.Any(x => !x.EstaEfetivado
                    || x.Tipo is not (EnumTipoLancamento.Receita or EnumTipoLancamento.Despesa)))
                    throw new InvalidOperationException("Só é possível desfazer receitas recebidas e despesas pagas.");

                await _lancamentoRepository.EditarComSaldoAsync(lancamentos
                    .Select(anterior =>
                    {
                        var atual = anterior.Copiar();
                        atual.StatusLancamento = EnumStatusLancamento.Pendente;
                        atual.DataEfetivacao = null;
                        atual.AplicarSaldoNaConta(null);
                        return (anterior, atual);
                    })
                    .ToList());

                return CriarRetornoStatus(HttpStatusCode.OK, "Lançamento voltou a ficar pendente");
            }
            catch (Exception ex)
            {
                return CriarErroStatus(ex, "Não foi possível desfazer.");
            }
        }

        private async Task<List<Lancamento>?> BuscarParaAlterarStatusAsync(string usuarioId, List<Guid>? ids)
        {
            var distintos = (ids ?? []).Distinct().ToList();
            if (distintos.Count is 0 or > 500)
                throw new InvalidOperationException("Informe de 1 a 500 lançamentos.");

            var lancamentos = await _lancamentoRepository.BuscarPorIdsAsync(usuarioId, distintos);
            return lancamentos.Count == distintos.Count ? lancamentos : null;
        }

        private static RetornoGenerico CriarRetornoStatus(HttpStatusCode codigo, string mensagem) => new()
        {
            Sucesso = codigo == HttpStatusCode.OK,
            HttpStatusCode = codigo,
            MensagemSistema = mensagem,
            MensagemUsuario = mensagem,
            Dados = null
        };

        private static RetornoGenerico CriarErroStatus(Exception ex, string mensagem)
        {
            var retorno = ex is InvalidOperationException
                ? CriarRetornoStatus(HttpStatusCode.BadRequest, ex.Message)
                : CriarRetornoStatus(HttpStatusCode.InternalServerError, mensagem);
            retorno.MensagemSistema = FalhaInterna.Registrar(ex);
            return retorno;
        }

        public async Task<RetornoGenerico> BuscarLancamentosPorCategoriaAsync(string usuarioId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var buscaPorusuario = await _usuarioAppService.BuscarUmUsuario(usuarioId);

                if (!buscaPorusuario.Sucesso)
                {
                    retorno.Sucesso = buscaPorusuario.Sucesso;
                    retorno.HttpStatusCode = HttpStatusCode.NotFound;
                    retorno.MensagemSistema = buscaPorusuario.MensagemSistema;
                    retorno.MensagemUsuario = buscaPorusuario.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var lista = await _lancamentoRepository.BuscarLancamentosPorCategoriaAsync(usuarioId);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = $"{lista.Count} elemento(s) encontrado(s)";
                retorno.MensagemUsuario = $"{lista.Count} elemento(s)  encontrado(s)";
                retorno.Dados = lista;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel buscar a lista de elementos";
                retorno.Dados = null;
                return retorno;
            }
        }

        private static FluxoCaixaSimplesItemDTO MapearItemFluxoCaixaSimples(Lancamento lancamento)
        {
            return new FluxoCaixaSimplesItemDTO
            {
                Id = lancamento.Id,
                Descricao = lancamento.Descricao,
                Categoria = lancamento.Categoria?.NomeCategoria,
                Valor = lancamento.Valor,
                DataVencimento = lancamento.DataVencimento,
            };
        }

        private async Task<List<Lancamento>> CriarQueryFiltradaLancamentosAsync(string usuarioId, FiltroListagemLancamentoDTO filtro)
        {
            var lista = await _lancamentoRepository.BuscarTodosOsElementosAsync(usuarioId);
            var query = lista.AsQueryable();

            if (!string.IsNullOrWhiteSpace(filtro.BuscaDescricao))
            {
                var busca = filtro.BuscaDescricao.Trim().ToLower();
                query = query.Where(x => x.Descricao.ToLower().Contains(busca));
            }

            if (filtro.Tipo.HasValue)
            {
                query = query.Where(x => (int)x.Tipo == filtro.Tipo.Value);
            }

            if (filtro.CategoriaId.HasValue)
            {
                query = query.Where(x => x.CategoriaId == filtro.CategoriaId.Value);
            }

            if (filtro.ContaId.HasValue)
            {
                query = query.Where(x => x.ContaId == filtro.ContaId.Value);
            }

            if (filtro.CartaoId.HasValue)
            {
                query = query.Where(x => x.CartaoId == filtro.CartaoId.Value);
            }

            if (filtro.StatusLancamento.HasValue)
            {
                query = query.Where(x => (int)x.StatusLancamento == filtro.StatusLancamento.Value);

                // O aporte entra no saldo investido ao ser registrado, embora o status continue pendente.
                if (filtro.StatusLancamento.Value == (int)EnumStatusLancamento.Pendente)
                {
                    query = query.Where(x => x.Tipo != EnumTipoLancamento.InvestimentoDeposito);
                }
            }

            if (filtro.Atrasados)
            {
                var hoje = DateTime.Today;
                query = query.Where(x =>
                    x.Tipo == EnumTipoLancamento.Despesa &&
                    x.StatusLancamento == EnumStatusLancamento.Pendente &&
                    x.DataVencimento.Date < hoje);
            }

            if (filtro.DataInicialLancamento.HasValue)
            {
                var dataInicial = filtro.DataInicialLancamento.Value.Date;
                query = query.Where(x => x.DataLancamento.Date >= dataInicial);
            }

            if (filtro.DataFinalLancamento.HasValue)
            {
                var dataFinal = filtro.DataFinalLancamento.Value.Date;
                query = query.Where(x => x.DataLancamento.Date <= dataFinal);
            }

            if (filtro.DataInicialVencimento.HasValue)
            {
                var dataInicialVencimento = filtro.DataInicialVencimento.Value.Date;
                query = query.Where(x => x.DataVencimento.Date >= dataInicialVencimento);
            }

            if (filtro.DataFinalVencimento.HasValue)
            {
                var dataFinalVencimento = filtro.DataFinalVencimento.Value.Date;
                query = query.Where(x => x.DataVencimento.Date <= dataFinalVencimento);
            }

            if (filtro.DataInicialEfetivacao.HasValue)
            {
                var dataInicialEfetivacao = filtro.DataInicialEfetivacao.Value.Date;
                query = query.Where(x => x.DataEfetivacao.HasValue && x.DataEfetivacao.Value.Date >= dataInicialEfetivacao);
            }

            if (filtro.DataFinalEfetivacao.HasValue)
            {
                var dataFinalEfetivacao = filtro.DataFinalEfetivacao.Value.Date;
                query = query.Where(x => x.DataEfetivacao.HasValue && x.DataEfetivacao.Value.Date <= dataFinalEfetivacao);
            }

            return query.ToList();
        }

        private static TotaisLancamentosDTO SomarTotais(IEnumerable<Lancamento> lancamentos)
        {
            var validos = lancamentos.Where(x => x.StatusLancamento != EnumStatusLancamento.Cancelado).ToList();

            return new TotaisLancamentosDTO
            {
                Receitas = validos.Where(x => x.Tipo == EnumTipoLancamento.Receita).Sum(x => x.Valor),
                Despesas = validos.Where(x => x.Tipo == EnumTipoLancamento.Despesa).Sum(x => x.Valor),
            };
        }

        private static IQueryable<Lancamento> AplicarOrdenacao(IQueryable<Lancamento> query, FiltroListagemLancamentoDTO filtro)
        {
            var ordenarPor = filtro.OrdenarPor.Trim().ToLower();
            var direcao = filtro.Direcao.Trim().ToLower();
            var asc = direcao == "asc";

            return ordenarPor switch
            {
                "valor" => (asc ? query.OrderBy(x => x.Valor) : query.OrderByDescending(x => x.Valor)).ThenBy(x => x.Descricao),
                _ => (asc ? query.OrderBy(x => x.DataVencimento) : query.OrderByDescending(x => x.DataVencimento)).ThenBy(x => x.Descricao),
            };
        }

        private async Task<FluxoCaixaSimplesDTO> MontarFluxoCaixaSimplesAsync(string usuarioId, int ano, int mes)
        {
            var dataInicial = new DateTime(ano, mes, 1);
            var dataFinal = dataInicial.AddMonths(1).AddDays(-1);

            var lancamentosDoMes = await _lancamentoRepository.BuscarPorPeriodoVencimentoAsync(
                usuarioId,
                dataInicial,
                dataFinal);

            var lancamentosValidos = lancamentosDoMes
                .Where(x => x.StatusLancamento != EnumStatusLancamento.Cancelado)
                .ToList();

            var receitas = lancamentosValidos
                .Where(x => x.Tipo == EnumTipoLancamento.Receita)
                .OrderBy(x => x.DataVencimento)
                .ThenBy(x => x.Descricao)
                .Select(MapearItemFluxoCaixaSimples)
                .ToList();

            var despesas = lancamentosValidos
                .Where(x => x.Tipo == EnumTipoLancamento.Despesa)
                .OrderBy(x => x.DataVencimento)
                .ThenBy(x => x.Descricao)
                .Select(MapearItemFluxoCaixaSimples)
                .ToList();

            return new FluxoCaixaSimplesDTO
            {
                Ano = ano,
                Mes = mes,
                ReceitasTotal = receitas.Sum(x => x.Valor),
                DespesasTotal = despesas.Sum(x => x.Valor),
                SaldoMes = receitas.Sum(x => x.Valor) - despesas.Sum(x => x.Valor),
                Receitas = receitas,
                Despesas = despesas,
            };
        }

        private static List<DateTime> ConstruirPeriodosFluxoCaixa(ExportarFluxoCaixaSimplesExcelDTO filtro)
        {
            var tipoPeriodo = (filtro.TipoPeriodo ?? "mes-atual").Trim().ToLowerInvariant();
            var periodos = new List<DateTime>();

            if (tipoPeriodo == "ano")
            {
                if (!filtro.Ano.HasValue)
                {
                    throw new InvalidOperationException("Informe o ano para exportação anual.");
                }

                for (var mes = 1; mes <= 12; mes++)
                {
                    periodos.Add(new DateTime(filtro.Ano.Value, mes, 1));
                }

                return periodos;
            }

            if (tipoPeriodo == "intervalo")
            {
                if (!filtro.AnoInicial.HasValue || !filtro.MesInicial.HasValue || !filtro.AnoFinal.HasValue || !filtro.MesFinal.HasValue)
                {
                    throw new InvalidOperationException("Informe o período inicial e final para exportação por intervalo.");
                }

                var dataInicial = new DateTime(filtro.AnoInicial.Value, filtro.MesInicial.Value, 1);
                var dataFinal = new DateTime(filtro.AnoFinal.Value, filtro.MesFinal.Value, 1);

                if (dataFinal < dataInicial)
                {
                    throw new InvalidOperationException("O período final não pode ser anterior ao período inicial.");
                }

                var cursor = dataInicial;
                while (cursor <= dataFinal)
                {
                    periodos.Add(cursor);
                    cursor = cursor.AddMonths(1);
                }

                if (periodos.Count > 12)
                {
                    throw new InvalidOperationException("A exportação permite no máximo 12 meses por vez.");
                }

                return periodos;
            }

            if (!filtro.Ano.HasValue || !filtro.Mes.HasValue)
            {
                throw new InvalidOperationException("Informe o mês atual selecionado para exportação.");
            }

            periodos.Add(new DateTime(filtro.Ano.Value, filtro.Mes.Value, 1));
            return periodos;
        }

        private static string ConstruirNomeArquivoFluxoCaixa(ExportarFluxoCaixaSimplesExcelDTO filtro, IReadOnlyList<DateTime> periodos)
        {
            var tipoPeriodo = (filtro.TipoPeriodo ?? "mes-atual").Trim().ToLowerInvariant();

            if (tipoPeriodo == "ano")
            {
                return $"FluxoCaixa_{filtro.Ano}.xlsx";
            }

            if (tipoPeriodo == "intervalo" && periodos.Count > 1)
            {
                return $"FluxoCaixa_{periodos.First():yyyy-MM}_{periodos.Last():yyyy-MM}.xlsx";
            }

            var nomeMes = periodos[0].ToString("MMMM_yyyy", new CultureInfo("pt-BR"));
            nomeMes = nomeMes
                .Replace("ç", "c")
                .Replace("ã", "a")
                .Replace("á", "a")
                .Replace("é", "e")
                .Replace("í", "i")
                .Replace("ó", "o")
                .Replace("ú", "u");

            return $"FluxoCaixa_{nomeMes}.xlsx";
        }

        private static string ObterDescricaoTipoLancamento(EnumTipoLancamento tipo)
        {
            return tipo switch
            {
                EnumTipoLancamento.Despesa => "Despesa",
                EnumTipoLancamento.Receita => "Receita",
                EnumTipoLancamento.InvestimentoDeposito => "Investimento",
                EnumTipoLancamento.InvestimentoSaque => "Saque investimento",
                EnumTipoLancamento.Transferencia => "Transferência",
                EnumTipoLancamento.Saque => "Saque",
                EnumTipoLancamento.Deposito => "Depósito",
                _ => "Outro",
            };
        }

        private static string ObterDescricaoStatusLancamento(EnumStatusLancamento status)
        {
            return status switch
            {
                EnumStatusLancamento.Pago => "Pago",
                EnumStatusLancamento.Recebido => "Recebido",
                EnumStatusLancamento.Cancelado => "Cancelado",
                _ => "Pendente",
            };
        }

        private static string ExtrairDescricaoBaseParcelamento(string descricao, int? numeroParcela, int? totalParcelas)
        {
            if (string.IsNullOrWhiteSpace(descricao) || !numeroParcela.HasValue || !totalParcelas.HasValue)
            {
                return descricao?.Trim() ?? string.Empty;
            }

            var sufixo = $" {numeroParcela.Value}/{totalParcelas.Value}";
            return descricao.EndsWith(sufixo, StringComparison.OrdinalIgnoreCase)
                ? descricao[..^sufixo.Length].Trim()
                : descricao.Trim();
        }

        private static bool PodeEditarParcelaDoGrupo(Lancamento parcela, bool alterarParcelasEfetivadas)
        {
            if (parcela.StatusLancamento == EnumStatusLancamento.Cancelado)
            {
                return false;
            }

            if (parcela.StatusLancamento == EnumStatusLancamento.Pago || parcela.StatusLancamento == EnumStatusLancamento.Recebido)
            {
                return alterarParcelasEfetivadas;
            }

            return parcela.StatusLancamento == EnumStatusLancamento.Pendente;
        }

        private static void ValidarEdicaoLoteParcelamento(EditarParcelamentoEmLoteDTO dto, List<Lancamento> parcelas)
        {
            if (string.IsNullOrWhiteSpace(dto.DescricaoBase))
            {
                throw new InvalidOperationException("Informe a descrição base do parcelamento.");
            }

            if (dto.DataInicialParcelamento == default)
            {
                throw new InvalidOperationException("Informe a data inicial do parcelamento.");
            }

            if (dto.ContaId.HasValue && dto.CartaoId.HasValue)
            {
                throw new InvalidOperationException("Selecione apenas conta ou cartão para o parcelamento.");
            }

            if (dto.SubCategoriaId.HasValue && !dto.CategoriaId.HasValue)
            {
                throw new InvalidOperationException("Selecione uma categoria antes da subcategoria.");
            }

            if (parcelas.Any(x => !x.GrupoParcelamentoId.HasValue))
            {
                throw new InvalidOperationException("O grupo informado contém lançamentos sem vínculo de parcelamento.");
            }
        }

        private static EnumVinculoLancamento DeterminarVinculo(Guid? contaId, Guid? cartaoId)
        {
            if (cartaoId.HasValue && cartaoId != Guid.Empty)
            {
                return EnumVinculoLancamento.CartaoCredito;
            }

            if (contaId.HasValue && contaId != Guid.Empty)
            {
                return EnumVinculoLancamento.Conta;
            }

            return EnumVinculoLancamento.Avulso;
        }

    }
}
