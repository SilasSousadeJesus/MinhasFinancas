using AutoMapper;
using MinhasFinancas.Application.DTOs.Categoria;
using MinhasFinancas.Application.Interfaces;
using MinhasFinancas.Domain.Entities;
using MinhasFinancas.Infra.Data.Interfaces;
using System.Net;

namespace MinhasFinancas.Application.Services
{
    public class CategoriaAppService : ICategoriaAppService
    {
        private readonly IMapper _mapper;
        private readonly ICategoriaRepository _categoriaRepository;
        private readonly IUsuarioAppService _usuarioAppService;

        public CategoriaAppService(IMapper mapper, ICategoriaRepository categoriaRepository, IUsuarioAppService usuarioAppService)
        {
            _mapper = mapper;
            _categoriaRepository = categoriaRepository;
            _usuarioAppService = usuarioAppService;
        }

        private static string NormalizarNome(string nome)
        {
            return nome.Trim();
        }


        // categoria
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

                var lista = await _categoriaRepository.BuscarTodosOsElementosAsync(id);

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

        public async Task<RetornoGenerico> BuscarUmElementoAsync(string usuarioId, Guid BancoId)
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

                var categoria = await _categoriaRepository.BuscarUmElementoAsync(usuarioId, BancoId);

                retorno.Sucesso = categoria != null ? true : false;
                retorno.HttpStatusCode = categoria != null ? HttpStatusCode.OK : HttpStatusCode.NotFound;
                retorno.MensagemSistema = categoria != null ? "Categoria Encontrada" : "Categoria não Encontrada";
                retorno.MensagemUsuario = categoria != null ? "Categoria Encontrada" : "Categoria não Encontrada";
                retorno.Dados = categoria;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel encontrar a categoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> CadastrarElementoAsync(CadastrarCategoriaDTO elementoDTO)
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

                elementoDTO.NomeCategoria = NormalizarNome(elementoDTO.NomeCategoria);

                var categoriaDuplicada = await _categoriaRepository.ExisteCategoriaComNomeAsync(
                    elementoDTO.UsuarioId!,
                    elementoDTO.NomeCategoria
                );

                if (categoriaDuplicada)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.BadRequest;
                    retorno.MensagemSistema = "Ja existe uma categoria com esse nome para este usuario";
                    retorno.MensagemUsuario = "Voce ja possui uma categoria com esse nome";
                    retorno.Dados = null;
                    return retorno;
                }

                var nomesDasSubCategorias = (elementoDTO.SubCategorias ?? []).Select(NormalizarNome).ToList();

                if (nomesDasSubCategorias.Any(x => x.Length is < 2 or > 20))
                {
                    return Recusar("Cada subcategoria deve ter de 2 a 20 caracteres.", HttpStatusCode.BadRequest);
                }

                if (nomesDasSubCategorias.Distinct(StringComparer.CurrentCultureIgnoreCase).Count() != nomesDasSubCategorias.Count)
                {
                    return Recusar("Há subcategorias com o mesmo nome.", HttpStatusCode.BadRequest);
                }

                var categoria = _mapper.Map<Categoria>(elementoDTO);
                categoria.SubCategorias = nomesDasSubCategorias.Select(x => new SubCategoria { NomeSubCategoria = x }).ToList();

                await _categoriaRepository.CadastrarElementoAsync(categoria);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "Categoria cadastrada com sucesso";
                retorno.MensagemUsuario = "Categoria cadastrada";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel criar a Categoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        public Task<RetornoGenerico> DeletarElementoAsync(string idPatrono, Guid idElemento) =>
            DeletarCategoriaAsync(idPatrono, idElemento, null);

        public async Task<RetornoGenerico> DeletarCategoriaAsync(string usuarioId, Guid categoriaId, Guid? destinoId)
        {
            try
            {
                var categoria = await _categoriaRepository.BuscarUmElementoAsync(usuarioId, categoriaId);
                if (categoria == null)
                {
                    return Recusar("Categoria não encontrada.", HttpStatusCode.NotFound);
                }

                var quantidade = await _categoriaRepository.ContarLancamentosDaCategoriaAsync(categoria);
                if (quantidade == 0)
                {
                    await _categoriaRepository.DeletarElementoAsync(categoria);
                    return new RetornoGenerico(true, "Categoria excluída", "Categoria excluída.", HttpStatusCode.OK);
                }

                if (destinoId == null)
                {
                    return Recusar(MensagemEmUso(categoria.NomeCategoria, quantidade), HttpStatusCode.Conflict);
                }

                var destino = await _categoriaRepository.BuscarUmElementoAsync(usuarioId, destinoId.Value);
                if (destino == null || destino.Id == categoria.Id || destino.Tipo != categoria.Tipo)
                {
                    return Recusar("Escolha outra categoria do mesmo tipo para receber os lançamentos.", HttpStatusCode.BadRequest);
                }

                await _categoriaRepository.MoverEDeletarCategoriaAsync(categoria, destino.Id);
                return new RetornoGenerico(true, "Lançamentos movidos e categoria excluída", "Categoria excluída.", HttpStatusCode.OK);
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(false, FalhaInterna.Registrar(ex), "Não foi possível excluir a categoria.", HttpStatusCode.InternalServerError);
            }
        }

        public async Task<RetornoGenerico> BuscarCategoriasComUsoAsync(string usuarioId)
        {
            try
            {
                var categorias = await _categoriaRepository.BuscarTodosOsElementosAsync(usuarioId);
                var uso = await _categoriaRepository.BuscarUsoAsync(usuarioId);

                var dados = categorias.Select(categoria =>
                {
                    var subCategorias = (categoria.SubCategorias ?? [])
                        .Select(x => new SubCategoriaComUsoDTO(x.Id, x.NomeSubCategoria, uso.Where(u => u.SubCategoriaId == x.Id).Sum(u => u.Quantidade)))
                        .ToList();
                    var quantidade = uso
                        .Where(u => u.CategoriaId == categoria.Id || subCategorias.Any(x => x.Id == u.SubCategoriaId))
                        .Sum(u => u.Quantidade);

                    return new CategoriaComUsoDTO(categoria.Id, categoria.NomeCategoria, categoria.Icone, categoria.Tipo, quantidade, subCategorias);
                }).ToList();

                return new RetornoGenerico(true, "Categorias encontradas", "Categorias encontradas.", HttpStatusCode.OK) { Dados = dados };
            }
            catch (Exception ex)
            {
                return new RetornoGenerico(false, FalhaInterna.Registrar(ex), "Não foi possível buscar as categorias.", HttpStatusCode.InternalServerError);
            }
        }

        private static RetornoGenerico Recusar(string mensagem, HttpStatusCode codigo) => new(false, mensagem, mensagem, codigo);

        private static string MensagemEmUso(string nome, int quantidade) =>
            quantidade == 1
                ? $"Há 1 lançamento em {nome}. Escolha para onde ele vai antes de excluir."
                : $"Há {quantidade} lançamentos em {nome}. Escolha para onde eles vão antes de excluir.";

        public async Task<RetornoGenerico> EditarElementoAsync(string idPatrono, Guid elementoId, EditarCategoriaDTO elementoDTO)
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

                elementoDTO.NomeCategoria = NormalizarNome(elementoDTO.NomeCategoria);

                var categoriaDuplicada = await _categoriaRepository.ExisteCategoriaComNomeAsync(
                    idPatrono,
                    elementoDTO.NomeCategoria,
                    elementoId
                );

                if (categoriaDuplicada)
                {
                    retorno.Sucesso = false;
                    retorno.HttpStatusCode = HttpStatusCode.BadRequest;
                    retorno.MensagemSistema = "Ja existe uma categoria com esse nome para este usuario";
                    retorno.MensagemUsuario = "Voce ja possui uma categoria com esse nome";
                    retorno.Dados = null;
                    return retorno;
                }

                var atual = (Categoria)buscaPorBanco.Dados!;
                if (atual.Tipo != elementoDTO.Tipo && await _categoriaRepository.ContarLancamentosDaCategoriaAsync(atual) > 0)
                {
                    return Recusar("O tipo não pode mudar, porque há lançamentos nesta categoria.", HttpStatusCode.Conflict);
                }

                var categoria = _mapper.Map<Categoria>(elementoDTO);
                categoria.Id = elementoId;
                categoria.UsuarioId = idPatrono;

                await _categoriaRepository.EditarElementoAsync(categoria);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = "categoria Editada com sucesso";
                retorno.MensagemUsuario = "categoria Editada";
                retorno.Dados = null;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possivel Editar a categoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        // subcategoria
        public async Task<RetornoGenerico> BuscarTodosAsSubCategoriaAsync(string usuarioId, Guid categoriaId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var categoria = await BuscarUmElementoAsync(usuarioId, categoriaId);

                if (!categoria.Sucesso)
                {
                    retorno.Sucesso = categoria.Sucesso;
                    retorno.HttpStatusCode = categoria.HttpStatusCode;
                    retorno.MensagemSistema = categoria.MensagemSistema;
                    retorno.MensagemUsuario = categoria.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var lista = await _categoriaRepository.BuscarTodosAsSubCategoriasAsync(usuarioId, categoriaId);

                retorno.Sucesso = true;
                retorno.HttpStatusCode = HttpStatusCode.OK;
                retorno.MensagemSistema = $"{lista.Count} subcategoria(s) encontrada(s)";
                retorno.MensagemUsuario = $"{lista.Count} subcategoria(s) encontrada(s)";
                retorno.Dados = lista;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível buscar a lista de subcategorias";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> EditarSubCategoriaAsync(string usuarioId, Guid categoriaId, Guid subCategoriaId, EditarSubCategoriaDTO editarSubCategoriaDTO)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var categoria = await BuscarUmElementoAsync(usuarioId, categoriaId);
                if (!categoria.Sucesso)
                {
                    retorno.Sucesso = categoria.Sucesso;
                    retorno.HttpStatusCode = categoria.HttpStatusCode;
                    retorno.MensagemSistema = categoria.MensagemSistema;
                    retorno.MensagemUsuario = categoria.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var subCategoriaExistente = await _categoriaRepository.BuscarUmaSubCategoriaAsync(categoriaId, subCategoriaId);
                if (subCategoriaExistente == null)
                {
                    return new RetornoGenerico(false, "Subcategoria não encontrada", "Subcategoria não encontrada", HttpStatusCode.NotFound);
                }

                editarSubCategoriaDTO.NomeSubCategoria = NormalizarNome(editarSubCategoriaDTO.NomeSubCategoria);

                var subCategoriaDuplicada = await _categoriaRepository.ExisteSubCategoriaComNomeAsync(
                    categoriaId,
                    editarSubCategoriaDTO.NomeSubCategoria,
                    subCategoriaId
                );

                if (subCategoriaDuplicada)
                {
                    return new RetornoGenerico(
                        false,
                        "Ja existe uma subcategoria com esse nome nesta categoria",
                        "Essa categoria ja possui uma subcategoria com esse nome",
                        HttpStatusCode.BadRequest
                    );
                }

                var subCategoria = _mapper.Map<SubCategoria>(editarSubCategoriaDTO);
                subCategoria.Id = subCategoriaId;
                subCategoria.CategoriaId = categoriaId;

                await _categoriaRepository.EditarSubCategoriaAsync(subCategoria);

                return new RetornoGenerico(true, "Subcategoria editada com sucesso", "Subcategoria editada", HttpStatusCode.OK);
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível editar a subcategoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> DeletarSubCategoriaAsync(string usuarioId, Guid categoriaId, Guid subCategoriaId, Guid? destinoId = null)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var categoria = await BuscarUmElementoAsync(usuarioId, categoriaId);
                if (!categoria.Sucesso)
                {
                    retorno.Sucesso = categoria.Sucesso;
                    retorno.HttpStatusCode = categoria.HttpStatusCode;
                    retorno.MensagemSistema = categoria.MensagemSistema;
                    retorno.MensagemUsuario = categoria.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                var subCategoria = await _categoriaRepository.BuscarUmaSubCategoriaAsync(categoriaId, subCategoriaId);
                if (subCategoria == null)
                {
                    return new RetornoGenerico(false, "Subcategoria não encontrada", "Subcategoria não encontrada", HttpStatusCode.NotFound);
                }

                var quantidade = await _categoriaRepository.ContarLancamentosDaSubCategoriaAsync(subCategoriaId);
                if (quantidade == 0)
                {
                    await _categoriaRepository.DeletarSubCategoriaAsync(subCategoria);
                }
                else if (destinoId == null)
                {
                    return Recusar(MensagemEmUso(subCategoria.NomeSubCategoria, quantidade), HttpStatusCode.Conflict);
                }
                else
                {
                    var soCategoria = destinoId == categoriaId;
                    if (destinoId == subCategoriaId
                        || (!soCategoria && await _categoriaRepository.BuscarUmaSubCategoriaAsync(categoriaId, destinoId.Value) == null))
                    {
                        return Recusar("Escolha outra subcategoria da mesma categoria para receber os lançamentos.", HttpStatusCode.BadRequest);
                    }

                    await _categoriaRepository.MoverEDeletarSubCategoriaAsync(subCategoria, soCategoria ? null : destinoId);
                }

                return new RetornoGenerico(true, "Subcategoria deletada com sucesso", "Subcategoria deletada", HttpStatusCode.OK);
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível deletar a subcategoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> CadastrarSubCategoriaAsync(string usuarioId, Guid categoriaId, CadastrarSubCategoriaDTO cadastrarSubCategoriaDTO)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var categoria = await BuscarUmElementoAsync(usuarioId, categoriaId);
                if (!categoria.Sucesso)
                {
                    retorno.Sucesso = categoria.Sucesso;
                    retorno.HttpStatusCode = categoria.HttpStatusCode;
                    retorno.MensagemSistema = categoria.MensagemSistema;
                    retorno.MensagemUsuario = categoria.MensagemUsuario;
                    retorno.Dados = null;
                    return retorno;
                }

                cadastrarSubCategoriaDTO.NomeSubCategoria = NormalizarNome(cadastrarSubCategoriaDTO.NomeSubCategoria);

                var subCategoriaDuplicada = await _categoriaRepository.ExisteSubCategoriaComNomeAsync(
                    categoriaId,
                    cadastrarSubCategoriaDTO.NomeSubCategoria
                );

                if (subCategoriaDuplicada)
                {
                    return new RetornoGenerico(
                        false,
                        "Ja existe uma subcategoria com esse nome nesta categoria",
                        "Essa categoria ja possui uma subcategoria com esse nome",
                        HttpStatusCode.BadRequest
                    );
                }

                var subCategoria = _mapper.Map<SubCategoria>(cadastrarSubCategoriaDTO);
                subCategoria.Id = Guid.NewGuid();
                subCategoria.CategoriaId = categoriaId;

                await _categoriaRepository.CadastrarSubCategoriaAsync(subCategoria);

                return new RetornoGenerico(true, "Subcategoria cadastrada com sucesso", "Subcategoria cadastrada", HttpStatusCode.OK);
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível criar a subcategoria";
                retorno.Dados = null;
                return retorno;
            }
        }

        public async Task<RetornoGenerico> BuscarUmaSubCategoriaAsync(Guid categoriaId, Guid subCategoriaId)
        {
            var retorno = new RetornoGenerico();

            try
            {
                var subCategoria = await _categoriaRepository.BuscarUmaSubCategoriaAsync(categoriaId, subCategoriaId);

                retorno.Sucesso = subCategoria != null;
                retorno.HttpStatusCode = subCategoria != null ? HttpStatusCode.OK : HttpStatusCode.NotFound;
                retorno.MensagemSistema = subCategoria != null ? "Subcategoria encontrada" : "Subcategoria não encontrada";
                retorno.MensagemUsuario = subCategoria != null ? "Subcategoria encontrada" : "Subcategoria não encontrada";
                retorno.Dados = subCategoria;
                return retorno;
            }
            catch (Exception ex)
            {
                retorno.Sucesso = false;
                retorno.HttpStatusCode = HttpStatusCode.InternalServerError;
                retorno.MensagemSistema = FalhaInterna.Registrar(ex);
                retorno.MensagemUsuario = "Não foi possível encontrar a subcategoria";
                retorno.Dados = null;
                return retorno;
            }
        }


    }
}
