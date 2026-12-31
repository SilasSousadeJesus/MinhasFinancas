# Integrações de IA

Leia ao alterar o Assistente Financeiro, contexto enviado, prompts, integração de provedor ou lançamento por texto.

## Invariantes

- Use a [visão do Assistente](../../docs/ASSISTANT_VISION.md) para a direção de produto e o [design da IA](../../docs/AI_DESIGN.md) para o fluxo técnico e seus limites.
- As [regras de IA](../../PROJECT_RULES.md) exigem contexto preparado pelo sistema, provedor isolado na infraestrutura e proteção das credenciais. Cálculos e decisões sobre dados pertencem às camadas do sistema.
- Para lançamento por texto, preserve proposta, revisão e confirmação. O [guia de módulos](../../docs/MODULE_GUIDE.md) é a referência funcional, e o [contexto técnico](../../AI_CONTEXT.md) registra a validação e a retomada.

## Onde trabalhar e como validar

- O [provedor OpenAI](../../minhas-financas-back-end/MinhasFinancas.Infra/IA/Provedores/OpenAIProvider.cs) é registrado no [startup](../../minhas-financas-back-end/minhas-financas-back-end/Program.cs). O [serviço de resumo](../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ResumoFinanceiroIAService.cs) prepara contexto financeiro reutilizável.
- Para lançamento por texto, siga o [serviço de aplicação](../../minhas-financas-back-end/MinhasFinancas.Application/Services/LancamentoPorTextoAppService.cs) e rode o filtro do [teste integrado](../../minhas-financas-back-end/MinhasFinancas.Testes/LancamentoPorTextoTestes.cs) a partir da raiz.

```powershell
dotnet test minhas-financas-back-end/MinhasFinancas.Testes/MinhasFinancas.Testes.csproj -c Release --filter "FullyQualifiedName~LancamentoPorTextoTestes"
```

## Armadilhas

O teste integrado usa provedor simulado e SQLite. Valide a integração real somente no ambiente e com os dados autorizados. Evite registrar entradas financeiras ou segredos em artefatos da demanda.
