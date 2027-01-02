import { PaginaAcesso } from "@/components/acesso/PaginaAcesso";
import { FormularioLogin } from "@/components/formularios/formularioLogin";

export default function Login() {
  return (
    <PaginaAcesso
      frase="Seu dinheiro hoje e nos próximos meses"
      apoio="Contas, compromissos e planos em um só lugar."
      barras={[
        [38, "aconteceu"],
        [52, "aconteceu"],
        [46, "aconteceu"],
        [60, "aconteceu"],
        [55, "aconteceu"],
        [72, "aconteceu"],
        [66, "hoje"],
        [78, "futuro"],
        [74, "futuro"],
        [86, "futuro"],
        [92, "futuro"],
        [100, "futuro"],
      ]}
    >
      <FormularioLogin />
    </PaginaAcesso>
  );
}
