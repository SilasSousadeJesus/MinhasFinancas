# implantação-sdd — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| Entrada SDD | A leitura de entrada, a classificação dos pedidos e o gatilho de escrita foram alinhados ao modelo. | [AGENTS.md](../../../AGENTS.md), [contrato](../../EXECUTION-CONTRACT.md), [brief](../../PROJECT-BRIEF.md). |
| Levantamento | O bootstrap mapeou módulos, comandos, testes, integrações, riscos e lacunas. As fontes existentes foram indexadas por assunto. | [Mapa](../../MAP.md), [prompt](../../commands/bootstrap-project-context.md), [guias](../../knowledge/README.md). |
| Demandas e preferências | Os templates e este par de artefatos foram criados. O Git passou a ignorar os conteúdos privados em `.sdd/local/` e a preservar seu README. | [Templates](../template/), [plano](PLAN.md), [preferências](../../local/README.md), [.gitignore](../../../.gitignore). |
| Documentação | O fluxo foi incluído no README, no índice e no relatório com resumo em PDF. As regras, a retomada técnica e o changelog foram sincronizados. | [README](../../../README.md), [índice](../../../docs/README.md), [relatório](../../../docs/ai-config-model-report.md), [regras](../../../PROJECT_RULES.md), [retomada](../../../AI_CONTEXT.md), [changelog](../../../docs/CHANGELOG.md). |

## Comportamento

A sessão passou a localizar o procedimento e os comandos pelo mapa. O contexto técnico preservou o resumo de entregas e de homologação. Os guias encaminharam para as fontes vigentes, históricas ou experimentais de cada tema.

## Validação executada

- A investigação leu o modelo local e comparou manifestos, pontos de entrada, configuração sem valores sensíveis, testes e documentação do Minhas Finanças.
- Os 13 caminhos versionados do template tiveram correspondência no destino. O mapa referenciou os 21 documentos que já existiam em `docs/`. Links relativos novos ou alterados foram conferidos, com validação dos destinos no repositório.
- Os comandos foram conferidos contra projetos, solução, manifesto, perfis e classes de teste. A listagem da solução confirmou que o projeto de testes exige execução direta. A listagem do npm confirmou os scripts de desenvolvimento, lint e build.
- `git check-ignore` confirmou a exclusão de arquivos privados em `.sdd/local/` e a exceção do README. O diff passou na checagem de espaços, e os documentos modificados foram conferidos em UTF-8.
- O PDF foi gerado localmente e verificado por assinatura, contagem de páginas e extração de texto. O diff ficou restrito à documentação e à configuração SDD. O template original permaneceu limpo.
- A validação foi documental. Builds, testes funcionais, migrations e auditorias financeiras ficaram fora da execução desta demanda.

## Decisões e desvios

- O pedido de 31/12/2026 autorizou a execução da implantação após a apresentação do plano. Para demandas futuras, o gatilho de aprovação continua definido pelo contrato.
- O relatório original mencionava componentes legados ausentes da árvore do template. Sua versão local descreveu o fluxo efetivamente presente. O PDF foi adaptado como resumo de uma página.
- Os guias seguiram os temas recorrentes e as fronteiras já documentadas pelo projeto. As fórmulas e os resultados detalhados ficaram nas fontes responsáveis.

## Lacunas ou próximos passos confirmados

- Os alvos autorizados de homologação, a função operacional de SignalR e as convenções específicas continuam registrados como pendências no mapa e no brief.
- A validação de implantação do MF Score com MySQL e Hangfire e a de lançamentos por texto com provedor real e MySQL seguem no [ponto de retomada](../../../AI_CONTEXT.md).
