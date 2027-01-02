"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BrainCircuit,
  ChartPie,
  ChevronDown,
  CreditCard,
  Files,
  Gauge,
  GitBranch,
  Goal,
  Handshake,
  HeartPulse,
  Landmark,
  LayoutDashboard,
  List,
  LucideIcon,
  Map,
  Settings,
  TrendingUp,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface ItemMenu {
  titulo: string;
  href: string;
  icone: LucideIcon;
  subitens?: { titulo: string; href: string }[];
}

const grupos: { titulo?: string; itens: ItemMenu[] }[] = [
  {
    itens: [
      { titulo: "Dashboard", href: "/dashboard", icone: LayoutDashboard },
      { titulo: "Saúde financeira", href: "/saude-financeira", icone: HeartPulse },
      { titulo: "Assistente financeiro", href: "/assistente-financeiro", icone: BrainCircuit },
    ],
  },
  {
    titulo: "Dia a dia",
    itens: [
      { titulo: "Lançamentos", href: "/lancamentos", icone: List },
      { titulo: "Contas e cartões", href: "/contas-e-cartoes", icone: CreditCard },
      { titulo: "Fluxo de caixa", href: "/fluxo-de-caixa-simples", icone: ArrowLeftRight },
      { titulo: "Orçamento", href: "/orcamento", icone: ChartPie },
    ],
  },
  {
    titulo: "Futuro",
    itens: [
      { titulo: "Projeções", href: "/projecao", icone: TrendingUp },
      { titulo: "Simulações", href: "/simulacoes-financeiras", icone: GitBranch },
      { titulo: "Metas", href: "/metas", icone: Goal },
      { titulo: "Compromissos financeiros", href: "/compromissos-financeiros", icone: Handshake },
    ],
  },
  {
    titulo: "Patrimônio e perfil",
    itens: [
      { titulo: "Patrimônio", href: "/patrimonio", icone: Landmark },
      { titulo: "Perfil financeiro", href: "/perfil-financeiro", icone: User },
      { titulo: "Plano estratégico", href: "/plano-estrategico-financeiro", icone: Map },
    ],
  },
  {
    titulo: "Mais",
    itens: [
      {
        titulo: "Relatórios",
        href: "/relatorios",
        icone: Files,
        subitens: [
          { titulo: "Patrimonial", href: "/relatorios/relatorio-patrimonial" },
          { titulo: "Anual", href: "/relatorios/relatorio-anual" },
          { titulo: "Por categoria", href: "/relatorios/relatorio-por-categoria" },
          { titulo: "Saldos e investimentos", href: "/relatorios/relatorio-saldo-investimento-despesa" },
        ],
      },
      { titulo: "Laboratório do MF Score", href: "/mf-score-laboratorio", icone: Gauge },
      { titulo: "Configurações", href: "/configuracoes", icone: Settings },
    ],
  },
];

/** Nome da página no menu, também para endereços internos dela, como o detalhe de uma projeção. */
export function tituloDaRota(caminho: string) {
  return grupos
    .flatMap(({ itens }) => itens.flatMap((item) => item.subitens ?? [item]))
    .find(({ href }) => caminho === href || caminho.startsWith(`${href}/`))?.titulo;
}

export const estiloItemMenu =
  "flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[15px] font-medium leading-5 outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring";

const estiloItemAtual = "bg-white font-semibold text-[#07343c] hover:bg-white";

export function MenuNavegacao({ aoNavegar }: { aoNavegar?: () => void }) {
  const caminho = usePathname() ?? "";
  const estaEm = (href: string) => caminho === href || caminho.startsWith(`${href}/`);

  function renderizarLink(titulo: string, href: string, Icone?: LucideIcon) {
    const atual = estaEm(href);

    return (
      <Link
        key={href}
        href={href}
        onClick={aoNavegar}
        aria-current={atual ? "page" : undefined}
        className={cn(estiloItemMenu, !Icone && "pl-11", atual && estiloItemAtual)}
      >
        {Icone ? <Icone className="h-5 w-5 flex-none" aria-hidden /> : null}
        {titulo}
      </Link>
    );
  }

  return (
    <nav aria-label="Principal">
      {grupos.map((grupo) => (
        <div key={grupo.titulo ?? "inicio"}>
          {grupo.titulo ? (
            <p className="px-3 pb-1 pt-3.5 text-[13px] leading-[18px] text-sobre-profundo-suave">
              {grupo.titulo}
            </p>
          ) : null}
          {grupo.itens.map((item) =>
            item.subitens ? (
              <details key={item.href} className="group" open={estaEm(item.href) || undefined}>
                <summary className={cn(estiloItemMenu, "list-none [&::-webkit-details-marker]:hidden")}>
                  <item.icone className="h-5 w-5 flex-none" aria-hidden />
                  <span className="flex-1">{item.titulo}</span>
                  <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden />
                </summary>
                {item.subitens.map((subitem) => renderizarLink(subitem.titulo, subitem.href))}
              </details>
            ) : (
              renderizarLink(item.titulo, item.href, item.icone)
            )
          )}
        </div>
      ))}
    </nav>
  );
}
