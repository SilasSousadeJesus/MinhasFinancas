"use client";

import { CategoriasManager } from "@/components/configuracoes/CategoriasManager";
import { SuaConta } from "@/components/configuracoes/SuaConta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const estiloAba =
  "h-12 rounded-none border-b-[3px] border-transparent px-0 text-base font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";

export function ConfiguracoesManager() {
  return (
    <main className="min-w-0 flex-1 px-4 py-5 md:p-8">
      <Tabs defaultValue="categorias" className="mx-auto max-w-[1180px]">
        <h1 className="flex min-h-11 items-center text-[32px] font-bold leading-9">Configurações</h1>
        <TabsList className="mt-2 flex h-auto justify-start gap-6 rounded-none border-b bg-transparent p-0">
          <TabsTrigger value="categorias" className={estiloAba}>
            Categorias
          </TabsTrigger>
          <TabsTrigger value="conta" className={estiloAba}>
            Sua conta
          </TabsTrigger>
        </TabsList>
        <TabsContent value="categorias" className="mt-5">
          <CategoriasManager />
        </TabsContent>
        <TabsContent value="conta" className="mt-5">
          <SuaConta />
        </TabsContent>
      </Tabs>
    </main>
  );
}
