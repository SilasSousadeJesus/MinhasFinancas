"use client";

import { EllipsisVertical, Pencil, Plus, Trash2 } from "lucide-react";

import { contarLancamentos, emOrdem } from "@/components/configuracoes/categorias";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { CategoriaComUso, SubCategoriaComUso } from "@/types/categories";

const estiloItem = "min-h-11 gap-3 px-3 text-[15px] [&>svg]:h-[18px] [&>svg]:w-[18px]";
const estiloSubCategoria =
  "inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3.5 text-[15px] outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60";

interface LinhaCategoriaProps {
  categoria: CategoriaComUso;
  ocupado: boolean;
  aoEditar: () => void;
  aoExcluir: () => void;
  aoCriarSubCategoria: () => void;
  aoEditarSubCategoria: (subCategoria: SubCategoriaComUso) => void;
}

export function LinhaCategoria({ categoria, ocupado, aoEditar, aoExcluir, aoCriarSubCategoria, aoEditarSubCategoria }: LinhaCategoriaProps) {
  const { nomeCategoria, quantidadeLancamentos, subCategorias } = categoria;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 gap-y-2 border-t py-3.5 pl-4 pr-2 first:border-t-0 md:grid-cols-[200px_minmax(0,1fr)_auto] md:pl-6 md:pr-3">
      <div className="min-w-0 pt-1">
        <h2 className="break-words text-[17px] font-semibold leading-6">{nomeCategoria}</h2>
        <p className="text-sm text-muted-foreground">{contarLancamentos(quantidadeLancamentos)}</p>
      </div>
      <ul aria-label={`Subcategorias de ${nomeCategoria}`} className="col-span-2 row-start-2 flex min-w-0 flex-wrap gap-2 pr-2 md:col-span-1 md:col-start-2 md:row-start-1">
        {emOrdem(subCategorias, (item) => item.nomeSubCategoria).map((item) => (
          <li key={item.id} className="min-w-0">
            <button
              type="button"
              aria-label={`Editar ${item.nomeSubCategoria}`}
              disabled={ocupado}
              onClick={() => aoEditarSubCategoria(item)}
              className={cn(estiloSubCategoria, "bg-muted")}
            >
              <span className="min-w-0 truncate">{item.nomeSubCategoria}</span>
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            aria-label={`Nova subcategoria em ${nomeCategoria}`}
            disabled={ocupado}
            onClick={aoCriarSubCategoria}
            className={cn(estiloSubCategoria, "border-dashed border-linha-forte font-semibold text-primary")}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Subcategoria
          </button>
        </li>
      </ul>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Mais ações de ${nomeCategoria}`} disabled={ocupado}>
            <EllipsisVertical className="h-5 w-5" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem className={estiloItem} onSelect={aoEditar}>
            <Pencil aria-hidden />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem className={cn(estiloItem, "text-destructive focus:text-destructive")} onSelect={aoExcluir}>
            <Trash2 aria-hidden />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
