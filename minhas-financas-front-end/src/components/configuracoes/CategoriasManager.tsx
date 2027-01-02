"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleAlert, Plus, RefreshCw, Search } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { AlvoDaExclusao, contarLancamentos, Edicao, emOrdem, semAcento, tiposDeCategoria } from "@/components/configuracoes/categorias";
import { LinhaCategoria } from "@/components/configuracoes/LinhaCategoria";
import { PainelCategoria } from "@/components/configuracoes/PainelCategoria";
import { Segmentos } from "@/components/configuracoes/Segmentos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/auth-provider";
import {
  buscarCategoriasComUso,
  cadastrarCategoria,
  cadastrarSubCategoria,
  deletarCategoria,
  deletarSubCategoria,
  editarCategoria,
  editarSubCategoria,
} from "@/services/api/categories";
import { ApiError } from "@/types/api";
import { CategoriaComUso, SubCategoriaComUso, TipoCategoria } from "@/types/categories";

interface Aviso {
  texto: string;
  desfazer?: () => Promise<unknown>;
}

export function CategoriasManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id ?? "";
  const token = session?.token ?? "";
  const [categorias, setCategorias] = useState<CategoriaComUso[] | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [tipo, setTipo] = useState<TipoCategoria>(0);
  const [busca, setBusca] = useState("");
  const [painel, setPainel] = useState<{ aberto: boolean; edicao: Edicao }>({ aberto: false, edicao: { modo: "categoria" } });

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar(false);
      setCategorias((await buscarCategoriasComUso(usuarioId, token)).dados ?? []);
    } catch {
      setErroAoCarregar(true);
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const abrir = (edicao: Edicao) => {
    setErro("");
    setPainel({ aberto: true, edicao });
  };
  const fechar = () => setPainel((atual) => ({ ...atual, aberto: false }));

  /** Para ações fora do painel, que mostram o erro no topo da lista. */
  async function executar(acao: () => Promise<unknown>, falha: string, novo: Aviso | null) {
    if (ocupado) {
      return;
    }

    try {
      setErro("");
      setOcupado(true);
      await acao();
      setAviso(novo);
    } catch (error) {
      setAviso(null);
      setErro(error instanceof ApiError ? error.message : falha);
      window.scrollTo({ top: 0 });
    } finally {
      // Mesmo na falha, a quantidade de lançamentos pode ter mudado em outra tela.
      await carregar();
      setOcupado(false);
    }
  }

  async function concluir(acao: Promise<unknown>, texto: string) {
    await acao;
    setErro("");
    await carregar();
    setAviso({ texto });
  }

  const criar = (nome: string, tipoNovo: TipoCategoria, subCategorias: string[]) =>
    cadastrarCategoria(
      { nomeCategoria: nome, tipo: tipoNovo, icone: tiposDeCategoria.find(({ valor }) => valor === tipoNovo)!.icone, usuarioId, subCategorias },
      token
    );

  async function salvarCategoria(
    { nome, tipo: tipoNovo, subCategorias }: { nome: string; tipo: TipoCategoria; subCategorias: string[] },
    categoria?: CategoriaComUso
  ) {
    if (!categoria) {
      await concluir(criar(nome, tipoNovo, subCategorias), `${nome} criada.`);
    } else {
      const icone = tipoNovo === categoria.tipo ? categoria.icone : tiposDeCategoria.find(({ valor }) => valor === tipoNovo)!.icone;
      await concluir(editarCategoria(usuarioId, categoria.id, { nomeCategoria: nome, tipo: tipoNovo, icone, usuarioId }, token), "Categoria alterada.");
    }
    setTipo(tipoNovo);
    setBusca("");
  }

  async function salvarSubCategoria(nome: string, categoria: CategoriaComUso, subCategoria?: SubCategoriaComUso) {
    const dados = { nomeSubCategoria: nome, categoriaId: categoria.id };
    if (subCategoria) {
      await concluir(editarSubCategoria(usuarioId, categoria.id, subCategoria.id, { ...dados, id: subCategoria.id }, token), "Subcategoria alterada.");
    } else {
      await concluir(cadastrarSubCategoria(usuarioId, categoria.id, dados, token), `${nome} criada em ${categoria.nomeCategoria}.`);
    }
  }

  const apagar = ({ categoria, subCategoria }: AlvoDaExclusao, destinoId?: string) =>
    subCategoria
      ? deletarSubCategoria(usuarioId, categoria.id, subCategoria.id, destinoId, token)
      : deletarCategoria(usuarioId, categoria.id, destinoId, token);

  const mover = (alvo: AlvoDaExclusao, destino: { id: string; nome: string }) => {
    const { categoria, subCategoria } = alvo;
    const nome = subCategoria?.nomeSubCategoria ?? categoria.nomeCategoria;
    const ondeFicaram = destino.id === categoria.id ? categoria.nomeCategoria : destino.nome;
    return concluir(apagar(alvo, destino.id), `${nome} excluída. ${contarLancamentos((subCategoria ?? categoria).quantidadeLancamentos)} em ${ondeFicaram}.`);
  };

  function excluir(alvo: AlvoDaExclusao) {
    const { categoria, subCategoria } = alvo;
    if ((subCategoria ?? categoria).quantidadeLancamentos > 0) {
      abrir({ modo: "mover", categoria, subCategoria });
      return;
    }

    fechar();
    void executar(() => apagar(alvo), "Não foi possível excluir. Confira a conexão e tente de novo.", {
      texto: `${subCategoria?.nomeSubCategoria ?? categoria.nomeCategoria} excluída.`,
      desfazer: () =>
        subCategoria
          ? cadastrarSubCategoria(usuarioId, categoria.id, { nomeSubCategoria: subCategoria.nomeSubCategoria, categoriaId: categoria.id }, token)
          : criar(categoria.nomeCategoria, categoria.tipo, categoria.subCategorias.map((item) => item.nomeSubCategoria)),
    });
  }

  if (erroAoCarregar && !categorias) {
    return (
      <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold">Não foi possível carregar as categorias</p>
          <p>Elas estão guardadas. Confira a conexão e tente de novo.</p>
          <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Tentar de novo
          </Button>
        </div>
      </div>
    );
  }

  if (!categorias) {
    return <Carregando />;
  }

  const procurado = semAcento(busca);
  const encontradas = categorias.filter(
    ({ nomeCategoria, subCategorias }) =>
      semAcento(nomeCategoria).includes(procurado) || subCategorias.some((item) => semAcento(item.nomeSubCategoria).includes(procurado))
  );
  const lista = emOrdem(
    encontradas.filter((item) => item.tipo === tipo),
    (item) => item.nomeCategoria
  );
  const { nome: nomeDoTipo, singular } = tiposDeCategoria.find(({ valor }) => valor === tipo)!;
  const desfazer = aviso?.desfazer;

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-5">
      <div className="flex flex-wrap items-center gap-3 md:gap-4">
        <Segmentos
          rotulo="Tipo de categoria"
          valor={tipo}
          aoEscolher={setTipo}
          className="w-full lg:w-auto"
          opcoes={tiposDeCategoria.map(({ valor, nome }) => ({
            valor,
            nome: (
              <>
                {nome} <span className="font-normal">{encontradas.filter((item) => item.tipo === valor).length}</span>
              </>
            ),
          }))}
        />
        <div className="relative min-w-0 flex-[1_1_240px] lg:max-w-[340px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Buscar categoria ou subcategoria"
            placeholder="Buscar categoria"
            className="h-11 bg-card pl-10 text-base"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>
        <Button className="h-11 w-full gap-2 font-semibold sm:w-auto lg:ml-auto" onClick={() => abrir({ modo: "categoria" })}>
          <Plus className="h-5 w-5" aria-hidden />
          Nova categoria
        </Button>
      </div>

      {erro ? (
        <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
          <span className="min-w-0 break-words">{erro}</span>
        </p>
      ) : null}

      {lista.length > 0 ? (
        <ul className="rounded-xl border bg-card">
          {lista.map((categoria) => (
            <LinhaCategoria
              key={categoria.id}
              categoria={categoria}
              ocupado={ocupado}
              aoEditar={() => abrir({ modo: "categoria", categoria })}
              aoExcluir={() => excluir({ categoria })}
              aoCriarSubCategoria={() => abrir({ modo: "subcategoria", categoria })}
              aoEditarSubCategoria={(subCategoria) => abrir({ modo: "subcategoria", categoria, subCategoria })}
            />
          ))}
        </ul>
      ) : (
        <section role="status" className="rounded-xl border bg-card p-5 md:p-6">
          <h2 className="text-[19px] font-semibold leading-[26px]">
            {procurado ? `Nada encontrado em ${nomeDoTipo}` : `Nenhuma categoria de ${singular}`}
          </h2>
          <p className="text-muted-foreground">
            {!procurado
              ? "Crie a primeira para organizar os seus lançamentos."
              : encontradas.length > 0
                ? "Há resultados em outro tipo. Veja os números acima."
                : "Confira o nome e tente de novo."}
          </p>
        </section>
      )}

      <PainelCategoria
        aberto={painel.aberto}
        edicao={painel.edicao}
        tipoInicial={tipo}
        categorias={categorias}
        aoFechar={fechar}
        aoSalvarCategoria={salvarCategoria}
        aoSalvarSubCategoria={salvarSubCategoria}
        aoMover={mover}
        aoExcluir={excluir}
      />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={desfazer ? () => executar(desfazer, "Não foi possível desfazer.", null) : undefined}
        ocupado={ocupado}
      />
    </div>
  );
}

function Carregando() {
  return (
    <div>
      <p role="status" className="sr-only">
        Carregando as categorias…
      </p>
      <div aria-hidden className="rounded-xl border bg-card">
        {["w-3/5", "w-3/4", "w-2/5", "w-4/5", "w-1/2"].map((largura) => (
          <div key={largura} className="grid gap-4 border-t px-4 py-5 first:border-t-0 md:grid-cols-[200px_minmax(0,1fr)] md:px-6">
            <Skeleton className="h-6 w-32" />
            <Skeleton className={`h-6 ${largura}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
