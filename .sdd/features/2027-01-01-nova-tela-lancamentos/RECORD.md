# `nova-tela-lancamentos` — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| API | A listagem devolve `totais` com receitas, despesas e diferença de tudo o que foi filtrado, sem cancelados. O parâmetro `Atrasados` traz despesas pendentes já vencidas e vale também para a exportação. | [LancamentoAppService](../../../minhas-financas-back-end/MinhasFinancas.Application/Services/LancamentoAppService.cs), [ResultadoLancamentosDTO](../../../minhas-financas-back-end/MinhasFinancas.Application/DTOs/Lancamento/ResultadoLancamentosDTO.cs) |
| Filtros | Mês, busca e botão Filtros ficam em uma linha. Os demais filtros e a ordenação foram para um painel. Cada filtro em uso vira uma etiqueta removível. | [filtros.ts](../../../minhas-financas-front-end/src/components/lancamentos/filtros.ts), [PainelFiltros](../../../minhas-financas-front-end/src/components/lancamentos/PainelFiltros.tsx) |
| Lista | Tabela a partir de 1280 px e lista em telas menores. Editar, parcelas, desfazer e excluir ficam no menu de cada lançamento. | [ListaLancamentos](../../../minhas-financas-front-end/src/components/lancamentos/ListaLancamentos.tsx) |
| Tela | Importar, baixar modelo, exportar e atualizar foram para um menu. Pagar e receber oferecem Desfazer por 8 segundos. | [LancamentosManager](../../../minhas-financas-front-end/src/components/lancamentos/LancamentosManager.tsx) |
| Peças comuns | A etiqueta de situação passou a ser compartilhada com o Dashboard. | [EtiquetaSituacao](../../../minhas-financas-front-end/src/components/lancamentos/EtiquetaSituacao.tsx) |

Não houve mudança no banco.

## Comportamento

As regras estão no [guia de módulos](../../../docs/MODULE_GUIDE.md) e o padrão visual no [design system](../../../docs/DESIGN_SYSTEM.md).

## Validação executada

- **Testes do backend** — 73 aprovados e 1 falha, de 74. A falha é a do benchmark do MF Score, que já ocorria antes desta entrega. Os 4 testes novos usam SQLite e dados sintéticos.
- **Lint e build web** — concluídos sem erro.
- **Conferência visual** — tela aberta no Chrome com uma API simulada e dados fictícios, em 1280, 1100, 820 e 390 px, com tema escuro em 1280 e 390 px, e nos estados carregando, vazio e erro. Não houve rolagem horizontal da página nem erro no console. Em 1280 px, a primeira linha da lista começa a 271 px do topo. O Dashboard foi reaberto em 1280 px por usar a etiqueta compartilhada.
- **Fluxos no navegador** — pagar com conta vinculada, pagar o cartão escolhendo a conta, desfazer pelo aviso e pelo menu, combinar filtros, tirar etiquetas, limpar, buscar, trocar o mês, usar período livre, ordenar por valor, paginar, excluir e abrir a edição.
- **Teste do usuário** — em 01/01/2027, o usuário informou que testou e aprovou a entrega. O ambiente e os fluxos usados não foram detalhados.

## Decisões e desvios

- O filtro Pendente deixou de trazer aportes em investimento. Eles entram no saldo investido ao serem registrados e aparecem como “Aplicado”.
- Conta e cartão viraram um único filtro. Antes era possível combinar os dois.
- Quando há período de vencimento, ele substitui o mês e o seletor mostra “Datas escolhidas”. As setas voltam para a navegação por mês.
- A lista abre por vencimento crescente, com 20 itens. Antes eram 10, em ordem decrescente. Limpar mantém o mês.
- Em caso de erro, o aviso ocupa o lugar da lista, para não mostrar dados de outro filtro.
- A tabela começa em 1280 px, porque o menu lateral reduz o espaço entre 1024 e 1279 px.

## Lacunas ou próximos passos confirmados

- **PENDENTE** — conferir no navegador importar, baixar modelo, exportar e gerenciar parcelas. Os serviços chamados são os mesmos, mas esses fluxos não foram executados na validação automatizada desta entrega, que usou uma API simulada.
- Redesenhar o conteúdo das demais telas, uma por vez.
