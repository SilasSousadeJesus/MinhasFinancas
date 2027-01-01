"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, Plus, RefreshCw, TriangleAlert } from "lucide-react";

import { CartaoMfScore } from "@/components/dashboard/CartaoMfScore";
import { ContasAPagar } from "@/components/dashboard/ContasAPagar";
import { PainelSaldo } from "@/components/dashboard/PainelSaldo";
import { GerenciarContasCartoesModal } from "@/components/contas-cartoes/GerenciarContasCartoesModal";
import { NovoLancamentoModal } from "@/components/lancamentos/NovoLancamentoModal";
import { AlvoEfetivacao, useEfetivacao } from "@/components/lancamentos/useEfetivacao";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarReais } from "@/lib/formatos";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { buscarDashboard } from "@/services/api/dashboard";
import { VisaoMensal, VisaoMensalContaAPagar, VisaoMensalResumo } from "@/types/dashboard";

const MAXIMO_CATEGORIAS = 5;
const coresCategorias = ["bg-categoria-1", "bg-categoria-2", "bg-categoria-3", "bg-categoria-4", "bg-categoria-5", "bg-categoria-6"];

export function PainelDashboard() {
  const { session } = useAuth();
  const [visao, setVisao] = useState<VisaoMensal | null>(null);
  const [erro, setErro] = useState(false);
  const [versao, setVersao] = useState(0);
  // O que foi pago agora continua na lista, para que a pessoa possa desfazer.
  const [pagas, setPagas] = useState<VisaoMensalContaAPagar[]>([]);
  const usuarioId = session?.usuario.id;
  const token = session?.token;

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      const resposta = await buscarDashboard(usuarioId, token);
      setVisao(resposta.dados?.visaoMensal ?? null);
      setErro(!resposta.dados?.visaoMensal);
    } catch {
      setErro(true);
    }

    setVersao((atual) => atual + 1);
  }, [usuarioId, token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const mesmaConta = (conta: VisaoMensalContaAPagar, alvo: AlvoEfetivacao) =>
    conta.lancamentoIds.join() === alvo.lancamentoIds.join();

  const efetivacao = useEfetivacao(async (alvo) => {
    const jaPaga = pagas.some((conta) => mesmaConta(conta, alvo));
    const conta = visao?.contasAPagar.find((item) => mesmaConta(item, alvo));

    if (!jaPaga && conta) {
      setPagas((atual) => [...atual, conta]);
    }

    await carregar();

    if (jaPaga) {
      setPagas((atual) => atual.filter((item) => !mesmaConta(item, alvo)));
    }
  });

  const hoje = visao ? new Date(visao.hoje) : new Date();
  const mes = hoje.toLocaleDateString("pt-BR", { month: "long" });
  const dataPorExtenso = hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const vazio = visao && !visao.possuiLancamentos;

  const botaoNovoLancamento = (
    <Button className="h-11 flex-1 px-4 font-semibold sm:flex-none">
      <Plus className="mr-2 h-5 w-5" aria-hidden />
      Novo lançamento
    </Button>
  );

  return (
    <main className="mx-auto grid w-full max-w-[1240px] content-start gap-4 px-4 pb-8 pt-5 sm:gap-6 lg:mx-0 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="text-[32px] font-bold leading-9">Seu {mes}</h1>
          <p className="text-muted-foreground first-letter:uppercase">{dataPorExtenso}</p>
        </div>
        {visao && !vazio ? (
          <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
            <GerenciarContasCartoesModal
              onCreated={carregar}
              gatilho={
                <Button variant="outline" className="h-11 flex-1 px-4 font-semibold sm:flex-none">
                  Gerenciar contas
                </Button>
              }
            />
            <NovoLancamentoModal onCreated={carregar} gatilho={botaoNovoLancamento} />
          </div>
        ) : null}
      </header>

      {erro ? <EstadoErro comDados={Boolean(visao)} aoTentar={carregar} /> : null}

      {!visao ? (
        erro ? null : <EstadoCarregando />
      ) : vazio ? (
        <EstadoVazio visao={visao} aoCriar={carregar} versao={versao} />
      ) : (
        <>
          {!visao.possuiContas ? (
            <div className="flex gap-3 rounded-md bg-atencao-suave p-4">
              <TriangleAlert className="mt-0.5 h-5 w-5 flex-none text-atencao" aria-hidden />
              <p>
                <b className="block font-semibold">Cadastre suas contas para ver o saldo real</b>
                Sem elas, a previsão parte de zero e soma só os lançamentos.
              </p>
            </div>
          ) : null}

          <PainelSaldo visao={visao} />

          <div className="grid gap-4 md:grid-cols-3">
            <CartaoResumo titulo={`Receitas de ${mes}`} cor="text-entrada" resumo={visao.receitas} feito="recebidos" previsto="previstos" />
            <CartaoResumo titulo={`Despesas de ${mes}`} cor="text-saida" resumo={visao.despesas} feito="pagos" previsto="a pagar" />
            <CartaoResumo titulo={`Investimentos de ${mes}`} cor="text-investimento" resumo={visao.investimentos} feito="aplicados" previsto="previstos" />
          </div>

          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <ContasAPagar
              contas={visao.contasAPagar}
              pagas={pagas}
              emAndamento={efetivacao.emAndamento}
              erro={efetivacao.erro}
              aoPagar={efetivacao.efetivar}
              aoDesfazer={efetivacao.desfazer}
            />
            <DespesasPorCategoria categorias={visao.despesasPagasPorCategoria} />
          </div>

          <CartaoMfScore versao={versao} />
        </>
      )}

      {efetivacao.dialogo}
    </main>
  );
}

function CartaoResumo({
  titulo,
  cor,
  resumo,
  feito,
  previsto,
}: {
  titulo: string;
  cor: string;
  resumo: VisaoMensalResumo;
  feito: string;
  previsto: string;
}) {
  const largura = (valor: number) => `${resumo.total > 0 ? (valor / resumo.total) * 100 : 0}%`;

  return (
    <article className="grid content-start gap-2 rounded-xl border bg-card p-5 sm:p-6">
      <h2 className="font-sans text-sm text-muted-foreground">{titulo}</h2>
      <p className="font-titulo text-[28px] font-semibold leading-8 tabular-nums">{formatarReais(resumo.total)}</p>
      <div className={cn("flex h-3 overflow-hidden rounded-full bg-superficie-suave", cor)} aria-hidden>
        <i className="bg-current" style={{ width: largura(resumo.realizado) }} />
        {resumo.previsto > 0 ? <i className="hachura" style={{ width: largura(resumo.previsto) }} /> : null}
      </div>
      <p className="text-[13px] leading-[18px] text-muted-foreground">
        {resumo.total > 0
          ? `${formatarReais(resumo.realizado)} ${feito}${resumo.previsto > 0 ? `, ${formatarReais(resumo.previsto)} ${previsto}` : ""}`
          : "Nada registrado neste mês"}
      </p>
    </article>
  );
}

function DespesasPorCategoria({ categorias }: { categorias: VisaoMensal["despesasPagasPorCategoria"] }) {
  const principais = categorias.slice(0, MAXIMO_CATEGORIAS);
  const outras = categorias.slice(MAXIMO_CATEGORIAS).reduce((total, categoria) => total + categoria.valor, 0);
  const itens = outras > 0 ? [...principais, { nome: "Outras", valor: outras }] : principais;
  const maior = Math.max(...itens.map((item) => item.valor), 1);

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold leading-6">Para onde foi o dinheiro</h2>
      {itens.length === 0 ? (
        <p className="text-muted-foreground">As despesas pagas neste mês aparecem aqui.</p>
      ) : (
        <ul className="grid gap-3.5">
          {itens.map((item, indice) => (
            <li key={item.nome}>
              <p className="mb-1.5 flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{item.nome}</span>
                <b className="whitespace-nowrap font-semibold tabular-nums">{formatarReais(item.valor)}</b>
              </p>
              <div
                className={cn("h-3 rounded-r", coresCategorias[indice])}
                style={{ width: `${(item.valor / maior) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EstadoCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando o Dashboard" className="grid gap-4 sm:gap-6">
      <section className="painel-profundo h-[400px]">
        <p className="text-sobre-profundo-suave">Calculando seu saldo previsto…</p>
      </section>
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="grid gap-2 rounded-xl border bg-card p-6">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EstadoErro({ comDados, aoTentar }: { comDados: boolean; aoTentar: () => Promise<void> }) {
  const [tentando, setTentando] = useState(false);

  async function tentar() {
    setTentando(true);
    await aoTentar();
    setTentando(false);
  }

  return (
    <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
      <CircleAlert className="mt-0.5 h-5 w-5 flex-none text-saida" aria-hidden />
      <div>
        <b className="block font-semibold">
          {comDados ? "Não foi possível atualizar o Dashboard" : "Não foi possível carregar o Dashboard"}
        </b>
        {comDados
          ? "Os valores abaixo podem estar desatualizados."
          : "Seus lançamentos estão salvos. Confira sua conexão e tente de novo."}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="outline" className="h-11" onClick={tentar} disabled={tentando}>
            <RefreshCw className="mr-2 h-5 w-5" aria-hidden />
            {tentando ? "Tentando..." : "Tentar de novo"}
          </Button>
          <Link href="/lancamentos" className="text-sm font-semibold text-primary underline underline-offset-[3px]">
            Ver lançamentos
          </Link>
        </div>
      </div>
    </div>
  );
}

function EstadoVazio({
  visao,
  aoCriar,
  versao,
}: {
  visao: VisaoMensal;
  aoCriar: () => void;
  versao: number;
}) {
  return (
    <>
      <section className="painel-profundo grid justify-items-start gap-3">
        <p className="text-sobre-profundo-suave">Saldo previsto</p>
        <h2 className="text-[32px] font-bold leading-9">
          Registre o primeiro lançamento para ver como o mês termina
        </h2>
        <p className="max-w-[58ch] text-sobre-profundo-suave">
          Comece pelo salário ou por uma conta fixa, como o aluguel. Com isso já dá para mostrar o saldo até o fim do mês.
        </p>
        <NovoLancamentoModal
          onCreated={aoCriar}
          gatilho={
            <Button className="h-11 bg-white font-semibold text-[#07343c] hover:bg-white/90">
              <Plus className="mr-2 h-5 w-5" aria-hidden />
              Novo lançamento
            </Button>
          }
        />
      </section>
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <section className="grid content-start justify-items-start gap-3 rounded-xl border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold leading-6">
            {visao.possuiContas ? "Suas contas estão cadastradas" : "Cadastre suas contas e cartões"}
          </h2>
          <p className="text-muted-foreground">
            {visao.possuiContas
              ? `Hoje você tem ${formatarReais(visao.saldoHoje)}.`
              : "O saldo de hoje parte do dinheiro que você já tem."}
          </p>
          <GerenciarContasCartoesModal
            onCreated={aoCriar}
            gatilho={
              <Button variant="outline" className="h-11 font-semibold">
                Gerenciar contas
              </Button>
            }
          />
        </section>
        <CartaoMfScore versao={versao} />
      </div>
    </>
  );
}
