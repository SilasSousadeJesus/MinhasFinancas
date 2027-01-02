"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CampoTexto } from "@/components/contas-cartoes/CampoTexto";
import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/types/api";
import { CartaoItem, CartaoPayload, ContaItem, TIPO_CARTAO } from "@/types/contas-cartoes";

const SEM_CONTA = "sem-conta";
const CREDITO = String(TIPO_CARTAO.credito);
const DEBITO = String(TIPO_CARTAO.debito);

const esquema = z
  .object({
    nomeCartao: z.string().trim().min(2, "Informe o nome do cartão.").max(20, "Use até 20 caracteres."),
    instituicao: z.string().trim().min(2, "Informe a instituição."),
    tipo: z.string(),
    bandeira: z.string().trim().min(2, "Informe a bandeira."),
    ultimos4Digitos: z.string().regex(/^\d{4}$/, "Informe os 4 dígitos."),
    diaFechamento: z.string().trim(),
    diaVencimento: z.string().trim(),
    contaPagamentoId: z.string(),
    descricao: z.string(),
  })
  .superRefine((valores, contexto) => {
    if (valores.tipo !== CREDITO) {
      return;
    }

    for (const campo of ["diaFechamento", "diaVencimento"] as const) {
      if (!/^(0?[1-9]|[12]\d|3[01])$/.test(valores[campo])) {
        contexto.addIssue({ code: z.ZodIssueCode.custom, path: [campo], message: "Informe um dia de 1 a 31." });
      }
    }
  });

interface CartaoModalProps {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  cartao: CartaoItem | null;
  contas: ContaItem[];
  aoSalvar: (payload: CartaoPayload) => Promise<void>;
}

export function CartaoModal({ aberto, aoMudarAberto, cartao, contas, aoSalvar }: CartaoModalProps) {
  const [erro, setErro] = useState("");
  const form = useForm<z.infer<typeof esquema>>({ resolver: zodResolver(esquema), defaultValues: valoresIniciais(null) });
  const credito = form.watch("tipo") === CREDITO;

  useEffect(() => {
    if (aberto) {
      form.reset(valoresIniciais(cartao));
      setErro("");
    }
  }, [aberto, cartao, form]);

  const enviar = form.handleSubmit(async (valores) => {
    try {
      setErro("");
      await aoSalvar({
        ...valores,
        tipo: Number(valores.tipo),
        diaFechamento: credito ? valores.diaFechamento : "",
        diaVencimento: credito ? valores.diaVencimento : "",
        contaPagamentoId: valores.contaPagamentoId === SEM_CONTA ? null : valores.contaPagamentoId,
        // Campos antigos que não aparecem mais na tela, mas continuam guardados.
        saldo: cartao?.saldo ?? 0,
        contaPadraoPagamento: cartao?.contaPadraoPagamento ?? "",
      });
      aoMudarAberto(false);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o cartão. Tente de novo.");
    }
  });

  return (
    <Form {...form}>
      <PainelFormulario
        aberto={aberto}
        aoMudarAberto={aoMudarAberto}
        titulo={cartao ? `Editar ${cartao.nomeCartao}` : "Novo cartão"}
        descricao="Dados do cartão"
        erro={erro}
        salvando={form.formState.isSubmitting}
        aoEnviar={enviar}
      >
        <FormField
          control={form.control}
          name="tipo"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={field.onChange}
              aria-label="Tipo do cartão"
              className="grid-cols-2 gap-3"
            >
              {[
                { valor: CREDITO, nome: "Crédito" },
                { valor: DEBITO, nome: "Débito" },
              ].map(({ valor, nome }) => (
                <Label
                  key={valor}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input px-3 text-[15px] has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
                >
                  <RadioGroupItem value={valor} />
                  {nome}
                </Label>
              ))}
            </RadioGroup>
          )}
        />
        <CampoTexto control={form.control} name="nomeCartao" rotulo="Nome do cartão" maxLength={20} />
        <div className="grid grid-cols-2 items-start gap-3">
          <CampoTexto control={form.control} name="instituicao" rotulo="Instituição" />
          <CampoTexto control={form.control} name="bandeira" rotulo="Bandeira" />
        </div>
        <CampoTexto
          control={form.control}
          name="ultimos4Digitos"
          rotulo="Últimos 4 dígitos"
          ajuda="Nunca informe o número completo."
          inputMode="numeric"
          maxLength={4}
        />
        {credito ? (
          <div className="grid grid-cols-2 items-start gap-3">
            <CampoTexto control={form.control} name="diaFechamento" rotulo="Dia de fechamento" inputMode="numeric" maxLength={2} />
            <CampoTexto control={form.control} name="diaVencimento" rotulo="Dia de vencimento" inputMode="numeric" maxLength={2} />
          </div>
        ) : null}
        <FormField
          control={form.control}
          name="contaPagamentoId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Conta que paga, se quiser</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={SEM_CONTA}>Sem conta</SelectItem>
                  {contas.map((conta) => (
                    <SelectItem key={conta.id} value={conta.id}>
                      {conta.nomeConta}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                {credito ? "Se escolher uma, ela já vem marcada ao pagar a fatura." : "Serve só para você saber de onde sai o dinheiro."}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <CampoTexto control={form.control} name="descricao" rotulo="Observação, se quiser" />
      </PainelFormulario>
    </Form>
  );
}

function valoresIniciais(cartao: CartaoItem | null) {
  return {
    nomeCartao: cartao?.nomeCartao ?? "",
    instituicao: cartao?.instituicao ?? "",
    tipo: String(cartao?.tipo ?? TIPO_CARTAO.credito),
    bandeira: cartao?.bandeira ?? "",
    ultimos4Digitos: cartao?.ultimos4Digitos ?? "",
    diaFechamento: cartao?.diaFechamento ?? "",
    diaVencimento: cartao?.diaVencimento ?? "",
    contaPagamentoId: cartao?.contaPagamentoId ?? SEM_CONTA,
    descricao: cartao?.descricao ?? "",
  };
}
