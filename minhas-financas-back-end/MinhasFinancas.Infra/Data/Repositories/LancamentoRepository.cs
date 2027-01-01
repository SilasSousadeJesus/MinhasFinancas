using Microsoft.EntityFrameworkCore;
using MinhasFinancas.CrossCutting.Util.Enum;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;

namespace MinhasFinancas.Infra.Data.Repositories
{
    public class LancamentoRepository : ILancamentoRepository
    {

        private readonly ApplicationDbContext _context;

        public LancamentoRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Lancamento>> BuscarLancamentosPorCategoriaAsync(string usuarioId)
        {
            return await _context.Set<Lancamento>()
                                           .AsNoTracking()
                                           .Where(b => b.UsuarioId == usuarioId)
                                           .Include(l => l.Categoria)
                                           .ToListAsync();
        }

        public async Task<List<Lancamento>> BuscarPorPeriodoVencimentoAsync(string usuarioId, DateTime dataInicial, DateTime dataFinal)
        {
            return await _context.Set<Lancamento>()
                .AsNoTracking()
                .Where(x =>
                    x.UsuarioId == usuarioId &&
                    x.DataVencimento.Date >= dataInicial.Date &&
                    x.DataVencimento.Date <= dataFinal.Date)
                .Include(x => x.Categoria)
                .OrderBy(x => x.DataVencimento)
                .ThenBy(x => x.Descricao)
                .ToListAsync();
        }

        public async Task<List<Lancamento>> BuscarPorGrupoParcelamentoAsync(string usuarioId, Guid grupoParcelamentoId)
        {
            return await _context.Set<Lancamento>()
                .AsNoTracking()
                .Where(x => x.UsuarioId == usuarioId && x.GrupoParcelamentoId == grupoParcelamentoId)
                .Include(x => x.Categoria)
                .Include(x => x.SubCategoria)
                .OrderBy(x => x.NumeroParcela)
                .ThenBy(x => x.DataVencimento)
                .ToListAsync();
        }

        public async Task<List<Lancamento>> BuscarTodosOsElementosAsync(string id)
        {
            return await _context.Set<Lancamento>()
               .AsNoTracking()
               .Where(b => b.UsuarioId == id)
                .Include(l => l.Categoria)
               .ToListAsync();
        }

        public async Task<Lancamento> BuscarUmElementoAsync(string idPatrono, Guid id)
        {
            return await _context.Set<Lancamento>()
                .AsNoTracking()
                .Where(x => x.UsuarioId == idPatrono && x.Id == id)
                .FirstOrDefaultAsync();
        }

        public async Task CadastrarElementoAsync(Lancamento elemento)
        {
            await _context.Set<Lancamento>().AddAsync(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task CadastrarElementosAsync(List<Lancamento> elementos)
        {
            await _context.Set<Lancamento>().AddRangeAsync(elementos);
            await _context.SaveChangesAsync();
        }

        public async Task DeletarElementoAsync(Lancamento elemento)
        {
            _context.Set<Lancamento>().Remove(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task EditarElementoAsync(Lancamento elemento)
        {
            LimparNavegacoesParaPersistencia(elemento);

            var existingEntity = _context.Set<Lancamento>().Local.FirstOrDefault(b => b.Id == elemento.Id);
            if (existingEntity != null)
            {
                _context.Entry(existingEntity).State = EntityState.Detached;
            }

            _context.Set<Lancamento>().Update(elemento);
            await _context.SaveChangesAsync();
        }

        public async Task EditarElementosAsync(List<Lancamento> elementos)
        {
            foreach (var elemento in elementos)
            {
                LimparNavegacoesParaPersistencia(elemento);

                var existingEntity = _context.Set<Lancamento>().Local.FirstOrDefault(b => b.Id == elemento.Id);
                if (existingEntity != null)
                {
                    _context.Entry(existingEntity).State = EntityState.Detached;
                }
            }

            _context.Set<Lancamento>().UpdateRange(elementos);
            await _context.SaveChangesAsync();
        }

        public async Task<List<Lancamento>> BuscarPorIdsAsync(string usuarioId, IReadOnlyCollection<Guid> ids)
        {
            return await _context.Set<Lancamento>()
                .AsNoTracking()
                .Where(x => x.UsuarioId == usuarioId && ids.Contains(x.Id))
                .ToListAsync();
        }

        public async Task CadastrarComSaldoAsync(List<Lancamento> elementos)
        {
            await using var transacao = await _context.Database.BeginTransactionAsync();
            await CadastrarElementosAsync(elementos);
            await AjustarContasAsync(elementos.Select(x => ((Lancamento?)null, (Lancamento?)x)));
            await transacao.CommitAsync();
        }

        public async Task EditarComSaldoAsync(IReadOnlyList<(Lancamento Anterior, Lancamento Atual)> alteracoes)
        {
            await using var transacao = await _context.Database.BeginTransactionAsync();
            foreach (var (anterior, atual) in alteracoes.OrderBy(x => x.Atual.Id))
                await ReservarAsync(anterior, atual.StatusLancamento);

            await EditarElementosAsync(alteracoes.Select(x => x.Atual).ToList());
            await AjustarContasAsync(alteracoes.Select(x => ((Lancamento?)x.Anterior, (Lancamento?)x.Atual)));
            await transacao.CommitAsync();
        }

        public async Task DeletarComSaldoAsync(Lancamento elemento)
        {
            await using var transacao = await _context.Database.BeginTransactionAsync();
            await ReservarAsync(elemento, elemento.StatusLancamento);
            await DeletarElementoAsync(elemento);
            await AjustarContasAsync([((Lancamento?)elemento, (Lancamento?)null)]);
            await transacao.CommitAsync();
        }

        // Bloqueia a linha e confirma que ela continua como foi lida. Um clique repetido não altera o saldo duas vezes.
        private async Task ReservarAsync(Lancamento anterior, EnumStatusLancamento novoStatus)
        {
            var encontrados = await _context.Set<Lancamento>()
                .Where(x => x.Id == anterior.Id
                    && x.UsuarioId == anterior.UsuarioId
                    && x.StatusLancamento == anterior.StatusLancamento
                    && x.ContaSaldoAplicadaId == anterior.ContaSaldoAplicadaId
                    && x.ValorSaldoAplicado == anterior.ValorSaldoAplicado)
                .ExecuteUpdateAsync(x => x.SetProperty(y => y.StatusLancamento, novoStatus));

            if (encontrados == 0)
                throw new InvalidOperationException("Este lançamento foi alterado em outra operação. Atualize a tela e tente de novo.");
        }

        private async Task AjustarContasAsync(IEnumerable<(Lancamento? Anterior, Lancamento? Atual)> alteracoes)
        {
            var ajustes = alteracoes
                .SelectMany(x => new[]
                {
                    (Conta: x.Anterior?.ContaSaldoAplicadaId, Usuario: x.Anterior?.UsuarioId, Valor: -(x.Anterior?.ValorSaldoAplicado ?? 0), Aplicacao: false),
                    (Conta: x.Atual?.ContaSaldoAplicadaId, Usuario: x.Atual?.UsuarioId, Valor: x.Atual?.ValorSaldoAplicado ?? 0, Aplicacao: true)
                })
                .Where(x => x.Conta.HasValue)
                .GroupBy(x => (x.Conta, x.Usuario))
                .OrderBy(x => x.Key.Conta);

            foreach (var ajuste in ajustes)
            {
                var valor = ajuste.Sum(x => x.Valor);
                var contas = await _context.Set<Conta>()
                    .Where(x => x.Id == ajuste.Key.Conta && x.UsuarioId == ajuste.Key.Usuario)
                    .ExecuteUpdateAsync(x => x.SetProperty(y => y.Saldo, y => y.Saldo + valor));

                // Devolver saldo a uma conta já excluída não é erro. Aplicar em uma conta inexistente é.
                if (contas == 0 && ajuste.Any(x => x.Aplicacao))
                    throw new InvalidOperationException("A conta escolhida não foi encontrada.");
            }
        }

        private static void LimparNavegacoesParaPersistencia(Lancamento elemento)
        {
            elemento.Conta = null;
            elemento.Cartao = null;
            elemento.Categoria = null;
            elemento.SubCategoria = null;
            elemento.LancamentosFixo = null;
            elemento.LancamentoParcelado = null;
        }
    }
}
