"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import { Check, CircleAlert, Info, Pencil, RefreshCw } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { AnotacaoPainel } from "@/components/perfil-financeiro/AnotacaoPainel";
import { campos, descreverPlano, montarPayload } from "@/components/perfil-financeiro/campos";
import { CartaoDoItem } from "@/components/perfil-financeiro/CartaoDoItem";
import { MudarItemPainel } from "@/components/perfil-financeiro/MudarItemPainel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarDiaEMes } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { buscarPerfilFinanceiro, salvarPerfilFinanceiro, simularPerfilFinanceiro } from "@/services/api/perfil-financeiro";
import { ApiError } from "@/types/api";
import {
  ItemPerfil,
  LeituraPerfil,
  MudancaPerfil,
  SalvarPerfilFinanceiroPayload,
  VisaoGeralPerfilFinanceiro,
} from "@/types/perfil-financeiro";

const MUDANCAS_VISIVEIS = 5;

interface Aviso {
  texto: string;
  /** Valores anteriores, que voltam ao desfazer. */
  antes?: SalvarPerfilFinanceiroPayload;
}

export function PerfilFinanceiroManager() {
  const { session } = useAuth();
  const usuarioId = session?.usuario.id;
  const token = session?.token;
  const [visao, setVisao] = useState<VisaoGeralPerfilFinanceiro | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mudando, setMudando] = useState<ItemPerfil | null>(null);
  const [anotando, setAnotando] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setErroAoCarregar("");
      setVisao((await buscarPerfilFinanceiro(usuarioId, token)).dados);
    } catch (error) {
      setErroAoCarregar(mensagemDeErro(error, "Seus dados estão guardados. Confira a conexão e tente de novo."));
    }
  }, [usuarioId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const configuracao = visao?.configuracaoVigente ?? null;
  const leitura = visao?.leitura ?? null;

  async function salvar(payload: SalvarPerfilFinanceiroPayload, novo: Aviso) {
    if (!usuarioId || !token) {
      return;
    }

    setVisao((await salvarPerfilFinanceiro(usuarioId, payload, token)).dados);
    setErro("");
    setAviso(novo);
  }

  async function mudar(mudanca: Partial<SalvarPerfilFinanceiroPayload>, texto: string) {
    if (configuracao) {
      await salvar(montarPayload(configuracao, mudanca), { texto, antes: montarPayload(configuracao) });
    }
  }

  async function simular(item: ItemPerfil, mudanca: Partial<SalvarPerfilFinanceiroPayload>) {
    if (!configuracao || !token) {
      return null;
    }

    const { dados } = await simularPerfilFinanceiro(montarPayload(configuracao, mudanca), token);
    return dados?.itens.find(({ codigo }) => codigo === item.codigo) ?? null;
  }

  /** Para ações fora dos painéis, que mostram o erro no topo da tela. */
  async function executar(acao: () => Promise<void>, falha: string) {
    if (ocupado) {
      return;
    }

    try {
      setOcupado(true);
      await acao();
    } catch (error) {
      setErro(mensagemDeErro(error, falha));
    } finally {
      setOcupado(false);
    }
  }

  const antes = aviso?.antes;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <h1 className="text-[32px] font-bold leading-9">Perfil financeiro</h1>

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
              <p className="font-semibold">Não foi possível carregar o seu perfil</p>
              <p className="break-words">{erroAoCarregar}</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : null}

        {!leitura || !configuracao ? (
          erroAoCarregar ? null : <Carregando />
        ) : (
          <>
            {visao?.usaPerfilFinanceiroInicial ? (
              <div className="flex gap-3 rounded-md bg-accent p-4">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold">Estes valores são uma sugestão inicial</p>
                  <p>Eles já valem nas suas análises. Mude o que não combina com você ou confirme como estão.</p>
                  <Button
                    variant="outline"
                    className="mt-3 h-11 gap-2 bg-card font-semibold"
                    disabled={ocupado}
                    onClick={() =>
                      executar(
                        () => salvar(montarPayload(configuracao), { texto: "Valores confirmados." }),
                        "Não foi possível confirmar os valores."
                      )
                    }
                  >
                    <Check className="h-[18px] w-[18px]" aria-hidden />
                    Usar estes valores
                  </Button>
                </div>
              </div>
            ) : null}

            <PainelDoPlano leitura={leitura} />

            <Secao titulo="Metas" descricao="Aonde você quer chegar." colunas="md:grid-cols-2 xl:grid-cols-3">
              {leitura.itens
                .filter(({ codigo }) => campos[codigo].tipo === "meta")
                .map((item) => (
                  <CartaoDoItem key={item.codigo} item={item} aoMudar={() => setMudando(item)} />
                ))}
            </Secao>

            <Secao
              titulo="Limites"
              descricao="Até onde você aceita ir. Passar deles gera um aviso em Saúde financeira, mas não muda a sua nota."
              colunas="md:grid-cols-2"
            >
              {leitura.itens
                .filter(({ codigo }) => campos[codigo].tipo === "limite")
                .map((item) => (
                  <CartaoDoItem key={item.codigo} item={item} aoMudar={() => setMudando(item)} />
                ))}
            </Secao>

            <div className="grid grid-cols-1 items-start gap-4 md:gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Mudancas mudancas={visao?.mudancas ?? []} />
              <section className="grid min-w-0 grid-cols-1 justify-items-start gap-2.5 rounded-xl border bg-card p-4 md:p-6">
                <h2 className="text-lg font-semibold leading-6">Anotação</h2>
                <p className={cn("max-w-full whitespace-pre-line break-words", !configuracao.observacao && "text-muted-foreground")}>
                  {configuracao.observacao ?? "Use este espaço para lembrar o motivo das suas metas."}
                </p>
                <Button variant="outline" className="h-11 gap-2 bg-card font-semibold" onClick={() => setAnotando(true)}>
                  <Pencil className="h-[18px] w-[18px]" aria-hidden />
                  {configuracao.observacao ? "Editar anotação" : "Escrever anotação"}
                </Button>
              </section>
            </div>
          </>
        )}
      </div>

      <MudarItemPainel
        item={mudando}
        aoFechar={() => setMudando(null)}
        aoSimular={simular}
        aoSalvar={(item, mudanca) => mudar(mudanca, `${campos[item.codigo].nome}: ${campos[item.codigo].tipo === "meta" ? "meta atualizada" : "limite atualizado"}.`)}
      />
      <AnotacaoPainel
        aberto={anotando}
        anotacao={configuracao?.observacao ?? ""}
        aoFechar={() => setAnotando(false)}
        aoSalvar={(observacao) => mudar({ observacao: observacao || null }, "Anotação salva.")}
      />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={
          antes
            ? () => executar(() => salvar(antes, { texto: "Os valores anteriores voltaram." }), "Não foi possível desfazer a mudança.")
            : undefined
        }
        ocupado={ocupado}
      />
    </main>
  );
}

function PainelDoPlano({ leitura }: { leitura: LeituraPerfil }) {
  const { definidos, emDia } = leitura;

  return (
    <section
      aria-label="Seu plano"
      className="painel-profundo grid items-center gap-x-12 gap-y-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]"
    >
      <div className="min-w-0">
        <p className="text-sobre-profundo-suave">Seu plano</p>
        <p className="mt-1.5 max-w-[26ch] break-words font-titulo text-2xl font-bold leading-[31px] sm:text-[30px] sm:leading-[38px]">
          {descreverPlano(leitura)}
        </p>
      </div>
      {definidos > 0 ? (
        <div className="grid gap-3 border-t border-white/20 pt-5 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0">
          <p>
            <b className="block font-titulo text-[30px] font-bold leading-9 tabular-nums">
              {emDia} de {definidos}
            </b>
            <span className="text-sobre-profundo-suave">
              {definidos === 1 ? "meta ou limite em dia hoje" : "metas e limites em dia hoje"}
            </span>
          </p>
          <div aria-hidden className="flex gap-1.5">
            {Array.from({ length: definidos }, (_, posicao) => (
              <i key={posicao} className={cn("h-3 flex-1 rounded-full", posicao < emDia ? "bg-sobre-profundo-suave" : "bg-white/20")} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Secao({ titulo, descricao, colunas, children }: { titulo: string; descricao: string; colunas: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-[22px] font-semibold leading-7">{titulo}</h2>
        <p className="text-muted-foreground">{descricao}</p>
      </div>
      <div className={cn("grid gap-3 md:gap-5", colunas)}>{children}</div>
    </section>
  );
}

function Mudancas({ mudancas }: { mudancas: MudancaPerfil[] }) {
  const [todas, setTodas] = useState(false);
  const visiveis = todas ? mudancas : mudancas.slice(0, MUDANCAS_VISIVEIS);

  return (
    <section className="rounded-xl border bg-card p-4 md:p-6">
      <h2 className="text-lg font-semibold leading-6">O que mudou</h2>
      <ol className="mt-2">
        {visiveis.map(({ id, data, textos }) => (
          <li key={id} className="grid gap-x-4 gap-y-0.5 border-t py-3 first:border-t-0 sm:grid-cols-[190px_minmax(0,1fr)]">
            <time dateTime={data} className="text-sm leading-6 text-muted-foreground">
              {formatarDiaEMes(data)} de {new Date(data).getFullYear()}
            </time>
            <div className="min-w-0 break-words tabular-nums">
              {textos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {mudancas.length > MUDANCAS_VISIVEIS ? (
        <Button variant="ghost" className="mt-1 h-11 px-0 font-semibold text-primary hover:bg-transparent hover:underline" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? "Mostrar só as últimas" : `Ver todas as ${mudancas.length} mudanças`}
        </Button>
      ) : null}
    </section>
  );
}

function Carregando() {
  return (
    <>
      <div className="painel-profundo grid items-center gap-x-12 gap-y-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="grid gap-3">
          <p role="status" className="text-sobre-profundo-suave">
            Carregando seu perfil…
          </p>
          <Skeleton className="h-8 w-[420px] max-w-full bg-white/15" />
          <Skeleton className="h-8 w-64 max-w-full bg-white/15" />
        </div>
        <Skeleton className="h-[72px] w-full bg-white/15" />
      </div>
      {[
        { titulo: "Metas", colunas: "md:grid-cols-2 xl:grid-cols-3", cartoes: 3 },
        { titulo: "Limites", colunas: "md:grid-cols-2", cartoes: 2 },
      ].map(({ titulo, colunas, cartoes }) => (
        <div key={titulo} aria-hidden className="grid gap-3">
          <p className="font-titulo text-[22px] font-semibold leading-7">{titulo}</p>
          <div className={cn("grid gap-3 md:gap-5", colunas)}>
            {Array.from({ length: cartoes }, (_, posicao) => (
              <div key={posicao} className="grid gap-3.5 rounded-xl border bg-card p-4 md:p-6">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-7 w-4/5" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function mensagemDeErro(error: unknown, padrao: string) {
  return error instanceof ApiError ? error.message : padrao;
}
