"use client";

import { ComponentProps, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Control, FieldPath, FieldValues } from "react-hook-form";

import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CampoAcessoProps<T extends FieldValues>
  extends Omit<ComponentProps<typeof Input>, "name" | "value" | "defaultValue" | "onChange"> {
  control: Control<T>;
  name: FieldPath<T>;
  rotulo: string;
  ajuda?: string;
}

/** Campo das telas de entrada. Com `type="password"`, ganha o botão que mostra e oculta a senha. */
export function CampoAcesso<T extends FieldValues>({ control, name, rotulo, ajuda, type, ...entrada }: CampoAcessoProps<T>) {
  const [visivel, setVisivel] = useState(false);
  const senha = type === "password";
  const Icone = visivel ? EyeOff : Eye;
  const acao = `${visivel ? "Ocultar" : "Mostrar"}: ${rotulo.toLowerCase()}`;

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem>
          <FormLabel className="text-[15px]">{rotulo}</FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                {...entrada}
                {...field}
                type={senha && visivel ? "text" : type}
                className={cn("h-12 bg-card text-base", senha && "pr-[52px]", fieldState.error && "border-destructive")}
              />
            </FormControl>
            {senha ? (
              <button
                type="button"
                aria-label={acao}
                title={acao}
                onClick={() => setVisivel(!visivel)}
                className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icone className="h-5 w-5" aria-hidden />
              </button>
            ) : null}
          </div>
          {ajuda && !fieldState.error ? <FormDescription className="text-sm">{ajuda}</FormDescription> : null}
          <FormMessage className="text-sm" />
        </FormItem>
      )}
    />
  );
}
