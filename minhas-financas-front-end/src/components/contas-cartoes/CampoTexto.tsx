"use client";

import { ComponentProps } from "react";
import { Control, FieldPath, FieldValues } from "react-hook-form";

import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface CampoTextoProps<T extends FieldValues>
  extends Omit<ComponentProps<typeof Input>, "name" | "value" | "defaultValue" | "onChange"> {
  control: Control<T>;
  name: FieldPath<T>;
  rotulo: string;
  ajuda?: string;
}

export function CampoTexto<T extends FieldValues>({ control, name, rotulo, ajuda, ...entrada }: CampoTextoProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{rotulo}</FormLabel>
          <FormControl>
            <Input {...entrada} {...field} />
          </FormControl>
          {ajuda ? <FormDescription>{ajuda}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
