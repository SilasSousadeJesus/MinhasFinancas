"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CampoTexto } from "@/components/contas-cartoes/CampoTexto";
import { PainelFormulario } from "@/components/contas-cartoes/PainelFormulario";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/types/api";
import { ContaItem, ContaPayload } from "@/types/contas-cartoes";

export const tiposDeConta = ["Conta corrente", "Poupança", "Investimento"];

const esquema = z.object({
  nomeConta: z.string().trim().min(2, "Informe o nome da conta.").max(20, "Use até 20 caracteres."),
  instituicao: z.string().trim().min(2, "Informe a instituição.").max(20, "Use até 20 caracteres."),
  tipo: z.string(),
  saldo: z.coerce.number({ message: "Informe um valor." }),
  saldoInvestimento: z.coerce.number({ message: "Informe um valor." }),
  descricao: z.string(),
});

interface ContaModalProps {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  conta: ContaItem | null;
  aoSalvar: (payload: ContaPayload) => Promise<void>;
}

export function ContaModal({ aberto, aoMudarAberto, conta, aoSalvar }: ContaModalProps) {
  const [erro, setErro] = useState("");
  const form = useForm<z.infer<typeof esquema>>({ resolver: zodResolver(esquema), defaultValues: valoresIniciais(null) });

  useEffect(() => {
    if (aberto) {
      form.reset(valoresIniciais(conta));
      setErro("");
    }
  }, [aberto, conta, form]);

  const enviar = form.handleSubmit(async (valores) => {
    try {
      setErro("");
      await aoSalvar({ ...valores, tipo: Number(valores.tipo) });
      aoMudarAberto(false);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar a conta. Tente de novo.");
    }
  });

  return (
    <Form {...form}>
      <PainelFormulario
        aberto={aberto}
        aoMudarAberto={aoMudarAberto}
        titulo={conta ? `Editar ${conta.nomeConta}` : "Nova conta"}
        descricao="Dados da conta"
        erro={erro}
        salvando={form.formState.isSubmitting}
        aoEnviar={enviar}
      >
        <CampoTexto control={form.control} name="nomeConta" rotulo="Nome da conta" maxLength={20} />
        <CampoTexto control={form.control} name="instituicao" rotulo="Instituição" maxLength={20} />
        <FormField
          control={form.control}
          name="tipo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {tiposDeConta.map((nome, tipo) => (
                    <SelectItem key={nome} value={String(tipo)}>
                      {nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 items-start gap-3">
          <CampoTexto control={form.control} name="saldo" rotulo="Saldo hoje (R$)" type="number" step="0.01" inputMode="decimal" />
          <CampoTexto
            control={form.control}
            name="saldoInvestimento"
            rotulo="Investido (R$)"
            type="number"
            step="0.01"
            inputMode="decimal"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Pagamentos e recebimentos mudam o saldo sozinhos. Corrija aqui só se ele estiver diferente do banco.
        </p>
        <CampoTexto control={form.control} name="descricao" rotulo="Observação, se quiser" />
      </PainelFormulario>
    </Form>
  );
}

function valoresIniciais(conta: ContaItem | null) {
  return {
    nomeConta: conta?.nomeConta ?? "",
    instituicao: conta?.instituicao ?? "",
    tipo: String(conta?.tipo ?? 0),
    saldo: conta?.saldo ?? 0,
    saldoInvestimento: conta?.saldoInvestimento ?? 0,
    descricao: conta?.descricao ?? "",
  };
}
