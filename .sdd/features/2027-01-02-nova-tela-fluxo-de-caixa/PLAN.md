# `nova-tela-fluxo-de-caixa` — plano

## Problema

A tela de Fluxo de caixa repete os mesmos totais três vezes, não diz o que já foi pago ou recebido e mostra um mês sem relação com os outros. O usuário escolheu a versão A do protótipo em 02/01/2027.

## Escopo

- **Dentro** — leitura de 12 meses na camada `AnaliseFinanceira`; categorias e situação de cada lançamento; tela nova; links para Lançamentos filtrado; documentação.
- **Fora** — conteúdo da planilha do Excel, mudança no MF Score e mudança no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Comparar o mês com os outros | `ConstrutorLeituraFluxoCaixa`, com 12 meses. |
| Saber o que já foi pago ou recebido | Situação de cada lançamento e parte realizada do total. |
| Abrir os lançamentos do mês | Parâmetros `mes` e `tipo` em `/lancamentos`. |
| Versão A do protótipo | `components/fluxo-caixa-simples`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `ConstrutorLeituraFluxoCaixa` | Calcular os meses, as categorias e os textos. | — |
| 2 | `FluxoCaixaAppService` e API | Expor a leitura pelo usuário do token. | 1 |
| 3 | Front | Tela e painel de exportação da versão A. | 2 |
| 4 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 a 3 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Meses futuros só contam o que já está lançado. A tela precisa deixar isso claro.
- A exportação é mantida e não pode perder nenhuma opção de período.
