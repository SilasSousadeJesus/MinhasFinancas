using MinhasFinancas.Domain.Entities;

namespace MinhasFinancas.Infra.Data.Interfaces
{
    public sealed record UsoDeCategoria(Guid? CategoriaId, Guid? SubCategoriaId, int Quantidade);

    public interface ICategoriaRepository : IRepository<Categoria>
    {
        Task CadastrarListaDeCategoriasAsync(List<Categoria> listaCategoria);
        Task<bool> UsuarioPossuiCategoriasAsync(string usuarioId);
        Task<bool> ExisteCategoriaComNomeAsync(string usuarioId, string nomeCategoria, Guid? ignorarCategoriaId = null);
        Task<List<SubCategoria>> BuscarTodosAsSubCategoriasAsync(string usuarioId, Guid categoriaId);
        Task<bool> ExisteSubCategoriaComNomeAsync(Guid categoriaId, string nomeSubCategoria, Guid? ignorarSubCategoriaId = null);
        Task<SubCategoria?> BuscarUmaSubCategoriaAsync(Guid categoriaId, Guid subCategoriaId);
        Task CadastrarSubCategoriaAsync(SubCategoria subCategoria);
        Task EditarSubCategoriaAsync(SubCategoria subCategoria);
        Task<List<UsoDeCategoria>> BuscarUsoAsync(string usuarioId);
        Task<int> ContarLancamentosDaCategoriaAsync(Categoria categoria);
        Task<int> ContarLancamentosDaSubCategoriaAsync(Guid subCategoriaId);
        /// <summary>Move os lançamentos e exclui a categoria na mesma transação.</summary>
        Task MoverEDeletarCategoriaAsync(Categoria categoria, Guid destinoId);
        /// <summary>Move os lançamentos e exclui a subcategoria na mesma transação. Sem destino, eles ficam só com a categoria.</summary>
        Task MoverEDeletarSubCategoriaAsync(SubCategoria subCategoria, Guid? destinoId);
        Task DeletarSubCategoriaAsync(SubCategoria subCategoria);
    }
}
