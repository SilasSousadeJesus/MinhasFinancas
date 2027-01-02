"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  ConsultaLancamentos,
  FiltrosLancamentos,
  Opcao,
  opcoesSituacao,
  opcoesTipo,
  periodos,
  TODOS,
} from "@/components/lancamentos/filtros";

interface PainelFiltrosProps {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  consulta: ConsultaLancamentos;
  categorias: Opcao[];
  contas: Opcao[];
  cartoes: Opcao[];
  textoVer: string;
  aoMudarFiltros: (mudanca: Partial<FiltrosLancamentos>) => void;
  aoOrdenar: (ordem: Pick<ConsultaLancamentos, "ordenarPor" | "direcao">) => void;
  aoLimpar: () => void;
}

const opcoesOrdem: Opcao[] = [
  { valor: "data-asc", nome: "Vencimento, do mais antigo" },
  { valor: "data-desc", nome: "Vencimento, do mais recente" },
  { valor: "valor-desc", nome: "Maior valor" },
  { valor: "valor-asc", nome: "Menor valor" },
];

export function PainelFiltros({
  aberto,
  aoMudarAberto,
  consulta,
  categorias,
  contas,
  cartoes,
  textoVer,
  aoMudarFiltros,
  aoOrdenar,
  aoLimpar,
}: PainelFiltrosProps) {
  const { filtros } = consulta;

  return (
    <Sheet open={aberto} onOpenChange={aoMudarAberto}>
      <SheetContent className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-[420px] [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-11 [&>button]:w-11 [&>button]:place-items-center">
        <SheetHeader className="border-b px-5 py-5 text-left">
          <SheetTitle className="text-[22px] leading-7">Filtros</SheetTitle>
          <SheetDescription className="sr-only">A lista muda assim que você escolhe um filtro.</SheetDescription>
        </SheetHeader>

        <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5">
          <Escolha
            id="filtro-tipo"
            rotulo="Tipo"
            todos="Todos os tipos"
            valor={filtros.tipo}
            grupos={[{ opcoes: opcoesTipo }]}
            aoMudar={(tipo) => aoMudarFiltros({ tipo })}
          />
          <Escolha
            id="filtro-situacao"
            rotulo="Situação"
            todos="Todas as situações"
            valor={filtros.situacao}
            grupos={[{ opcoes: opcoesSituacao }]}
            aoMudar={(situacao) => aoMudarFiltros({ situacao })}
          />
          <Escolha
            id="filtro-categoria"
            rotulo="Categoria"
            todos="Todas as categorias"
            valor={filtros.categoriaId}
            grupos={[{ opcoes: categorias }]}
            aoMudar={(categoriaId) => aoMudarFiltros({ categoriaId })}
          />
          <Escolha
            id="filtro-origem"
            rotulo="Conta ou cartão"
            todos="Todas as contas e cartões"
            valor={filtros.origem}
            grupos={[
              { nome: "Contas", opcoes: contas },
              { nome: "Cartões", opcoes: cartoes },
            ]}
            aoMudar={(origem) => aoMudarFiltros({ origem })}
          />

          {periodos.map(({ de, ate, titulo }) => (
            <fieldset key={de} className="grid grid-cols-2 gap-2">
              <legend className="mb-2 text-sm font-semibold">{titulo}</legend>
              {[
                { campo: de, rotulo: "De" },
                { campo: ate, rotulo: "Até" },
              ].map(({ campo, rotulo }) => (
                <div key={campo} className="grid min-w-0 gap-1">
                  <Label htmlFor={`filtro-${campo}`} className="font-normal text-muted-foreground">
                    {rotulo}
                  </Label>
                  <Input
                    id={`filtro-${campo}`}
                    type="date"
                    className="h-11"
                    value={filtros[campo]}
                    onChange={(evento) => aoMudarFiltros({ [campo]: evento.target.value })}
                  />
                </div>
              ))}
            </fieldset>
          ))}

          <Escolha
            id="filtro-ordem"
            rotulo="Ordenar por"
            valor={`${consulta.ordenarPor}-${consulta.direcao}`}
            grupos={[{ opcoes: opcoesOrdem }]}
            aoMudar={(ordem) => {
              const [ordenarPor, direcao] = ordem.split("-");
              aoOrdenar({ ordenarPor, direcao } as Pick<ConsultaLancamentos, "ordenarPor" | "direcao">);
            }}
          />
        </div>

        <div className="flex gap-3 border-t px-5 py-4">
          <Button variant="ghost" className="h-11 font-semibold text-primary" onClick={aoLimpar}>
            Limpar
          </Button>
          <Button className="h-11 flex-1 font-semibold" onClick={() => aoMudarAberto(false)}>
            {textoVer}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface EscolhaProps {
  id: string;
  rotulo: string;
  todos?: string;
  valor: string;
  grupos: { nome?: string; opcoes: Opcao[] }[];
  aoMudar: (valor: string) => void;
}

function Escolha({ id, rotulo, todos, valor, grupos, aoMudar }: EscolhaProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="font-semibold">
        {rotulo}
      </Label>
      <Select value={valor} onValueChange={aoMudar}>
        <SelectTrigger id={id} className="h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {todos ? <SelectItem value={TODOS}>{todos}</SelectItem> : null}
          {grupos
            .filter(({ opcoes }) => opcoes.length > 0)
            .map(({ nome, opcoes }) => (
              <SelectGroup key={nome ?? id}>
                {nome ? <SelectLabel>{nome}</SelectLabel> : null}
                {opcoes.map((opcao) => (
                  <SelectItem key={opcao.valor} value={opcao.valor}>
                    {opcao.nome}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
        </SelectContent>
      </Select>
    </div>
  );
}
