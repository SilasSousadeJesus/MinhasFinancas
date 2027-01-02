using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;

namespace MinhasFinancas.Infra.Data.Repositories
{
    public class CategoriaRepository : ICategoriaRepository
    {
        private readonly ApplicationDbContext _context;

        public CategoriaRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Categoria>> BuscarTodosOsElementosAsync(string Id)
        {
            return await _context.Set<Categoria>()
                                        .AsNoTracking()
                                        .Include(c => c.SubCategorias)
                                        .Where(b => b.UsuarioId == Id)
                                        .ToListAsync();
        }

        public async Task<bool> UsuarioPossuiCategoriasAsync(string usuarioId)
        {
            return await _context.Set<Categoria>().AnyAsync(c => c.UsuarioId == usuarioId);
        }

        public async Task<bool> ExisteCategoriaComNomeAsync(string usuarioId, string nomeCategoria, Guid? ignorarCategoriaId = null)
        {
            var nomeNormalizado = nomeCategoria.Trim().ToLower();

            return await _context.Set<Categoria>()
                .Where(c => c.UsuarioId == usuarioId)
                .Where(c => !ignorarCategoriaId.HasValue || c.Id != ignorarCategoriaId.Value)
                .AnyAsync(c => c.NomeCategoria.ToLower() == nomeNormalizado);
        }

        public async Task<Categoria> BuscarUmElementoAsync(string idPatrono, Guid id)
        {
            return await _context.Set<Categoria>()
                .AsNoTracking()
                .Include(c => c.SubCategorias)
                .Where(x => x.UsuarioId == idPatrono && x.Id == id)
                .FirstOrDefaultAsync();
        }

        public async Task CadastrarElementoAsync(Categoria elemento)
        {
            await _context.Set<Categoria>().AddAsync(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task DeletarElementoAsync(Categoria elemento)
        {
            _context.Set<Categoria>().Remove(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task EditarElementoAsync(Categoria elemento)
        {
            var existingEntity = _context.Set<Categoria>().Local.FirstOrDefault(b => b.Id == elemento.Id);
            if (existingEntity != null)
            {
                _context.Entry(existingEntity).State = EntityState.Detached;
            }

            _context.Set<Categoria>().Update(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task CadastrarListaDeCategoriasAsync(List<Categoria> listaCategoria)
        {
            await _context.Set<Categoria>().AddRangeAsync(listaCategoria);
            await _context.SaveChangesAsync();
        }

        public async Task<List<SubCategoria>> BuscarTodosAsSubCategoriasAsync(string usuarioId, Guid categoriaId)
        {
            return await _context.Set<SubCategoria>()
                .AsNoTracking()
                .Join(
                    _context.Set<Categoria>(),
                    subCategoria => subCategoria.CategoriaId,
                    categoria => categoria.Id,
                    (subCategoria, categoria) => new { subCategoria, categoria }
                )
                .Where(x => x.categoria.UsuarioId == usuarioId && x.categoria.Id == categoriaId)
                .Select(x => x.subCategoria)
                .ToListAsync();
        }

        public async Task<bool> ExisteSubCategoriaComNomeAsync(Guid categoriaId, string nomeSubCategoria, Guid? ignorarSubCategoriaId = null)
        {
            var nomeNormalizado = nomeSubCategoria.Trim().ToLower();

            return await _context.Set<SubCategoria>()
                .Where(x => x.CategoriaId == categoriaId)
                .Where(x => !ignorarSubCategoriaId.HasValue || x.Id != ignorarSubCategoriaId.Value)
                .AnyAsync(x => x.NomeSubCategoria.ToLower() == nomeNormalizado);
        }

        public async Task<SubCategoria?> BuscarUmaSubCategoriaAsync(Guid categoriaId, Guid subCategoriaId)
        {
            return await _context.Set<SubCategoria>()
                .AsNoTracking()
                .Where(x => x.CategoriaId == categoriaId && x.Id == subCategoriaId)
                .FirstOrDefaultAsync();
        }

        public async Task CadastrarSubCategoriaAsync(SubCategoria subCategoria)
        {
            await _context.Set<SubCategoria>().AddAsync(subCategoria);
            await _context.SaveChangesAsync();
        }

        public async Task EditarSubCategoriaAsync(SubCategoria subCategoria)
        {
            var existingEntity = _context.Set<SubCategoria>().Local.FirstOrDefault(x => x.Id == subCategoria.Id);
            if (existingEntity != null)
            {
                _context.Entry(existingEntity).State = EntityState.Detached;
            }

            _context.Set<SubCategoria>().Update(subCategoria);
            await _context.SaveChangesAsync();
        }

        public async Task<List<UsoDeCategoria>> BuscarUsoAsync(string usuarioId)
        {
            return await _context.Lancamento
                .Where(x => x.UsuarioId == usuarioId && (x.CategoriaId != null || x.SubCategoriaId != null))
                .GroupBy(x => new { x.CategoriaId, x.SubCategoriaId })
                .Select(x => new UsoDeCategoria(x.Key.CategoriaId, x.Key.SubCategoriaId, x.Count()))
                .ToListAsync();
        }

        public async Task<int> ContarLancamentosDaCategoriaAsync(Categoria categoria)
        {
            var subCategorias = IdsDasSubCategorias(categoria);

            return await _context.Lancamento.CountAsync(x =>
                x.CategoriaId == categoria.Id || (x.SubCategoriaId != null && subCategorias.Contains(x.SubCategoriaId.Value)));
        }

        public async Task<int> ContarLancamentosDaSubCategoriaAsync(Guid subCategoriaId)
        {
            return await _context.Lancamento.CountAsync(x => x.SubCategoriaId == subCategoriaId);
        }

        public async Task MoverEDeletarCategoriaAsync(Categoria categoria, Guid destinoId)
        {
            var subCategorias = IdsDasSubCategorias(categoria);
            await using var transacao = await _context.Database.BeginTransactionAsync();

            // A subcategoria pertence à categoria que vai sair, então não acompanha o lançamento.
            await _context.Lancamento
                .Where(x => x.SubCategoriaId != null && subCategorias.Contains(x.SubCategoriaId.Value))
                .ExecuteUpdateAsync(x => x.SetProperty(l => l.SubCategoriaId, (Guid?)null));
            await _context.Lancamento
                .Where(x => x.CategoriaId == categoria.Id)
                .ExecuteUpdateAsync(x => x.SetProperty(l => l.CategoriaId, destinoId));

            await DeletarElementoAsync(categoria);
            await transacao.CommitAsync();
        }

        public async Task MoverEDeletarSubCategoriaAsync(SubCategoria subCategoria, Guid? destinoId)
        {
            await using var transacao = await _context.Database.BeginTransactionAsync();

            await _context.Lancamento
                .Where(x => x.SubCategoriaId == subCategoria.Id)
                .ExecuteUpdateAsync(x => x.SetProperty(l => l.SubCategoriaId, destinoId));

            await DeletarSubCategoriaAsync(subCategoria);
            await transacao.CommitAsync();
        }

        private static List<Guid> IdsDasSubCategorias(Categoria categoria) =>
            categoria.SubCategorias?.Select(x => x.Id).ToList() ?? [];

        public async Task DeletarSubCategoriaAsync(SubCategoria subCategoria)
        {
            _context.Set<SubCategoria>().Remove(subCategoria);
            await _context.SaveChangesAsync();
        }
    }
}
