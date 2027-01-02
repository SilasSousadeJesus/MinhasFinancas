using Microsoft.EntityFrameworkCore;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;

namespace MinhasFinancas.Infra.Data.Repositories
{
    public class PatrimonioRepository : IPatrimonioRepository
    {
        private readonly ApplicationDbContext _context;

        public PatrimonioRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<SnapshotPatrimonial>> BuscarSnapshotsAsync(string usuarioId)
        {
            return await _context.Set<SnapshotPatrimonial>()
                .AsNoTracking()
                .Where(x => x.UsuarioId == usuarioId)
                .OrderByDescending(x => x.DataReferencia)
                .ThenByDescending(x => x.DataCriacao)
                .ToListAsync();
        }

        public async Task CadastrarSnapshotAsync(SnapshotPatrimonial snapshot)
        {
            await _context.Set<SnapshotPatrimonial>().AddAsync(snapshot);
            await _context.SaveChangesAsync();
        }

        public async Task<(List<BemPatrimonial> Bens, List<Passivo> Dividas)> BuscarItensAsync(string usuarioId)
        {
            var bens = await _context.Set<BemPatrimonial>().AsNoTracking()
                .Include(x => x.DataPermanencia).Where(x => x.UsuarioId == usuarioId).ToListAsync();
            var dividas = await _context.Set<Passivo>().AsNoTracking()
                .Include(x => x.DataPermanencia).Where(x => x.UsuarioId == usuarioId).ToListAsync();
            return (bens, dividas);
        }

        public async Task<bool> RegistrarValoresAsync(string usuarioId, IReadOnlyDictionary<Guid, decimal> valores, DateTime agora)
        {
            var ids = valores.Keys.ToList();
            var bens = await _context.Set<BemPatrimonial>()
                .Where(x => x.UsuarioId == usuarioId && x.Ativo && ids.Contains(x.Id)).Select(x => x.Id).ToListAsync();
            var dividas = await _context.Set<Passivo>()
                .Where(x => x.UsuarioId == usuarioId && x.Ativo && ids.Contains(x.Id)).Select(x => x.Id).ToListAsync();

            if (bens.Count + dividas.Count != ids.Count)
                return false;

            _context.AddRange(bens.Select(x => NovoValorDeBem(x, valores[x], agora)));
            _context.AddRange(dividas.Select(x => NovoValorDeDivida(x, valores[x], agora)));
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> RemoverItemAsync(string usuarioId, Guid itemId, DateTime agora)
        {
            if (await BuscarBemAsync(usuarioId, itemId, ativo: true) is { } bem)
            {
                bem.Ativo = false;
                _context.Add(NovoValorDeBem(itemId, 0m, agora));
            }
            else if (await BuscarDividaAsync(usuarioId, itemId, ativo: true) is { } divida)
            {
                divida.Ativo = false;
                _context.Add(NovoValorDeDivida(itemId, 0m, agora));
            }
            else
            {
                return false;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> RestaurarItemAsync(string usuarioId, Guid itemId)
        {
            if (await BuscarBemAsync(usuarioId, itemId, ativo: false) is { } bem)
            {
                bem.Ativo = true;
                var ultimo = await _context.Set<PermanenciaBemMaterial>()
                    .Where(x => x.BemPatrimonialId == itemId).OrderByDescending(x => x.DataPermanencia).FirstOrDefaultAsync();
                if (ultimo?.Valor == 0m)
                    _context.Remove(ultimo);
            }
            else if (await BuscarDividaAsync(usuarioId, itemId, ativo: false) is { } divida)
            {
                divida.Ativo = true;
                var ultimo = await _context.Set<PermanenciaPassivo>()
                    .Where(x => x.PassivoId == itemId).OrderByDescending(x => x.DataPermanencia).FirstOrDefaultAsync();
                if (ultimo?.Valor == 0m)
                    _context.Remove(ultimo);
            }
            else
            {
                return false;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        private Task<BemPatrimonial?> BuscarBemAsync(string usuarioId, Guid id, bool ativo) =>
            _context.Set<BemPatrimonial>().FirstOrDefaultAsync(x => x.UsuarioId == usuarioId && x.Id == id && x.Ativo == ativo);

        private Task<Passivo?> BuscarDividaAsync(string usuarioId, Guid id, bool ativo) =>
            _context.Set<Passivo>().FirstOrDefaultAsync(x => x.UsuarioId == usuarioId && x.Id == id && x.Ativo == ativo);

        private static PermanenciaBemMaterial NovoValorDeBem(Guid bemId, decimal valor, DateTime data) =>
            new() { Id = Guid.NewGuid(), BemPatrimonialId = bemId, DataPermanencia = data, Valor = valor };

        private static PermanenciaPassivo NovoValorDeDivida(Guid dividaId, decimal valor, DateTime data) =>
            new() { Id = Guid.NewGuid(), PassivoId = dividaId, DataPermanencia = data, Valor = valor };
    }
}
