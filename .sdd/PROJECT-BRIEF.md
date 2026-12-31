# Brief do projeto

O usuário pode ajustar esta descrição quando a intenção do produto mudar. As fontes de produto e o pedido de implantação de 31/12/2026 sustentam o preenchimento inicial. Use `PENDENTE` para decisões sem evidência.

## Produto

| Campo | Contexto |
| --- | --- |
| Nome | Minhas Finanças. |
| Problema | Registros dispersos dificultam entender fluxo de caixa, vencimentos, patrimônio e impacto de decisões futuras. |
| Público | Pessoas físicas que querem organizar finanças, planejar objetivos e comparar cenários. |
| Resultado principal | Transformar registros financeiros em informação rastreável para entender o presente, planejar o futuro e acompanhar a evolução patrimonial. |
| Termos | Lançamentos, Patrimônio, Metas, Perfil Financeiro, Saúde Financeira e MF Score. Consulte o [glossário](../docs/DOMAIN_GLOSSARY.md). |

## Limites e prioridades

| Campo | Contexto |
| --- | --- |
| Prioridades | Acompanhe o [roadmap](../docs/ROADMAP.md) e a [visão do produto](../docs/PRODUCT_VISION.md). Use o [contexto técnico](../AI_CONTEXT.md) para retomar o trabalho já confirmado. |
| Limites de produto | O Motor Financeiro produz indicadores. O Assistente interpreta contexto preparado pelo sistema e o usuário mantém a decisão financeira. Consulte a [visão do Assistente](../docs/ASSISTANT_VISION.md) e o [design de IA](../docs/AI_DESIGN.md). |
| Segurança e privacidade | Proteja credenciais e dados financeiros. O acesso da IA a informações passa pelo contexto preparado pelo sistema, conforme as [regras do projeto](../PROJECT_RULES.md). |
| Integrações sensíveis | MySQL, armazenamento do Hangfire e provedor de IA. As referências e os limites operacionais estão no [mapa](MAP.md). |
| Requisitos legais específicos | PENDENTE — sem requisito específico identificado nas fontes consultadas. |
| Prazo, custo ou tecnologia impostos | PENDENTE — sem restrição adicional confirmada. A tecnologia observada consta no mapa. |

## Forma de trabalho

| Campo | Contexto |
| --- | --- |
| Idioma | Português brasileiro e arquivos em UTF-8. |
| Antes de editar | Apresentar plano e obter aprovação explícita, observada a autorização específica já dada no pedido quando houver, conforme o [contrato](EXECUTION-CONTRACT.md). |
| Antes de migrar ou atuar em produção | Solicitar autorização expressa para a ação e o alvo. |
| Formato obrigatório de commit | PENDENTE — não formalizado nas fontes consultadas. |
| Definição de pronto | Entregar o escopo aprovado, validar o aplicável, registrar evidências e pendências e atualizar os documentos responsáveis. |

## Decisões humanas

| Data | Decisão | Motivo | Consequência |
| --- | --- | --- | --- |
| 31/12/2026 | Adotar a estrutura operacional completa do AI Config Model. | A adaptação anterior ficou incompleta. | Preservar as fontes existentes e registrar a própria adoção com plano e registro, dentro do escopo documental autorizado. |

## Perguntas abertas

- Quais instâncias e quais dados estão autorizados para uma futura homologação?
- Há requisitos específicos de compliance, limites de uso de provedores ou convenção obrigatória de commits a registrar?
