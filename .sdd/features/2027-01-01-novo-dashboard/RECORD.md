# `novo-dashboard` — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| Saldo da conta | Pagar, receber, desfazer, editar e excluir passaram a ajustar o saldo na mesma transação do lançamento. Dois campos opcionais registram a conta e o valor aplicados. | [Lancamento](../../../minhas-financas-back-end/MinhasFinancas.Domain/Entities/Lancamento.cs), [LancamentoRepository](../../../minhas-financas-back-end/MinhasFinancas.Infra/Data/Repositories/LancamentoRepository.cs), [LancamentoAppService](../../../minhas-financas-back-end/MinhasFinancas.Application/Services/LancamentoAppService.cs) |
| API | Foram criados `POST EfetivarLancamentos` e `POST DesfazerEfetivacao`, que aceitam vários lançamentos e usam o usuário do token. | [LancamentoController](../../../minhas-financas-back-end/minhas-financas-back-end/Controllers/LancamentoController.cs) |
| Visão do mês | O Dashboard passou a receber o saldo de cada dia, o ponto mais baixo, os resumos e as contas a pagar. | [VisaoMensalService](../../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/VisaoMensalService.cs) |
| MF Score | A resposta ganhou os limites da faixa atual e os pontos até a próxima. O cálculo da nota não mudou. | [SaudeFinanceiraService](../../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs) |
| Identidade visual | Novas cores, fontes e raios. O menu passou para o layout autenticado e saiu das 17 telas que o repetiam. | [globals.css](../../../minhas-financas-front-end/src/app/globals.css), [Sidebar](../../../minhas-financas-front-end/src/components/Sidebar/Sidebar.tsx) |
| Dashboard | Tela refeita conforme a versão A do protótipo, com carregando, vazio e erro. | [components/dashboard](../../../minhas-financas-front-end/src/components/dashboard/) |
| Lançamentos | O botão Pagar ou Receber passou a perguntar a conta quando falta. | [useEfetivacao](../../../minhas-financas-front-end/src/components/lancamentos/useEfetivacao.tsx) |

## Comportamento

As regras estão no [guia de módulos](../../../docs/MODULE_GUIDE.md), os termos no [glossário](../../../docs/DOMAIN_GLOSSARY.md) e as regras visuais no [design system](../../../docs/DESIGN_SYSTEM.md).

## Validação executada

- **Testes do backend** — 69 aprovados e 1 falha, de 70. A falha é a do benchmark do MF Score, que já ocorria antes da mudança com os mesmos valores (44 aprovados de 45). Os 25 testes novos cobriram saldo, desfazer, repetição do pagamento, leitura desatualizada, lote, titularidade, pagamentos anteriores e projeção do mês, com SQLite e dados sintéticos.
- **Builds e lint** — build da solução em Release, lint e build web concluídos sem erro.
- **Conferência visual** — Dashboard aberto no Chrome com uma API simulada e dados fictícios, em 1280, 820 e 390 px, nos temas claro e escuro, com saldo negativo e nos estados carregando, vazio e erro. Não houve rolagem horizontal nem erro no console. Os valores foram iguais aos do protótipo.
- **Fluxos no navegador** — pagar com conta vinculada, pagar o cartão escolhendo a conta, desfazer e pagar sem alterar saldo na tela de Lançamentos enviaram os dados esperados à API simulada.
- **Outras telas** — Lançamentos, Contas e cartões, Relatório anual e login foram vistas com a nova identidade.
- **Teste do usuário** — em 01/01/2027, o usuário informou que testou e aprovou a entrega. O ambiente usado não foi detalhado.

## Decisões e desvios

- Pagamentos anteriores não foram marcados. Sem conta e valor registrados, eles nunca alteram saldo.
- O aporte aparece como aplicado, porque entra no saldo investido ao ser registrado e permanece com status pendente.
- O menu de computador começa em 1024 px. Abaixo disso há uma barra com botão de menu, para dar espaço às telas que ainda não foram redesenhadas. O protótipo mudava em 760 px.
- O botão que recolhia o menu e o bloco com nome e e-mail do usuário saíram, como no protótipo.
- A faixa do MF Score vem da API para que os limites não sejam repetidos na interface.
- A migration foi gerada com um contexto temporário sem conexão. Nenhum banco foi acessado e a API não foi iniciada.

## Lacunas ou próximos passos confirmados

- **PENDENTE** — aplicar a migration, depois de um backup, em cada ambiente que ainda não a recebeu.
- **PENDENTE** — decidir se “Dinheiro em conta” do Patrimônio deve acompanhar o saldo das contas. Isso altera a reserva considerada no MF Score.
- Redesenhar o conteúdo das demais telas, uma por vez.
