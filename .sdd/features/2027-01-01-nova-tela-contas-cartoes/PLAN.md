# `nova-tela-contas-cartoes` — plano

## Problema

A tela de Contas e cartões separa contas e cartões em abas e mostra só o cadastro. Não informa o valor nem o vencimento das faturas. A conta que paga o cartão é um texto digitado, sem ligação com a conta cadastrada.

O usuário escolheu em 01/01/2027 a versão A do [protótipo](https://claude.ai/artifact/BVA5EPpRV4qnh5pbtRZF3K) e aprovou a implementação abaixo, com a condição de que o cartão também funcione sem conta.

## Escopo

- **Dentro** — resumo com saldos e faturas na API; ligação opcional do cartão com a conta, com migration; exclusão que explica o impedimento; tela nova; atalhos no Dashboard e em Lançamentos; remoção autorizada de `GerenciarContasCartoesModal.tsx`; documentação.
- **Fora** — executar a migration, pagamento no banco, limite do cartão, pagamento parcial da fatura, outras telas.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Ver saldo, contas e faturas sem trocar de aba | Resumo no topo, contas e cartões lado a lado. |
| Saber quanto é a fatura e quando vence | `ContasCartoesService` agrupa as compras pendentes do cartão por vencimento. |
| Pagar a fatura | Diálogo com escolha da conta, usando `EfetivarLancamentos`, e Desfazer. |
| Conta que paga escolhida em lista | `Cartao.ContaPagamentoId`, opcional. |
| Cartão funciona sem conta | Cadastro aceita "Sem conta". Pagamento aceita "Não alterar saldo". |
| Cartões existentes | A migration liga os que têm o nome igual ao de uma única conta do mesmo usuário. |
| Entender por que não dá para excluir | A API informa quantos lançamentos usam a conta ou o cartão. |
| Débito sem datas de fatura | Fechamento e vencimento exigidos só no crédito. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `Cartao`, contexto e migration | Coluna opcional, chave estrangeira que esvazia o campo se a conta for excluída e ligação automática por nome. | — |
| 2 | `ContasCartoesService` e `GET /api/ContasCartoes/Resumo` | Totais, faturas e quantidade de lançamentos. | 1 |
| 3 | `CartaoAppService` e `ContaAppService` | Validar conta e datas e explicar a exclusão impedida. | 1 |
| 4 | Testes | Cobrir as regras acima e a ligação automática. | 1 a 3 |
| 5 | `components/contas-cartoes` | Refazer a tela, o pagamento e os formulários. | 2 e 3 |
| 6 | Dashboard e Lançamentos | Abrir a tela nova e receber o filtro por conta ou cartão. | 5 |
| 7 | Documentação e `RECORD.md` | Registrar o que foi observado. | 1 a 6 |

## Validação

Build da solução, testes do projeto de testes, lint e build web. Conferência no navegador com respostas sintéticas: pagamento, desfazer, cadastro, edição e exclusão, no computador, no celular e nos dois temas. A API real e o banco do usuário não são usados.

## Riscos

- A migration é aplicada quando o usuário inicia a API. Recomenda-se backup antes.
- Cartão cujo texto não corresponde a uma única conta fica sem ligação até o usuário escolher. Nada deixa de funcionar.
