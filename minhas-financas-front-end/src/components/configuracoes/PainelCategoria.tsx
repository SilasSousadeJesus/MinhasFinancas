"use client";

import { ReactNode, useEffect, useState } from "react";
import { Info, Trash2 } from "lucide-react";

import {
  AlvoDaExclusao,
  conferirNome,
  conferirSubCategorias,
  contarLancamentos,
  Edicao,
  emOrdem,
  LIMITE_NOME,
  separarNomes,
  tiposDeCategoria,
} from "@/components/configuracoes/categorias";
import { CampoNome } from "@/components/configuracoes/CampoNome";
import { Segmentos } from "@/components/configuracoes/Segmentos";
import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/types/api";
import { CategoriaComUso, SubCategoriaComUso, TipoCategoria } from "@/types/categories";

interface PainelCategoriaProps {
  aberto: boolean;
  edicao: Edicao;
  tipoInicial: TipoCategoria;
  categorias: CategoriaComUso[];
  aoFechar: () => void;
  aoSalvarCategoria: (dados: { nome: string; tipo: TipoCategoria; subCategorias: string[] }, categoria?: CategoriaComUso) => Promise<void>;
  aoSalvarSubCategoria: (nome: string, categoria: CategoriaComUso, subCategoria?: SubCategoriaComUso) => Promise<void>;
  aoMover: (alvo: AlvoDaExclusao, destino: { id: string; nome: string }) => Promise<void>;
  aoExcluir: (alvo: AlvoDaExclusao) => void;
}

const semErros = { nome: "", subCategorias: "", destino: "", envio: "" };

export function PainelCategoria({
  aberto,
  edicao,
  tipoInicial,
  categorias,
  aoFechar,
  aoSalvarCategoria,
  aoSalvarSubCategoria,
  aoMover,
  aoExcluir,
}: PainelCategoriaProps) {
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoCategoria>(0);
  const [subCategorias, setSubCategorias] = useState("");
  const [destinoId, setDestinoId] = useState("");
  const [erros, setErros] = useState(semErros);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) {
      return;
    }

    setErros(semErros);
    setSubCategorias("");
    setDestinoId("");
    setTipo(edicao.categoria?.tipo ?? tipoInicial);
    setNome(
      edicao.modo === "categoria" ? edicao.categoria?.nomeCategoria ?? "" : edicao.modo === "subcategoria" ? edicao.subCategoria?.nomeSubCategoria ?? "" : ""
    );
    // O tipo escolhido na tela só vale na abertura do painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, edicao]);

  const { categoria } = edicao;
  const subCategoria = edicao.modo === "categoria" ? undefined : edicao.subCategoria;
  const destinos = edicao.modo === "mover" ? listarDestinos(edicao, categorias) : [];

  function conferir() {
    const novos = { ...semErros };

    if (edicao.modo === "mover") {
      novos.destino = destinoId ? "" : "Escolha para onde os lançamentos vão.";
    } else if (edicao.modo === "subcategoria") {
      const usados = edicao.categoria.subCategorias.filter(({ id }) => id !== subCategoria?.id).map((item) => item.nomeSubCategoria);
      novos.nome = conferirNome(nome, usados, ` em ${edicao.categoria.nomeCategoria}`);
    } else {
      novos.nome = conferirNome(nome, categorias.filter(({ id }) => id !== categoria?.id).map((item) => item.nomeCategoria));
      novos.subCategorias = conferirSubCategorias(subCategorias);
    }

    setErros(novos);
    return Object.values(novos).every((texto) => !texto);
  }

  async function enviar() {
    if (salvando || !conferir()) {
      return;
    }

    try {
      setSalvando(true);
      const limpo = nome.trim();
      if (edicao.modo === "mover") {
        await aoMover(edicao, destinos.find(({ id }) => id === destinoId)!);
      } else if (edicao.modo === "subcategoria") {
        await aoSalvarSubCategoria(limpo, edicao.categoria, subCategoria);
      } else {
        await aoSalvarCategoria({ nome: limpo, tipo, subCategorias: separarNomes(subCategorias) }, categoria);
      }
      aoFechar();
    } catch (error) {
      setErros({ ...semErros, envio: error instanceof ApiError ? error.message : "Não foi possível salvar. Confira a conexão e tente de novo." });
    } finally {
      setSalvando(false);
    }
  }

  const [titulo, salvar] = textos(edicao);

  return (
    <PainelFormulario
      aberto={aberto}
      aoMudarAberto={(novo) => !novo && aoFechar()}
      titulo={titulo}
      descricao={edicao.modo === "mover" ? "Escolha o destino dos lançamentos" : "Dados da categoria"}
      erro={erros.envio}
      salvando={salvando}
      rotuloSalvar={salvar}
      rotuloSalvando={edicao.modo === "mover" ? "Movendo..." : undefined}
      aoEnviar={enviar}
    >
      {edicao.modo === "mover" ? (
        <>
          <p>{perguntarDestino(edicao)}</p>
          {destinos.length > 0 ? (
            <div className="grid gap-2">
              <Label htmlFor="destino">Mover para</Label>
              <Select
                value={destinoId}
                onValueChange={(novo) => {
                  setDestinoId(novo);
                  setErros(semErros);
                }}
              >
                <SelectTrigger id="destino" aria-invalid={Boolean(erros.destino)} aria-describedby="destino-erro">
                  <SelectValue placeholder="Escolha" />
                </SelectTrigger>
                <SelectContent>
                  {destinos.map((destino) => (
                    <SelectItem key={destino.id} value={destino.id} className="min-h-11">
                      {destino.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p id="destino-erro" role="alert" className="text-sm font-medium text-destructive">
                {erros.destino}
              </p>
            </div>
          ) : null}
          <Nota>
            {destinos.length > 0
              ? "Valores, datas e situação dos lançamentos não mudam. Depois de mover, não dá para desfazer."
              : `Esta é a sua única categoria de ${nomeDoTipo(edicao.categoria.tipo)}. Crie outra antes de excluir.`}
          </Nota>
        </>
      ) : (
        <>
          <CampoNome
            valor={nome}
            erro={erros.nome}
            ajuda={`Até ${LIMITE_NOME} caracteres.`}
            autoComplete="off"
            aoMudar={(novo) => {
              setNome(novo);
              setErros(semErros);
            }}
          />
          {edicao.modo === "subcategoria" ? (
            subCategoria ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-2 justify-self-start bg-card font-semibold text-destructive hover:text-destructive"
                disabled={salvando}
                onClick={() => aoExcluir(edicao)}
              >
                <Trash2 className="h-[18px] w-[18px]" aria-hidden />
                Excluir subcategoria
              </Button>
            ) : null
          ) : categoria && categoria.quantidadeLancamentos > 0 ? (
            <Nota>
              O tipo continua {nomeDoTipo(categoria.tipo)}, porque há {contarLancamentos(categoria.quantidadeLancamentos)} nesta categoria.
            </Nota>
          ) : (
            <div className="grid gap-2">
              <p className="text-sm font-medium leading-none">Tipo</p>
              <Segmentos rotulo="Tipo" opcoes={tiposDeCategoria} valor={tipo} aoEscolher={setTipo} />
            </div>
          )}
          {edicao.modo === "categoria" && !categoria ? (
            <CampoNome
              rotulo="Subcategorias, se quiser"
              valor={subCategorias}
              erro={erros.subCategorias}
              ajuda="Separe por vírgula. Você pode criar outras depois."
              placeholder="Mercado, Padaria"
              autoComplete="off"
              aoMudar={(novo) => {
                setSubCategorias(novo);
                setErros(semErros);
              }}
            />
          ) : null}
        </>
      )}
    </PainelFormulario>
  );
}

function Nota({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-md bg-muted px-4 py-3.5">
      <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <p className="min-w-0">{children}</p>
    </div>
  );
}

function nomeDoTipo(tipo: TipoCategoria) {
  return tiposDeCategoria.find(({ valor }) => valor === tipo)?.singular ?? "transferência";
}

function textos(edicao: Edicao): [titulo: string, salvar: string] {
  if (edicao.modo === "mover") {
    return [`Excluir ${edicao.subCategoria?.nomeSubCategoria ?? edicao.categoria.nomeCategoria}`, "Mover e excluir"];
  }
  if (edicao.modo === "subcategoria") {
    return edicao.subCategoria
      ? [`Editar ${edicao.subCategoria.nomeSubCategoria}`, "Salvar"]
      : [`Nova subcategoria em ${edicao.categoria.nomeCategoria}`, "Criar subcategoria"];
  }
  return edicao.categoria ? [`Editar ${edicao.categoria.nomeCategoria}`, "Salvar"] : ["Nova categoria", "Criar categoria"];
}

function perguntarDestino({ categoria, subCategoria }: AlvoDaExclusao) {
  const quantidade = (subCategoria ?? categoria).quantidadeLancamentos;
  const nome = subCategoria?.nomeSubCategoria ?? categoria.nomeCategoria;
  return `Há ${contarLancamentos(quantidade)} em ${nome}. Escolha para onde ${quantidade === 1 ? "ele vai" : "eles vão"} antes de excluir.`;
}

/** Lançamentos de uma subcategoria continuam na mesma categoria. Os de uma categoria vão para outra do mesmo tipo. */
function listarDestinos({ categoria, subCategoria }: AlvoDaExclusao, categorias: CategoriaComUso[]) {
  if (subCategoria) {
    return [
      { id: categoria.id, nome: `Só ${categoria.nomeCategoria}, sem subcategoria` },
      ...emOrdem(categoria.subCategorias, (item) => item.nomeSubCategoria)
        .filter(({ id }) => id !== subCategoria.id)
        .map((item) => ({ id: item.id, nome: item.nomeSubCategoria })),
    ];
  }

  return emOrdem(categorias, (item) => item.nomeCategoria)
    .filter(({ id, tipo }) => id !== categoria.id && tipo === categoria.tipo)
    .map((item) => ({ id: item.id, nome: item.nomeCategoria }));
}
