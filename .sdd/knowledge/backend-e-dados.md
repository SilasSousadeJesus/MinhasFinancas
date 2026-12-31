# Backend e dados

Leia ao trabalhar na API, em regras operacionais, autenticação, persistência ou jobs. Para cálculos, use também o [guia do motor](motor-financeiro.md).

## Invariantes

Siga as [regras de arquitetura e dados financeiros](../../PROJECT_RULES.md). Controllers encaminham os pedidos e Application concentra o comportamento operacional. O acesso a dados fica nos repositórios. Preserve titularidade, vínculos e histórico. Consulte o [guia de módulos](../../docs/MODULE_GUIDE.md) para efeitos da operação e o [glossário](../../docs/DOMAIN_GLOSSARY.md) para a terminologia.

## Onde trabalhar e como validar

- O [startup da API](../../minhas-financas-back-end/minhas-financas-back-end/Program.cs) reúne DI, autenticação e configuração do MySQL. Confira [perfis locais](../../minhas-financas-back-end/minhas-financas-back-end/Properties/launchSettings.json) antes de apontar o frontend.
- A Infra mantém o [contexto EF Core](../../minhas-financas-back-end/MinhasFinancas.Infra/ApplicationDbContext.cs) e as [migrations](../../minhas-financas-back-end/MinhasFinancas.Infra/Migrations/). O [agendamento](../../minhas-financas-back-end/minhas-financas-back-end/Extensions/HangfireExtensions.cs) compartilha a conexão MySQL da API. Antes da execução, confirme que a conexão é do ambiente aprovado e que os jobs e seus efeitos cabem no escopo.
- Use `dotnet build` da solução e `dotnet test` do projeto de testes indicados no [mapa](../MAP.md). A solução principal não inclui os testes nem o projeto auxiliar SignalR.

## Armadilhas

O [contrato](../EXECUTION-CONTRACT.md) exige autorização expressa para migrations, dados reais e produção. Validação com SQLite protege os fluxos cobertos, enquanto a conferência com MySQL e o storage do Hangfire depende de homologação isolada. Use o [contexto técnico](../../AI_CONTEXT.md) para pendências e o [changelog](../../docs/CHANGELOG.md) para resultados por rodada.
