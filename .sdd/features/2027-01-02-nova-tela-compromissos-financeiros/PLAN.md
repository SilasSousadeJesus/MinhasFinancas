# `nova-tela-compromissos-financeiros` — plano

## Problema

A tela de Compromissos financeiros mostra quatro contadores e uma tabela de sete colunas, com ações só em ícones. Não há como voltar atrás depois de concluir, cancelar ou excluir. O usuário escolheu a versão A do protótipo em 02/01/2027.

## Escopo

- **Dentro** — tela nova; retomar um compromisso encerrado; desfazer a última ação; testes e documentação.
- **Fora** — prazo para o compromisso, mudança no MF Score, mudança no banco e a tela do Assistente financeiro.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Ver primeiro o que está em andamento | Painel de resumo e lista, do mais antigo ao mais novo. |
| Retomar e desfazer | Rotas `Retomar` e `Restaurar`, e data opcional em `Concluir` e `Cancelar`. |
| Versão A do protótipo | `components/compromissos-financeiros`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `CompromissoFinanceiroAppService`, repositório e API | Retomar, restaurar e devolver a data original. | — |
| 2 | Front | Tela, painel de cadastro e confirmação de cancelamento. | 1 |
| 3 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 e 2 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Cancelar pesa na nota de Saúde financeira. A confirmação precisa explicar isso.
- Desfazer não pode trocar a data em que o compromisso foi cumprido ou cancelado.
- O Assistente financeiro usa `CompromissoFinanceiroModal`, que não muda nesta entrega.
