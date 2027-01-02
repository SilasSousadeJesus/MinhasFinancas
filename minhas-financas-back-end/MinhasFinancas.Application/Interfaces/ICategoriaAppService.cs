using MinhasFinancas.Application.DTOs.Categoria;
using MinhasFinancas.Application.Interfaces.baseInterface;

namespace MinhasFinancas.Application.Interfaces
{
    public interface ICategoriaAppService : IAppService<CadastrarCategoriaDTO, EditarCategoriaDTO>
    {
        Task<RetornoGenerico> CadastrarSubCategoriaAsync(string usuarioId, Guid categoriaId, CadastrarSubCategoriaDTO cadastrarSubCategoriaDTO);
        Task<RetornoGenerico> EditarSubCategoriaAsync(string usuarioId, Guid categoriaId, Guid subCategoriaId, EditarSubCategoriaDTO editarSubCategoriaDTO);
        Task<RetornoGenerico> BuscarTodosAsSubCategoriaAsync(string usuarioId, Guid categoriaId);
        Task<RetornoGenerico> BuscarUmaSubCategoriaAsync(Guid categoriaId, Guid subCategoriaId);
        Task<RetornoGenerico> BuscarCategoriasComUsoAsync(string usuarioId);
        /// <param name="destinoId">Categoria do mesmo tipo que recebe os lançamentos. Obrigatória quando há lançamentos.</param>
        Task<RetornoGenerico> DeletarCategoriaAsync(string usuarioId, Guid categoriaId, Guid? destinoId);
        /// <param name="destinoId">Outra subcategoria da mesma categoria, ou a própria categoria para deixar os lançamentos sem subcategoria.</param>
        Task<RetornoGenerico> DeletarSubCategoriaAsync(string usuarioId, Guid categoriaId, Guid subCategoriaId, Guid? destinoId = null);
    }
}
