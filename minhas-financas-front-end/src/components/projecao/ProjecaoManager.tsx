"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, CircleAlert, EllipsisVertical, Pencil, RefreshCw, Trash2, TriangleAlert, Undo2 } from "lucide-react";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { AjustarMesDialogo, AjusteDoMes } from "@/components/projecao/AjustarMesDialogo";
import { GraficoProjecao } from "@/components/projecao/GraficoProjecao";
import { MesAMes } from "@/components/projecao/MesAMes";
import { ProjecaoPainel } from "@/components/projecao/ProjecaoPainel";
import { duracao, mesNaFrase, paraGravar, prazo, prazoJaPassou, situacaoDe } from "@/components/projecao/situacao";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarReais } from "@/lib/formatos";
import { useAuth } from "@/providers/auth-provider";
import { buscarProjecao, criarProjecao, editarProjecao, excluirProjecao } from "@/services/api/projecao";
import { ApiError } from "@/types/api";
import { EditarProjecaoPayload, LinhaResultadoProjecao, ProjecaoDetalhe } from "@/types/projecao";

const botaoNoPainel = "h-11 gap-2 bg-white font-semibold text-[#07343c] hover:bg-white/90";

interface Aviso {
  texto: string;
  desfazer?: () => Promise<void>;
}

export function ProjecaoManager({ projecaoId }: { projecaoId: string }) {
  const { session } = useAuth();
  const router = useRouter();
  const usuarioId = session?.usuario.id ?? "";
  const token = session?.token ?? "";
  const [projecao, setProjecao] = useState<ProjecaoDetalhe | null>(null);
  const [falha, setFalha] = useState<"conexao" | "nao-encontrada" | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [painel, setPainel] = useState({ aberto: false, valorFixo: false });
  const [ajustando, setAjustando] = useState<LinhaResultadoProjecao | null>(null);
  const [excluida, setExcluida] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuarioId || !token) {
      return;
    }

    try {
      setFalha(null);
      const { dados } = await buscarProjecao(usuarioId, projecaoId, token);
      setProjecao(dados);
      setFalha(dados ? null : "nao-encontrada");
    } catch (error) {
      setFalha(error instanceof ApiError && error.status === 404 ? "nao-encontrada" : "conexao");
    }
  }, [usuarioId, projecaoId, token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function gravar(dados: EditarProjecaoPayload) {
    await editarProjecao(usuarioId, projecaoId, dados, token);
    await carregar();
  }

  async function gravarComDesfazer(dados: EditarProjecaoPayload, anterior: ProjecaoDetalhe, texto: string) {
    await gravar(dados);
    setErro("");
    setAviso({ texto, desfazer: () => gravar(paraGravar(anterior)) });
  }

  /** Para ações fora do painel e do diálogo, que mostram o erro no topo da tela. */
  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    if (ocupado) {
      return;
    }

    try {
      setErro("");
      setOcupado(true);
      await acao();
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : mensagem);
      window.scrollTo({ top: 0 });
    } finally {
      setAviso(null);
      setOcupado(false);
    }
  }

  async function ajustarMes({ mesReferencia }: LinhaResultadoProjecao, { rendaExtra, despesas }: AjusteDoMes) {
    if (!projecao) {
      return;
    }

    const dados = paraGravar(projecao);
    dados.rendasExtrasMensais = dados.rendasExtrasMensais.filter((item) => item.mesReferencia !== mesReferencia);
    if (rendaExtra > 0) {
      dados.rendasExtrasMensais.push({ mesReferencia, valor: rendaExtra });
    }
    if (despesas !== undefined) {
      dados.dividasManuaisMensais = [
        ...dados.dividasManuaisMensais.filter((item) => item.mesReferencia !== mesReferencia),
        { mesReferencia, valor: despesas },
      ];
    }
    const mes = mesNaFrase(mesReferencia);
    await gravarComDesfazer(dados, projecao, `${mes[0].toUpperCase()}${mes.slice(1)} ajustado.`);
  }

  const excluir = () =>
    executar(async () => {
      await excluirProjecao(usuarioId, projecaoId, token);
      setExcluida(true);
      window.scrollTo({ top: 0 });
    }, "Não foi possível excluir a projeção.");

  /** A exclusão é definitiva na API. Desfazer cria outra projeção com os mesmos dados. */
  const recriar = () =>
    executar(async () => {
      if (projecao) {
        const { dados: id } = await criarProjecao({ ...paraGravar(projecao), usuarioId }, token);
        router.replace(id ? `/projecao/${id}` : "/projecao");
      }
    }, "Não foi possível desfazer.");

  const editar = (valorFixo = false) => setPainel({ aberto: true, valorFixo });
  const desfazer = aviso?.desfazer;

  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-4 md:gap-5">
        <div>
          <Link
            href="/projecao"
            className="inline-flex min-h-11 items-center gap-1 rounded-md pr-2 font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
            Todas as projeções
          </Link>
          <div className="flex min-h-11 items-start justify-between gap-3">
            <h1 className="min-w-0 break-words text-[32px] font-bold leading-9">{projecao?.nome ?? "Projeção"}</h1>
            {projecao && !falha && !excluida ? (
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" className="h-11 gap-2 bg-card font-semibold" disabled={ocupado} onClick={() => editar()}>
                  <Pencil className="h-4 w-4" aria-hidden />
                  Editar
                </Button>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Mais ações" disabled={ocupado}>
                      <EllipsisVertical className="h-5 w-5" aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem
                      className="min-h-11 gap-3 px-3 text-[15px] text-destructive focus:text-destructive"
                      onSelect={excluir}
                    >
                      <Trash2 className="h-[18px] w-[18px]" aria-hidden />
                      Excluir projeção
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : null}
          </div>
        </div>

        {erro ? (
          <p role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <span className="min-w-0 break-words">{erro}</span>
          </p>
        ) : null}

        {excluida ? (
          <section role="status" className="grid justify-items-start gap-4 rounded-xl border bg-card p-5 md:p-6">
            <div>
              <h2 className="text-[22px] font-semibold leading-7">Projeção excluída</h2>
              <p className="text-muted-foreground">Você ainda pode trazer de volta enquanto estiver nesta página.</p>
            </div>
            <Button variant="outline" className="h-11 gap-2 bg-card font-semibold" disabled={ocupado} onClick={recriar}>
              <Undo2 className="h-5 w-5" aria-hidden />
              Desfazer
            </Button>
          </section>
        ) : falha === "nao-encontrada" ? (
          <section className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="text-[22px] font-semibold leading-7">Projeção não encontrada</h2>
            <p className="text-muted-foreground">Ela pode ter sido excluída. Volte para a lista e escolha outra.</p>
          </section>
        ) : falha ? (
          <div role="alert" className="flex gap-3 rounded-md bg-saida-suave p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-saida" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">Não foi possível carregar a projeção</p>
              <p>Ela está guardada. Confira a conexão e tente de novo.</p>
              <Button variant="outline" className="mt-3 h-11 gap-2 bg-card font-semibold" onClick={carregar}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Tentar de novo
              </Button>
            </div>
          </div>
        ) : !projecao ? (
          <div className="painel-profundo grid grid-cols-1 gap-4">
            <p role="status" className="text-sobre-profundo-suave">
              Carregando sua projeção…
            </p>
            <Skeleton className="h-10 w-4/5 bg-white/15" />
            <Skeleton className="h-[190px] w-full bg-white/15" />
          </div>
        ) : (
          <Conteudo projecao={projecao} ocupado={ocupado} aoEditar={editar} aoAjustar={setAjustando} />
        )}
      </div>

      <ProjecaoPainel
        aberto={painel.aberto}
        projecao={projecao}
        sugerirValorFixo={painel.valorFixo}
        aoFechar={() => setPainel((atual) => ({ ...atual, aberto: false }))}
        aoSalvar={async (dados) => {
          if (projecao) {
            await gravarComDesfazer(dados, projecao, "Projeção atualizada.");
          }
        }}
      />
      <AjustarMesDialogo linha={ajustando} aoFechar={() => setAjustando(null)} aoSalvar={ajustarMes} />
      <AvisoFlutuante
        aviso={aviso}
        aoFechar={() => setAviso(null)}
        aoDesfazer={desfazer ? () => executar(desfazer, "Não foi possível desfazer.") : undefined}
        ocupado={ocupado}
      />
    </main>
  );
}

interface ConteudoProps {
  projecao: ProjecaoDetalhe;
  ocupado: boolean;
  aoEditar: (valorFixo?: boolean) => void;
  aoAjustar: (linha: LinhaResultadoProjecao) => void;
}

function Conteudo({ projecao, ocupado, aoEditar, aoAjustar }: ConteudoProps) {
  const { resultadoAtual: resultado, valorObjetivo, mesesLimite } = projecao;
  const situacao = situacaoDe(projecao);

  if (situacao === "incompleta" || situacao === "alcancado" || !resultado?.linhas.length) {
    const alcancado = situacao === "alcancado";
    return (
      <>
        <section className="painel-profundo grid justify-items-start gap-5">
          <Resposta
            titulo={alcancado ? `Você já tem os ${formatarReais(valorObjetivo)} que queria` : "Falta dizer quanto você precisa e quanto entra por mês"}
            apoio={alcancado ? "Para um novo objetivo, mude o valor ou crie outra projeção." : "Com isso, a projeção mostra em que mês você chega lá."}
          />
          <Button className={botaoNoPainel} onClick={() => aoEditar()}>
            {alcancado ? "Mudar o objetivo" : "Completar"}
          </Button>
        </section>
        <OQueEntra projecao={projecao} />
      </>
    );
  }

  const ultima = resultado.linhas[resultado.linhas.length - 1];
  const comDespesas = resultado.linhas.filter(({ semDespesasLancadas }) => !semDespesasLancadas);

  return (
    <>
      <section className="painel-profundo grid grid-cols-1 gap-6" aria-label="Resposta da projeção">
        {resultado.mesObjetivo ? (
          <Resposta
            titulo={`Você chega a ${formatarReais(valorObjetivo)} em ${mesNaFrase(resultado.mesObjetivo)}`}
            apoio={
              prazoJaPassou(projecao)
                ? "Esse mês já passou. Edite a projeção com o que você tem hoje e um novo mês de início."
                : `${prazo(projecao)}, guardando toda a sobra de cada mês.`
            }
          />
        ) : (
          <Resposta
            titulo={`Com esses valores, você não chega a ${formatarReais(valorObjetivo)} em ${duracao(mesesLimite)}`}
            apoio={`Em ${mesNaFrase(ultima.mesReferencia)}, você teria ${formatarReais(ultima.acumuladoProjetado)}. Diminua as despesas ou aumente a renda para chegar antes.`}
          />
        )}
        <GraficoProjecao resultado={resultado} ocupado={ocupado} aoAjustar={aoAjustar} />
      </section>

      {resultado.mesesSemDespesasLancadas > 0 ? (
        <div className="flex gap-3 rounded-md bg-atencao-suave p-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-atencao" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold">O resultado pode estar otimista</p>
            <p>{explicarMesesSemDespesas(resultado.linhas, comDespesas)}</p>
            <Button variant="outline" className="mt-3 h-auto min-h-11 whitespace-normal bg-card font-semibold" disabled={ocupado} onClick={() => aoEditar(true)}>
              Usar um valor fixo por mês
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-5 min-[1400px]:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 min-[1400px]:order-2">
          <OQueEntra projecao={projecao} />
        </div>
        <MesAMes linhas={resultado.linhas} ocupado={ocupado} aoAjustar={aoAjustar} />
      </div>
    </>
  );
}

function explicarMesesSemDespesas(linhas: LinhaResultadoProjecao[], comDespesas: LinhaResultadoProjecao[]) {
  const ultima = comDespesas[comDespesas.length - 1];
  if (!ultima) {
    return "Não há despesas lançadas nos meses da projeção. A conta supõe que você não gasta nada.";
  }
  // Sem falhas no meio, dá para dizer até quando os lançamentos vão.
  return linhas.indexOf(ultima) === comDespesas.length - 1
    ? `Suas despesas estão lançadas só até ${mesNaFrase(ultima.mesReferencia)}. Depois disso, a conta supõe que você não gasta nada.`
    : "Alguns meses não têm despesas lançadas. Neles, a conta supõe que você não gasta nada.";
}

function Resposta({ titulo, apoio }: { titulo: string; apoio: string }) {
  return (
    <div className="min-w-0">
      <h2 className="max-w-[30ch] text-balance break-words text-[26px] font-bold leading-[33px] tabular-nums sm:text-[34px] sm:leading-[42px]">
        {titulo}
      </h2>
      <p className="mt-1.5 max-w-[70ch] text-sobre-profundo-suave">{apoio}</p>
    </div>
  );
}

function OQueEntra({ projecao }: { projecao: ProjecaoDetalhe }) {
  const { valorObjetivo, valorAcumuladoInicial, rendas, atreladaADespesas, despesaMensalFixa, rendasExtrasMensais } = projecao;
  const mesesAjustados = (projecao.resultadoAtual?.linhas ?? []).filter(
    ({ dividasEditaveis, dividasTotais }) => dividasEditaveis && dividasTotais !== despesaMensalFixa
  ).length;
  const extras = rendasExtrasMensais.filter(({ valor }) => valor > 0);

  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="text-[22px] font-semibold leading-7">O que entra na conta</h2>
      <div className="rounded-xl border bg-card px-4 py-1 md:px-5">
        <dl>
          <Item rotulo="Objetivo">{valorObjetivo > 0 ? formatarReais(valorObjetivo) : "Falta informar"}</Item>
          <Item rotulo="Já guardado">{formatarReais(valorAcumuladoInicial)}</Item>
          {rendas.length > 0 ? (
            rendas.map(({ nome, valorMensal }, posicao) => (
              <Item key={posicao} rotulo={nome || "Renda"}>
                {formatarReais(valorMensal)} por mês
              </Item>
            ))
          ) : (
            <Item rotulo="Renda">Falta informar</Item>
          )}
          <Item rotulo="Despesas">
            {atreladaADespesas ? "As já lançadas" : `${formatarReais(despesaMensalFixa)} por mês`}
            {mesesAjustados > 0 ? (
              <span className="block text-sm font-normal text-muted-foreground">
                {mesesAjustados} {mesesAjustados === 1 ? "mês ajustado" : "meses ajustados"}
              </span>
            ) : null}
          </Item>
          {extras.length > 0 ? (
            <Item rotulo="Renda extra">
              {extras.length === 1
                ? `${formatarReais(extras[0].valor)} em ${mesNaFrase(extras[0].mesReferencia)}`
                : `Em ${extras.length} meses`}
            </Item>
          ) : null}
        </dl>
        <p className="border-t py-3 text-sm text-muted-foreground">
          A projeção supõe que toda a sobra do mês vai para este objetivo.
        </p>
      </div>
    </section>
  );
}

function Item({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t py-3 first:border-t-0">
      <dt className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">{rotulo}</dt>
      <dd className="max-w-[65%] shrink-0 text-right font-semibold tabular-nums">{children}</dd>
    </div>
  );
}
