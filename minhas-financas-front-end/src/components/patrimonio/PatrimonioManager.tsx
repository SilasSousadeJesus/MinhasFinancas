"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleAlert, Clock3, Plus, RefreshCw } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { AtualizarValoresPainel } from "@/components/patrimonio/AtualizarValoresPainel";
import { GrupoPatrimonio } from "@/components/patrimonio/GrupoPatrimonio";
import { DadosDoItem, ItemAberto, ItemPatrimonioPainel } from "@/components/patrimonio/ItemPatrimonioPainel";
import { PainelPatrimonio } from "@/components/patrimonio/PainelPatrimonio";
import { Lado, listar } from "@/components/patrimonio/textos";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/auth-provider";
import {
  atualizarValoresPatrimonio,
  buscarVisaoGeralPatrimonio,
  cadastrarAtivoPatrimonial,
  cadastrarPassivoPatrimonial,
  editarAtivoPatrimonial,
  editarPassivoPatrimonial,
  removerItemPatrimonio,
  restaurarItemPatrimonio,
} from "@/services/api/patrimonio";
import { ApiError } from "@/types/api";
import { ItemPatrimonio, LeituraPatrimonio } from "@/types/patrimonio";

interface Aviso {
  texto: string;
  /** Item removido que ainda pode voltar. */
  desfazer?: string;
}

export function PatrimonioManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const [leitura, setLeitura] = useState<LeituraPatrimonio | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const [aberto, setAberto] = useState<ItemAberto | null>(null);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setLeitura((await buscarVisaoGeralPatrimonio(usuarioId, token)).dados?.leitura ?? null);
      setErroAoCarregar("");
    } catch (error) {
      setErroAoCarregar(mensagemDeErro(error, "Seus dados estão guardados. Confira a conexão e tente de novo."));
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function concluir(novo: Aviso) {
    setErro("");
    setAviso(novo);
    await carregar();
  }

  async function salvarItem({ lado, item }: ItemAberto, { nome, tipo, valor, data, descricao }: DadosDoItem) {
    if (!usuarioId || !token) {
      return;
    }

    const comum = { nomeBemPatrimonial: nome, descricao, tipo, valorAtual: valor, usuarioId };

    if (lado === "bem") {
      const payload = { ...comum, dataAquisicao: data };
      await (item ? editarAtivoPatrimonial(usuarioId, item.id, payload, token) : cadastrarAtivoPatrimonial(payload, token));
    } else {
      const payload = { ...comum, dataInicio: item?.dataInicio ?? null, dataFim: data };
      await (item ? editarPassivoPatrimonial(usuarioId, item.id, payload, token) : cadastrarPassivoPatrimonial(payload, token));
    }

    await concluir({ texto: item ? `${nome}: dados atualizados.` : `${nome}: adicionado ao patrimônio.` });
  }

  async function salvarValores(valores: { id: string; valor: number }[]) {
    if (token) {
      await atualizarValoresPatrimonio(valores, token);
      await concluir({ texto: "Valores atualizados." });
    }
  }

  async function remover(item: ItemPatrimonio) {
    if (token) {
      await removerItemPatrimonio(item.id, token);
      await concluir({ texto: `${item.nome}: removido do patrimônio.`, desfazer: item.id });
    }
  }

  async function desfazer(itemId: string) {
    if (!token || ocupado) {
      return;
    }

    try {
      setOcupado(true);
      await restaurarItemPatrimonio(itemId, token);
      await concluir({ texto: "O item voltou para o patrimônio." });
    } catch (error) {
      setErro(mensagemDeErro(error, "Não foi possível desfazer a remoção."));
    } finally {
      setOcupado(false);
    }
  }

  const itens = leitura ? [...leitura.tem, ...leitura.deve] : [];
  const manuais = itens.filter(({ automatico }) => !automatico);
  const parados = manuais.filter(({ mesesSemAtualizar }) => mesesSemAtualizar !== null);
  const vazio = itens.every(({ valor }) => valor === 0);
  const adicionar = (lado: Lado) => setAberto({ lado, item: null });

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] gap-4 md:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-9">Patrimônio</h1>
          {leitura && !vazio ? (
            <div className="flex flex-wrap gap-3">
              {manuais.length > 0 ? (
                <Button variant="outline" className="h-11 gap-2 bg-card font-semibold" onClick={() => setAtualizando(true)}>
                  <RefreshCw className="h-[18px] w-[18px]" aria-hidden />
                  Atualizar valores
                </Button>
              ) : null}
              <Button className="h-11 gap-2 font-semibold" onClick={() => adicionar("bem")}>
                <Plus className="h-5 w-5" aria-hidden />
                Adicionar
              </Button>
            </div>
          ) : null}
        </div>

        {erro ? (
          <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <span className="min-w-0 break-words">{erro}</span>
          </p>
        ) : null}

        {erroAoCarregar ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">
                {leitura ? "Não foi possível atualizar o seu patrimônio" : "Não foi possível carregar o seu patrimônio"}
              </p>
              <p className="break-words">{erroAoCarregar}</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        {!leitura ? (
          erroAoCarregar ? null : <Carregando />
        ) : vazio ? (
          <section className="grid justify-items-center gap-3 rounded-xl border bg-card px-6 py-14 text-center">
            <h2 className="text-[22px] font-semibold leading-7">Descubra quanto você tem de verdade</h2>
            <p className="max-w-[56ch] text-muted-foreground">
              Some o que você tem, como dinheiro, investimentos e carro, e desconte o que você deve. O resultado é o seu
              patrimônio líquido.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button className="h-11 gap-2 font-semibold" onClick={() => adicionar("bem")}>
                <Plus className="h-5 w-5" aria-hidden />
                Adicionar algo que tenho
              </Button>
              <Button variant="outline" className="h-11 gap-2 font-semibold" onClick={() => adicionar("divida")}>
                <Plus className="h-5 w-5" aria-hidden />
                Adicionar uma dívida
              </Button>
            </div>
          </section>
        ) : (
          <>
            <PainelPatrimonio leitura={leitura} />

            {parados.length > 0 ? (
              <div className="flex gap-3 rounded-md bg-atencao-suave p-4">
                <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-atencao" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold">
                    {parados.length === 1
                      ? "1 valor está há 3 meses ou mais sem atualizar"
                      : `${parados.length} valores estão há 3 meses ou mais sem atualizar`}
                  </p>
                  <p className="break-words">
                    Confira {listar(parados.map(({ nome }) => nome))} para o total ficar certo.{" "}
                    <button
                      type="button"
                      className="font-semibold text-primary underline underline-offset-4"
                      onClick={() => setAtualizando(true)}
                    >
                      Atualizar valores
                    </button>
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-2">
              <GrupoPatrimonio
                lado="bem"
                titulo="O que você tem"
                total={leitura.totalTem}
                itens={leitura.tem}
                vazio="Nenhum bem cadastrado."
                aoAbrir={(item) => setAberto({ lado: "bem", item })}
              />
              <GrupoPatrimonio
                lado="divida"
                titulo="O que você deve"
                total={leitura.totalDeve}
                itens={leitura.deve}
                vazio="Nenhuma dívida cadastrada."
                aoAbrir={(item) => setAberto({ lado: "divida", item })}
              />
            </div>
          </>
        )}
      </div>

      <ItemPatrimonioPainel aberto={aberto} aoFechar={() => setAberto(null)} aoSalvar={salvarItem} aoRemover={remover} />
      <AtualizarValoresPainel
        aberto={atualizando}
        itens={manuais}
        temContas={manuais.length < itens.length}
        aoFechar={() => setAtualizando(false)}
        aoSalvar={salvarValores}
      />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={aviso?.desfazer ? () => desfazer(aviso.desfazer as string) : undefined}
        ocupado={ocupado}
      />
    </main>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid items-end gap-x-12 gap-y-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
        <div className="grid gap-3">
          <p role="status" className="text-sobre-profundo-suave">
            Carregando seu patrimônio…
          </p>
          <Skeleton className="h-[52px] w-72 max-w-full bg-white/15" />
          <Skeleton className="h-5 w-56 max-w-full bg-white/15" />
        </div>
        <Skeleton className="h-36 w-full bg-white/15" />
      </div>
      <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-2">
        {["O que você tem", "O que você deve"].map((titulo) => (
          <div key={titulo} aria-hidden className="rounded-xl border bg-card">
            <div className="grid gap-4 px-4 py-5 md:px-6">
              <p className="font-titulo text-lg font-semibold leading-6">{titulo}</p>
              <Skeleton className="h-3 w-full" />
            </div>
            {[50, 40, 60].map((largura) => (
              <div key={largura} className="grid gap-2.5 border-t px-4 py-4 md:px-6">
                <Skeleton className="h-5" style={{ width: `${largura}%` }} />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function mensagemDeErro(error: unknown, padrao: string) {
  return error instanceof ApiError ? error.message : padrao;
}
