"use client";

import { useState } from "react";
import { useTheme } from "next-themes";

import { AvisoFlutuante } from "@/components/AvisoFlutuante";
import { conferirNome, LIMITE_NOME } from "@/components/configuracoes/categorias";
import { CampoNome } from "@/components/configuracoes/CampoNome";
import { Segmentos } from "@/components/configuracoes/Segmentos";
import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import { alterarNomeDoUsuario } from "@/services/api/usuario";
import { ApiError } from "@/types/api";

const temas = [
  { valor: "light", nome: "Claro" },
  { valor: "dark", nome: "Escuro" },
  { valor: "system", nome: "Do sistema" },
];

export function SuaConta() {
  const { session, atualizarNome } = useAuth();
  const { theme, setTheme } = useTheme();
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [erroDoNome, setErroDoNome] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const usuario = session?.usuario;

  function abrir() {
    setNome(usuario?.nome ?? "");
    setErroDoNome("");
    setErro("");
    setAberto(true);
  }

  async function salvar() {
    const problema = conferirNome(nome, []);
    setErroDoNome(problema);
    if (problema || !session) {
      return;
    }

    try {
      setErro("");
      setSalvando(true);
      await alterarNomeDoUsuario(session.usuario.id, nome.trim(), session.token);
      atualizarNome(nome.trim());
      setAberto(false);
      setAviso({ texto: "Nome alterado." });
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível alterar o nome. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grid max-w-[720px] grid-cols-1 gap-5">
      <section className="rounded-xl border bg-card px-4 py-5 md:px-6">
        <h2 className="text-[19px] font-semibold leading-[26px]">Seus dados</h2>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
          <Dado rotulo="Nome" valor={usuario?.nome || "Sem nome"} />
          <Button variant="outline" className="h-11 bg-card font-semibold" onClick={abrir}>
            Alterar nome
          </Button>
        </div>
        <div className="border-t pt-4">
          <Dado rotulo="E-mail" valor={usuario?.email ?? ""} />
        </div>
      </section>

      <section className="rounded-xl border bg-card px-4 py-5 md:px-6">
        <h2 className="text-[19px] font-semibold leading-[26px]">Aparência</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p>Tema das telas</p>
          <Segmentos rotulo="Tema" opcoes={temas} valor={theme} aoEscolher={setTheme} className="w-full sm:w-auto" />
        </div>
      </section>

      <PainelFormulario
        aberto={aberto}
        aoMudarAberto={setAberto}
        titulo="Alterar nome"
        descricao="Nome usado na sua conta"
        erro={erro}
        salvando={salvando}
        aoEnviar={salvar}
      >
        <CampoNome
          valor={nome}
          erro={erroDoNome}
          ajuda={`Até ${LIMITE_NOME} caracteres.`}
          autoComplete="name"
          aoMudar={(novo) => {
            setNome(novo);
            setErroDoNome("");
          }}
        />
      </PainelFormulario>
      <AvisoFlutuante aviso={aviso} aoFechar={() => setAviso(null)} />
    </div>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <p className="min-w-0 text-muted-foreground">
      {rotulo}
      <b className="block font-semibold text-foreground [overflow-wrap:anywhere]">{valor}</b>
    </p>
  );
}
