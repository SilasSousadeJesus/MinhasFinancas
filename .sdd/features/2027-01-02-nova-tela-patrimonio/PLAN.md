# `nova-tela-patrimonio` — plano

## Problema

A tela de Patrimônio usa a organização antiga e depende de snapshots manuais para mostrar evolução. O item "Dinheiro em conta" guarda um valor próprio, que não acompanha o saldo das contas ([issue 9](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/9)). O usuário escolheu a versão A do protótipo e pediu a correção da issue junto em 02/01/2027.

## Escopo

- **Dentro** — leitura de patrimônio na camada `AnaliseFinanceira`; dinheiro em conta pela soma dos saldos; atualização de valores em lote; remoção com desfazer; tela nova; documentação.
- **Fora** — valor investido das contas, status de depósitos e saques, redesenho de relatórios e remoção dos modais antigos.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Patrimônio e Contas e cartões mostram o mesmo total | `DinheiroNasContas` soma `Conta.Saldo`. |
| Pagar, receber, desfazer, depositar e sacar não contam duas vezes | Nenhum movimento grava mais no item do Patrimônio. |
| O histórico anterior continua guardado | Registros e snapshots antigos não são alterados. |
| MF Score usa o mesmo valor | `AnaliseFinanceiraAppService` aplica `DinheiroNasContas`. |
| Versão A do protótipo | `components/patrimonio`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `DinheiroNasContas` | Somar saldos e reconstruir o saldo de datas passadas. | — |
| 2 | `PatrimonioService` | Calcular totais, variação, meses, meta e valores parados. | 1 |
| 3 | Aplicação, repositório e API | Expor a leitura, valores em lote, remover e restaurar. | 2 |
| 4 | `LancamentoAppService` | Parar de gravar no item do Patrimônio. | 1 |
| 5 | Front | Tela e painéis da versão A. | 3 |
| 6 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 a 5 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- O MF Score de quem tem contas pode mudar, porque a reserva passa a usar o saldo real.
- Saldos corrigidos à mão e pagamentos anteriores à regra de saldo não têm data. Nos meses passados, o dinheiro em conta é uma estimativa.
