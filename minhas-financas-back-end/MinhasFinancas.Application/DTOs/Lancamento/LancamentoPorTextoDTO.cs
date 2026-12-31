using MinhasFinancas.CrossCutting.Util.Enum;

namespace MinhasFinancas.Application.DTOs.Lancamento;

public sealed record InterpretarLancamentoDTO(string Texto);

public sealed record OpcaoVinculoLancamentoDTO(Guid Id, string Nome);

public sealed record PropostaLancamentoDTO(
    string TextoOriginal,
    string ChaveConfirmacao,
    EnumTipoLancamento? Tipo,
    string? Descricao,
    decimal? ValorTotal,
    bool? Parcelado,
    int? QuantidadeParcelas,
    DateOnly? DataLancamento,
    DateOnly? DataVencimento,
    DateOnly? DataEfetivacao,
    EnumStatusLancamento? StatusLancamento,
    string? CartaoMencionado,
    string? ContaMencionada,
    IReadOnlyList<OpcaoVinculoLancamentoDTO> OpcoesCartao,
    IReadOnlyList<OpcaoVinculoLancamentoDTO> OpcoesConta,
    Guid? CategoriaSugeridaId,
    string? CategoriaSugerida,
    bool UsaCartao,
    bool UsaConta,
    IReadOnlyList<string> Pendencias);

public sealed record ParcelaPreviaLancamentoDTO(int Numero, decimal Valor, DateOnly Vencimento);

public sealed record PreviaLancamentoDTO(
    decimal ValorTotal,
    string? Cartao,
    DateOnly PrimeiroVencimento,
    IReadOnlyList<ParcelaPreviaLancamentoDTO> Parcelas);