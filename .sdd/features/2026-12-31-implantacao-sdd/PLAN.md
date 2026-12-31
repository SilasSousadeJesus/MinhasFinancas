# implantação-sdd — plano

## Problema

A adoção anterior do AI Config Model deixou ausentes o mapa operacional, o bootstrap, os guias e os artefatos de demanda. O pedido de 31/12/2026 autoriza a implantação integral e orienta a apresentação do plano seguida da execução.

## Escopo

- **Dentro** — estrutura SDD, guias por assunto, documentação de adoção, regras de versionamento local e registro desta demanda.
- **Fora** — código funcional, fórmulas, banco, migrations, dados financeiros, operação de ambientes, dependências, automação, commit, push e PR.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Incorporar a árvore do modelo | Entrada, contrato, brief, mapa, bootstrap, guias, templates, preferências e orientação no README e no relatório. |
| Levantar o contexto com evidências | Mapa operacional com módulos, fluxos, comandos, integrações, riscos e lacunas. |
| Preservar as fontes existentes | Inventário em `MAP.md` e links por gatilho nos guias. Referência recíproca entre mapa e contexto técnico. |
| Tornar o fluxo utilizável | Gatilhos de leitura e aprovação, templates e artefatos desta demanda. |
| Validar e permitir retomada | Registro de verificação, changelog e ligação no resumo técnico. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `AGENTS.md`, contrato, brief, bootstrap e templates | Adaptar as instruções, a aprovação antes da escrita e o formato dos artefatos. | Inspeção do modelo e autorização no pedido. |
| 2 | Mapa, guias e `.sdd/local/` | Registrar o levantamento e ligar fontes por assunto. Aplicar a exclusão de preferências no Git. | Evidências do repositório. |
| 3 | README, relatório, contexto técnico, regras e changelog | Documentar o uso, conciliar referências e registrar a entrega na data real. | Estrutura integrada. |
| 4 | `RECORD.md` | Registrar as verificações realizadas e as lacunas. | Comparação de árvore, links, comandos e escopo do diff. |

## Validação

Comparar os arquivos reais de ambos os repositórios, validar links, inventário de fontes, comandos por inspeção dos manifestos e pontos de entrada, UTF-8, regra do Git e escopo do diff. Conferir o PDF localmente. A validação desta demanda é documental.

## Riscos

- Confundir propostas e métricas de rodadas anteriores com as regras vigentes do motor.
- Expor valores de configuração ou permitir versionar arquivos privados em `.sdd/local/`.
- Herdar referências históricas do relatório a componentes ausentes da árvore real do modelo.
