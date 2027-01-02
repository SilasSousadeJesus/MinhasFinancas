# `nova-tela-perfil-financeiro` — plano

## Problema

A tela de Perfil financeiro é um formulário longo, que não mostra como a pessoa está em relação a cada meta ou limite. O histórico repete a configuração inteira, sem dizer o que mudou. O usuário escolheu a versão A do protótipo em 02/01/2027.

## Escopo

- **Dentro** — comparação de cada meta e limite com a situação atual na camada `AnaliseFinanceira`; prévia antes de salvar; histórico com o que mudou; tela nova; documentação.
- **Fora** — uso do investimento mínimo nos cálculos ([issue 23](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/23)), mudança no MF Score e mudança no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Ver cada meta e limite comparado com hoje | `ConstrutorLeituraPerfilFinanceiro`. |
| Ver o efeito de um valor antes de salvar | `POST /api/PerfilFinanceiro/Simular`. |
| Saber o que mudou no perfil | `HistoricoPerfilFinanceiro`. |
| Versão A do protótipo | `components/perfil-financeiro`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `ConstrutorLeituraPerfilFinanceiro` | Comparar metas e limites com os dados do mês. | — |
| 2 | `HistoricoPerfilFinanceiro` | Descrever a diferença entre as versões. | — |
| 3 | `PerfilFinanceiroAppService` e API | Expor leitura, mudanças e prévia. | 1 e 2 |
| 4 | Front | Tela e painéis da versão A. | 3 |
| 5 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 a 4 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Dois campos antigos saem da tela. Os valores guardados precisam continuar iguais ao salvar os outros.
- A leitura do perfil passa a montar o contexto da análise financeira e pode demorar mais do que antes.
