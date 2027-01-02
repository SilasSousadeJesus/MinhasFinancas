# `nova-tela-lancamentos` — plano

## Problema

Na tela de Lançamentos, os filtros e os quatro cartões de total ocupam a primeira parte da página e empurram a lista para baixo. Os filtros são necessários e precisam continuar todos disponíveis. Os totais somam só a página visível, e não há filtro para contas atrasadas.

O usuário escolheu em 01/01/2027 a versão B do [protótipo](https://claude.ai/artifact/TbnD6R9HNusrxoFgAztZ5M), com os filtros em um painel, e aprovou a implementação abaixo.

## Escopo

- **Dentro** — totais do conjunto filtrado e filtro de atrasados na API; seletor de mês, busca, painel de filtros, etiquetas dos filtros em uso, lista, menu de ações e versão de celular; documentação.
- **Fora** — mudança no banco, conteúdo dos diálogos de novo lançamento, edição e parcelamento, formato do Excel, outras telas.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| A lista aparece no começo da tela | Uma linha com mês, busca e botão Filtros. |
| Nenhum filtro atual se perde | Painel com tipo, situação, categoria, conta ou cartão, três períodos e ordenação. |
| Os totais representam o filtro | `Totais` na resposta paginada, sem cancelados. |
| Encontrar contas atrasadas | Parâmetro `Atrasados` na listagem e na exportação. |
| Pagar e desfazer na própria lista | `useEfetivacao`, já usado pelo Dashboard. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `LancamentoAppService` e DTOs | Totais do filtro e parâmetro `Atrasados`. | — |
| 2 | Testes | Cobrir totais, paginação, cancelados e atrasados. | 1 |
| 3 | `components/lancamentos` | Separar filtros, painel e lista em componentes e refazer o `LancamentosManager`. | 1 |
| 4 | Documentação e `RECORD.md` | Registrar o que foi observado. | 1 a 3 |

## Validação

Build da solução, testes do projeto de testes, lint e build web. Conferência visual no computador, no celular e nos dois temas com respostas sintéticas da API. A conferência com a API e os dados do usuário fica para homologação.

## Riscos

- A lista passa a abrir em ordem crescente de vencimento, com 20 itens por página. Antes eram 10, em ordem decrescente.
- Limpar os filtros mantém o mês. Antes mostrava todos os meses.
