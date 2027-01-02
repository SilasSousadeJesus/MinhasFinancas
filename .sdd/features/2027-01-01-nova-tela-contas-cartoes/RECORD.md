# `nova-tela-contas-cartoes` — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| Banco | Coluna opcional `Cartao.ContaPagamentoId`, com chave estrangeira que esvazia o campo quando a conta é excluída. A migration liga os cartões cujo texto corresponde ao nome de uma única conta do mesmo usuário. | [conta_pagamento_cartao](../../../minhas-financas-back-end/MinhasFinancas.Infra/Migrations/20270102005222_conta_pagamento_cartao.cs) |
| Cálculo | Saldo, investido, faturas em aberto e faturas de cada cartão, agrupadas por vencimento. | [ContasCartoesService](../../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ContasCartoesService.cs) |
| API | `GET /api/ContasCartoes/Resumo`, sempre do usuário autenticado. Cadastro valida a conta escolhida e exige datas só no crédito. Exclusão informa quantos lançamentos a impedem. | [ContasCartoesController](../../../minhas-financas-back-end/minhas-financas-back-end/Controllers/ContasCartoesController.cs), [CartaoAppService](../../../minhas-financas-back-end/MinhasFinancas.Application/Services/CartaoAppService.cs) |
| Tela | Contas e cartões lado a lado, pagamento da fatura com Desfazer e formulários em painel. | [ContasCartoesManager](../../../minhas-financas-front-end/src/components/contas-cartoes/ContasCartoesManager.tsx), [PagarFaturaDialogo](../../../minhas-financas-front-end/src/components/contas-cartoes/PagarFaturaDialogo.tsx) |
| Atalhos | O Dashboard abre a tela nova. Lançamentos aceita `conta`, `cartao` e `desde` no endereço. | [lancamentos/page.tsx](../../../minhas-financas-front-end/src/app/(authenticated)/lancamentos/page.tsx) |
| Peças comuns | O aviso com Desfazer passou a ser compartilhado com Lançamentos. | [AvisoFlutuante](../../../minhas-financas-front-end/src/components/AvisoFlutuante.tsx) |

`GerenciarContasCartoesModal.tsx` foi removido com autorização do usuário.

## Comportamento

As regras estão no [guia de módulos](../../../docs/MODULE_GUIDE.md) e o padrão visual no [design system](../../../docs/DESIGN_SYSTEM.md).

## Validação executada

- **Testes do backend** — 87 aprovados e 1 falha, de 88. A falha é a do benchmark do MF Score, que já ocorria antes desta entrega. Os testes novos usam SQLite e dados sintéticos e cobrem faturas, fechamento, cartão com e sem conta, conta de outro usuário, exclusão e a ligação automática da migration.
- **Lint e build web** — concluídos sem erro.
- **Navegador** — Chrome com API simulada e dados fictícios, em 1280 e 390 px, nos dois temas, e nos estados carregando, vazio e erro. Não houve rolagem horizontal. Foram executados pagar com conta, pagar sem conta, falha no pagamento, "Usar sempre esta conta", desfazer, cadastrar, editar e excluir conta e cartão, exclusão impedida e links para Lançamentos. Os fluxos de filtro e pagamento de Lançamentos foram repetidos por causa do aviso compartilhado.
- **Migration** — o script MySQL foi gerado e lido, sem conexão com banco.

## Decisões e desvios

- A conta é opcional no cadastro e no pagamento, por decisão do usuário. Cartão sem conta não mostra alerta. Ao pagar, a pessoa escolhe uma conta ou "Não alterar saldo de nenhuma conta".
- O protótipo mostrava erro só nos cartões. A tela usa uma única consulta, então o erro vale para a tela toda.
- Só a fatura mais antiga em aberto pode ser paga na tela, e só depois de fechar. Antes disso, aparece "Em formação".
- `Saldo` e `ContaPadraoPagamento` do cartão saíram da tela e são preservados ao editar.
- Compras com vencimentos diferentes no mesmo mês formam faturas separadas, como no Dashboard.

## Lacunas ou próximos passos confirmados

- **PENDENTE** — teste do usuário com a API, o MySQL e os dados reais, incluindo a aplicação da migration.
- O Dashboard ainda pergunta a conta ao pagar um cartão, mesmo quando há uma conta ligada.
- Redesenhar o conteúdo das demais telas, uma por vez.
