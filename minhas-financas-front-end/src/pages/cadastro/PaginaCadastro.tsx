import { PaginaAcesso } from "@/components/acesso/PaginaAcesso";
import { FormularioCadastro } from "@/components/formularios/formularioCadastro";

// Quem cria a conta ainda não tem histórico: a primeira barra é hoje e as outras são o que vem.
export default function PaginaCadastro() {
  return (
    <PaginaAcesso
      frase="Comece hoje e veja os próximos meses"
      apoio="Sua conta já vem com categorias prontas para você registrar o que entra e o que sai."
      barras={[
        [24, "hoje"],
        [30, "futuro"],
        [36, "futuro"],
        [34, "futuro"],
        [45, "futuro"],
        [52, "futuro"],
        [58, "futuro"],
        [66, "futuro"],
        [72, "futuro"],
        [82, "futuro"],
        [90, "futuro"],
        [100, "futuro"],
      ]}
    >
      <FormularioCadastro />
    </PaginaAcesso>
  );
}
