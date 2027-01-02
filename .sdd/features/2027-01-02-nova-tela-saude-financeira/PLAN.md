# `nova-tela-saude-financeira` — plano

## Problema

A tela de Saúde financeira repete a mesma informação em pontos de atenção, pilares, 13 cartões de indicadores e insights, e reserva espaço para gráficos que nunca foram preenchidos. Não diz por onde começar. O histórico da nota chega sem o mês de cada valor.

O usuário escolheu em 02/01/2027 a versão A do [protótipo](https://claude.ai/artifact/1sNpoQ2zabU45L7QQGnF2A) e pediu a implementação.

## Escopo

- **Dentro** — leitura da nota na camada `AnaliseFinanceira`, com histórico por mês, áreas, próximos passos e descontos; tela nova; filtro de atrasados pelo endereço em Lançamentos; documentação.
- **Fora** — fórmulas, pesos e penalizações do MF Score, banco de dados, Assistente, Laboratório e exportações.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Saber como estou | Nota, faixa, variação e até seis meses de histórico. |
| Saber por que a nota é essa | Cinco áreas com peso, nota e números, mais os descontos aplicados. |
| Saber por onde começar | Até três áreas com nota abaixo de 80, ordenadas pelos pontos perdidos. |
| Mês de cada nota | `Leitura.Historico`, com ano e mês. |
| Interface sem cálculo financeiro | Textos, metas e diferenças prontos na API. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `ConstrutorLeituraSaudeFinanceira` e modelo | Montar a leitura a partir do painel já calculado. | — |
| 2 | `MfScoreCalculoAppService` | Incluir a leitura no painel devolvido pela API. | 1 |
| 3 | Testes | Cobrir histórico, ordem dos passos, descontos e casos sem dados. | 1 e 2 |
| 4 | `components/saude-financeira` | Refazer a tela. | 2 |
| 5 | Lançamentos | Aceitar `situacao` no endereço. | — |
| 6 | Documentação e `RECORD.md` | Registrar o que foi observado. | 1 a 5 |

## Validação

Build da solução, testes, lint e build web. Conferência no navegador com respostas sintéticas, no computador, no celular e nos dois temas. A API real e o banco do usuário não são usados.

## Riscos

- O texto de cada área depende de combinações de dados. Os testes cobrem os casos sem renda, sem meta e sem patrimônio.
- A nota não pode mudar. A leitura só usa resultados prontos e a suíte do MF Score é executada.
