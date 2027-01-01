"use client";

import { useState } from "react";
import { LogOut, Menu } from "lucide-react";

import { BotaoTrocaTema } from "@/components/BotaoTrocaTema/BotaoTrocaTema";
import { MenuNavegacao, estiloItemMenu } from "@/components/NavegacaoMenu/MenuNavegacao";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/providers/auth-provider";

function ConteudoMenu({ aoNavegar }: { aoNavegar?: () => void }) {
  const { logout } = useAuth();

  return (
    <>
      <MenuNavegacao aoNavegar={aoNavegar} />
      <p className="px-3 pb-1 pt-3.5 text-[13px] leading-[18px] text-sobre-profundo-suave">Sua conta</p>
      <BotaoTrocaTema />
      <button type="button" className={estiloItemMenu} onClick={logout}>
        <LogOut className="h-5 w-5 flex-none" aria-hidden />
        Sair
      </button>
    </>
  );
}

export function Sidebar() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between bg-profundo px-4 py-2 text-sobre-profundo [--ring:var(--sol)] lg:hidden">
        <span className="font-titulo text-xl font-bold">Minhas Finanças</span>
        <Sheet open={aberto} onOpenChange={setAberto}>
          <SheetTrigger
            aria-label="Abrir o menu"
            className="grid h-11 w-11 place-items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="w-[min(320px,88vw)] overflow-y-auto border-0 bg-profundo px-3 py-5 text-sobre-profundo [--ring:var(--sol)]"
          >
            <SheetTitle className="px-3 pb-4 text-xl font-bold text-sobre-profundo">Minhas Finanças</SheetTitle>
            <ConteudoMenu aoNavegar={() => setAberto(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <aside className="sticky top-0 hidden h-screen w-[264px] flex-none overflow-y-auto bg-profundo px-3 py-5 text-sobre-profundo [--ring:var(--sol)] lg:block">
        <p className="px-3 pb-4 font-titulo text-xl font-bold">Minhas Finanças</p>
        <ConteudoMenu />
      </aside>
    </>
  );
}
