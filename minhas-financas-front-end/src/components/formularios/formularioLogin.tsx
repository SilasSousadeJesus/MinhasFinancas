"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AvisoAcesso, ConteudoAviso } from "@/components/acesso/AvisoAcesso";
import { CampoAcesso } from "@/components/acesso/CampoAcesso";
import { retirarContaCriada } from "@/components/acesso/conta-criada";
import { tituloDaRota } from "@/components/NavegacaoMenu/MenuNavegacao";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/types/api";

const esquema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Digite o seu e-mail.")
    .email("Confira o e-mail. Ele precisa ter @ e um domínio, como nome@exemplo.com."),
  senha: z.string().min(1, "Digite a sua senha."),
});

type DadosLogin = z.infer<typeof esquema>;

function lerDestino() {
  return new URLSearchParams(window.location.search).get("next") || "/dashboard";
}

function explicarFalha(erro: unknown): ConteudoAviso {
  const status = erro instanceof ApiError ? erro.status : 0;

  if (status === 429) {
    return { tipo: "erro", titulo: "Muitas tentativas seguidas", texto: "Por segurança, espere 5 minutos antes de tentar de novo." };
  }

  // O mesmo texto para e-mail sem conta e senha errada, para não revelar quem tem conta.
  if ([400, 401, 404].includes(status)) {
    return { tipo: "erro", titulo: "E-mail ou senha incorretos", texto: "Confira os dois e tente de novo." };
  }

  return { tipo: "erro", titulo: "Não foi possível entrar agora", texto: "O sistema não respondeu. Confira a conexão e tente de novo." };
}

export function FormularioLogin() {
  const { loginWithCredentials, isAuthenticated } = useAuth();
  const router = useRouter();
  const [aviso, setAviso] = useState<ConteudoAviso | null>(null);
  const form = useForm<DadosLogin>({ resolver: zodResolver(esquema), defaultValues: { email: "", senha: "" } });
  const entrando = form.formState.isSubmitting || isAuthenticated;
  const { setValue } = form;

  useEffect(() => {
    const email = retirarContaCriada();

    if (email) {
      setValue("email", email);
      setAviso({ tipo: "sucesso", titulo: "Conta criada", texto: "Agora entre com o e-mail e a senha que você cadastrou." });
      return;
    }

    const destino = lerDestino();
    const pagina = tituloDaRota(destino);

    if (pagina && destino !== "/dashboard") {
      setAviso({ tipo: "informacao", titulo: `Entre para continuar em ${pagina}`, texto: "Você volta direto para a página que tentou abrir." });
    }
  }, [setValue]);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(lerDestino());
    }
  }, [isAuthenticated, router]);

  async function entrar(dados: DadosLogin) {
    setAviso(null);

    try {
      await loginWithCredentials(dados);
    } catch (erro) {
      setAviso(explicarFalha(erro));
    }
  }

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(entrar)} className="grid gap-5">
        <h1 className="font-titulo text-[32px] font-bold leading-9">Entrar</h1>
        {aviso ? <AvisoAcesso {...aviso} /> : null}
        <CampoAcesso control={form.control} name="email" rotulo="E-mail" type="email" autoComplete="username" />
        <CampoAcesso control={form.control} name="senha" rotulo="Senha" type="password" autoComplete="current-password" />
        <Button type="submit" className="h-12 w-full text-base font-semibold" disabled={entrando}>
          {entrando ? "Entrando…" : "Entrar"}
        </Button>
        <p className="border-t pt-5 text-muted-foreground">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-[3px]">
            Criar conta
          </Link>
        </p>
      </form>
    </Form>
  );
}
