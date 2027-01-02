import { cn } from "@/lib/utils";
import { LeituraSaudeFinanceira, MfScoreFinanceiro } from "@/types/saude-financeira";

const faixas = [
  { nome: "Muito crítico", inicio: 0, fim: 400 },
  { nome: "Crítico", inicio: 400, fim: 600 },
  { nome: "Atenção", inicio: 600, fim: 700 },
  { nome: "Bom", inicio: 700, fim: 800 },
  { nome: "Muito bom", inicio: 800, fim: 900 },
  { nome: "Excelente", inicio: 900, fim: 1001 },
];

/** A API escreve "Muito Bom". O texto da tela usa maiúscula só no início. */
const emFrase = (texto: string) => texto.charAt(0) + texto.slice(1).toLowerCase();
const pontos = (valor: number) => (valor === 1 ? "1 ponto" : `${valor} pontos`);

function nomeDoMes(ano: number, mes: number, formato: "long" | "short") {
  return new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: formato }).replace(".", "");
}

function descreverVariacao({ variacao, historico }: LeituraSaudeFinanceira) {
  const ultimo = historico[historico.length - 1];

  if (variacao === null || !ultimo) {
    return "";
  }

  const mes = nomeDoMes(ultimo.ano, ultimo.mes, "long");
  return variacao === 0
    ? `Igual a ${mes}.`
    : `${variacao > 0 ? "Subiu" : "Caiu"} ${pontos(Math.abs(variacao))} desde ${mes}.`;
}

export function PainelNota({ score, leitura }: { score: MfScoreFinanceiro; leitura: LeituraSaudeFinanceira }) {
  const { pontuacaoFinal: nota, faixa } = score;
  const classificacao = emFrase(score.classificacao);
  const faltam =
    faixa.proximaClassificacao && faixa.pontosParaProxima
      ? `${faixa.pontosParaProxima === 1 ? "Falta" : "Faltam"} ${pontos(faixa.pontosParaProxima)} para a faixa ${emFrase(faixa.proximaClassificacao)}.`
      : "Você está na faixa mais alta.";
  const meses = [...leitura.historico, { ano: leitura.anoReferencia, mes: leitura.mesReferencia, nota }];

  return (
    <section
      aria-label="Sua nota"
      className="painel-profundo grid items-end gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
    >
      <div className="min-w-0">
        <p className="text-sobre-profundo-suave">Seu MF Score hoje</p>
        <p className="mb-2.5 mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-titulo text-[60px] font-bold leading-[60px] tabular-nums sm:text-[72px] sm:leading-[72px]">
            {nota}
          </span>
          <span className="text-sobre-profundo-suave">de 1000</span>
          <span className="font-titulo text-[22px] font-semibold leading-7">{classificacao}</span>
        </p>
        <p className="text-balance">{[descreverVariacao(leitura), faltam].filter(Boolean).join(" ")}</p>
      </div>

      <div className="min-w-0">
        {meses.length > 1 ? (
          <>
            <p className="text-sm text-sobre-profundo-suave">Últimos {meses.length} meses</p>
            <ol className="mt-3 flex gap-2">
              {meses.map(({ ano, mes, nota: valor }, indice) => (
                <li
                  key={`${ano}-${mes}`}
                  className="grid min-w-0 max-w-[72px] flex-1 gap-1 text-center text-[13px] leading-[18px] text-sobre-profundo-suave"
                >
                  <span className="flex h-[88px] flex-col justify-end gap-1">
                    <span className="font-semibold tabular-nums text-white">{valor}</span>
                    <i
                      className={cn("min-h-[2px] rounded-t", indice === meses.length - 1 ? "bg-sol" : "bg-current")}
                      style={{ height: `${valor * 0.062}px` }}
                    />
                  </span>
                  <span>
                    <span aria-hidden>{emFrase(nomeDoMes(ano, mes, "short").replace(/^./, (letra) => letra.toUpperCase()))}</span>
                    <span className="sr-only">{`${nomeDoMes(ano, mes, "long")} de ${ano}`}</span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-sm text-sobre-profundo-suave">
            O histórico aparece aqui depois que o primeiro mês for encerrado.
          </p>
        )}
      </div>

      <div className="lg:col-span-2">
        <div className="relative flex h-4 gap-[3px]" role="img" aria-label={`Nota ${nota} de 1000, na faixa ${classificacao}`}>
          {faixas.map(({ nome, inicio, fim }) => (
            <i
              key={nome}
              className={cn("rounded-[3px]", nota >= inicio && nota < fim ? "bg-sobre-profundo-suave" : "bg-white/20")}
              style={{ flex: fim - inicio }}
            />
          ))}
          <span
            className="absolute -top-1.5 h-7 w-2 -translate-x-1/2 rounded bg-sol shadow-[0_0_0_3px_hsl(var(--profundo))]"
            style={{ left: `${nota / 10}%` }}
          />
        </div>
        <p aria-hidden className="mt-2 hidden gap-[3px] text-[13px] leading-[18px] text-sobre-profundo-suave xl:flex">
          {faixas.map(({ nome, inicio, fim }) => (
            <span
              key={nome}
              className={cn("min-w-0 whitespace-nowrap", nota >= inicio && nota < fim && "font-semibold text-white")}
              style={{ flex: `${fim - inicio} 0 0` }}
            >
              {nome}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
