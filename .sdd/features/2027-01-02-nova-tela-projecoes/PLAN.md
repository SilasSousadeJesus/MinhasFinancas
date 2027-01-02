# `nova-tela-projecoes` — plano

## Problema

A projeção calcula em que mês o objetivo é alcançado, mas a tela não mostra isso primeiro. Também não avisa que os meses sem despesas lançadas contam como zero, o que deixa o prazo otimista. O usuário escolheu a versão A do protótipo em 02/01/2027.

## Escopo

- **Dentro** — lista e detalhe novos; valor fixo de despesas por mês; aviso de meses sem despesas; desfazer; validações, testes e documentação.
- **Fora** — dividir a sobra entre projeções, simular sem salvar (issue 29) e mudança no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Ver primeiro em que mês chega | Cartões da lista e painel do detalhe. |
| Saber quando o prazo está otimista | `SemDespesasLancadas` e `MesesSemDespesasLancadas` na API. |
| Não preencher mês a mês | `DespesaMensalFixa`, com ajuste de um mês específico. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `ProjecaoAppService`, DTOs e repositório | Valor fixo, meses sem despesas, média recente e validações. | — |
| 2 | `components/projecao` | Lista, detalhe, painel de edição e ajuste do mês. | 1 |
| 3 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 e 2 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Projeções já salvas precisam continuar com o mesmo resultado.
- A exclusão é definitiva no banco. Desfazer precisa recriar a projeção com os mesmos dados.
