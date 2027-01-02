"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AvisoAcesso, ConteudoAviso } from "@/components/acesso/AvisoAcesso";
import { CampoAcesso } from "@/components/acesso/CampoAcesso";
import { guardarContaCriada } from "@/components/acesso/conta-criada";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/types/api";

// Os limites de 20 caracteres são os mesmos da API, que recusa o cadastro sem dizer qual campo passou.
const esquema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(1, "Digite o seu nome.")
      .min(2, "O nome precisa ter pelo menos 2 letras.")
      .max(20, "Use até 20 caracteres. Pode ser só o primeiro nome."),
    email: z
      .string()
      .trim()
      .min(1, "Digite o seu e-mail.")
      .email("Confira o e-mail. Ele precisa ter @ e um domínio, como nome@exemplo.com."),
    senha: z
      .string()
      .min(1, "Crie uma senha.")
      .min(6, "A senha precisa ter pelo menos 6 caracteres.")
      .max(20, "A senha pode ter até 20 caracteres."),
    confirmacaoSenha: z.string().min(1, "Repita a senha."),
  })
  .refine(({ senha, confirmacaoSenha }) => !confirmacaoSenha || senha === confirmacaoSenha, {
    message: "As senhas estão diferentes. Digite a mesma nos dois campos.",
    path: ["confirmacaoSenha"],
  });

type DadosCadastro = z.infer<typeof esquema>;

function explicarFalha(erro: unknown): ConteudoAviso {
  if (erro instanceof ApiError && erro.status === 400) {
    return {
      tipo: "erro",
      titulo: "Não foi possível criar a conta",
      texto: "Confira os dados. Se você já tem conta com este e-mail, entre com ela.",
    };
  }

  return { tipo: "erro", titulo: "Não foi possível criar a conta agora", texto: "O sistema não respondeu. Confira a conexão e tente de novo." };
}

export function FormularioCadastro() {
  const { registerUser } = useAuth();
  const router = useRouter();
  const [falha, setFalha] = useState<ConteudoAviso | null>(null);
  const [criada, setCriada] = useState(false);
  const form = useForm<DadosCadastro>({
    resolver: zodResolver(esquema),
    defaultValues: { nome: "", email: "", senha: "", confirmacaoSenha: "" },
  });
  const criando = form.formState.isSubmitting || criada;

  async function criar(dados: DadosCadastro) {
    setFalha(null);

    try {
      await registerUser(dados);
      guardarContaCriada(dados.email);
      setCriada(true);
      router.push("/");
    } catch (erro) {
      setFalha(explicarFalha(erro));
    }
  }

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(criar)} className="grid gap-5">
        <h1 className="font-titulo text-[32px] font-bold leading-9">Criar conta</h1>
        {falha ? <AvisoAcesso {...falha} /> : null}
        <CampoAcesso control={form.control} name="nome" rotulo="Nome" autoComplete="given-name" />
        <CampoAcesso control={form.control} name="email" rotulo="E-mail" type="email" autoComplete="username" />
        <CampoAcesso control={form.control} name="senha" rotulo="Senha" ajuda="De 6 a 20 caracteres." type="password" autoComplete="new-password" />
        <CampoAcesso control={form.control} name="confirmacaoSenha" rotulo="Repita a senha" type="password" autoComplete="new-password" />
        <Button type="submit" className="h-12 w-full text-base font-semibold" disabled={criando}>
          {criando ? "Criando a conta…" : "Criar conta"}
        </Button>
        <p className="border-t pt-5 text-muted-foreground">
          Já tem conta?{" "}
          <Link href="/" className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-[3px]">
            Entrar
          </Link>
        </p>
      </form>
    </Form>
  );
}
