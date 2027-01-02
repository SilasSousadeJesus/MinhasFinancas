using MinhasFinancas.CrossCutting.Util.Enum;

namespace MinhasFinancas.Application.DTOs.Categoria
{
    public sealed record CategoriaComUsoDTO(
        Guid Id,
        string NomeCategoria,
        string Icone,
        EnumTipoCategoria Tipo,
        int QuantidadeLancamentos,
        List<SubCategoriaComUsoDTO> SubCategorias);

    public sealed record SubCategoriaComUsoDTO(Guid Id, string NomeSubCategoria, int QuantidadeLancamentos);
}
