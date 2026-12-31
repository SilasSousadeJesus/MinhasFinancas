# Bootstrap do contexto do projeto

Use este comando como prompt quando uma IA conhecer o Minhas Finanças pela primeira vez, ao receber um pedido de inicialização ou mapeamento, ou quando o mapa estiver materialmente desatualizado.

## Objetivo

Construir ou atualizar o contexto operacional mínimo para trabalhar com segurança, combinando evidências do repositório com as informações de produto fornecidas pelo usuário.

## Instrução para a IA

1. Leia [AGENTS.md](../../AGENTS.md), o [contrato](../EXECUTION-CONTRACT.md), o [brief](../PROJECT-BRIEF.md) e o [mapa](../MAP.md). Leia as [preferências locais](../local/README.md) por último na leitura de entrada. Se essa sequência já foi percorrida na tarefa, prossiga a partir das fontes lidas.
2. Inspecione em modo leitura pontos de entrada, manifestos, configurações sem segredos, código, testes, documentação e CI, se existir. Confira a branch e preserve alterações locais. Não abra, imprima ou copie segredos.
3. Identifique caminhos e evidências para módulos e responsabilidades, tecnologias, comandos de execução e validação, fluxos, dados, integrações, fronteiras de segurança, dívidas e configurações legadas.
4. Compare o levantamento com o brief. Trate as informações do usuário sobre negócio e prioridades como fonte primária. Consulte o [contexto técnico](../../AI_CONTEXT.md) para retomada e os [guias](../knowledge/README.md) para fontes especializadas.
5. Apresente quatro seções antes de escrever. Use **Evidências**, **Hipóteses**, **Lacunas para o usuário** e **Plano de preenchimento**. No plano, informe escopo, arquivos, validação e riscos relevantes.
6. Aguarde aprovação explícita conforme o [gatilho de escrita](../EXECUTION-CONTRACT.md). Uma autorização expressa no próprio pedido para executar o escopo após o plano atende ao gatilho dentro desse escopo.
7. Preencha [MAP.md](../MAP.md) com fatos rastreáveis. Crie ou atualize guias apenas para temas recorrentes ou de risco. Mantenha `PENDENTE` onde faltar evidência ou resposta.
8. Para atualização relevante, use `.sdd/features/<AAAA-MM-DD>-<slug>/` e os templates de [plano](../features/template/PLAN.md) e [registro](../features/template/RECORD.md). Registre o plano antes da implementação e, depois, o que foi confirmado, validado e deixou lacunas.

## Perguntas quando faltarem dados

- Qual resultado de negócio define sucesso neste momento?
- Quais dados são sensíveis e quais ações exigem autorização humana?
- Quais ambientes existem e qual pode ser alterado nesta demanda?
- Qual comando representa a validação mínima confiável?
- Há regras de domínio, integrações ou prazos que não aparecem no repositório?

## Resultado esperado

Uma nova sessão consegue localizar módulos, fontes e validações e identificar as decisões que ainda exigem confirmação. O usuário pode corrigir ou complementar a intenção do produto no brief.
