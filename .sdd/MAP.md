# Mapa do projeto

O mapa é a entrada operacional do SDD. Use-o para localizar pontos de entrada, módulos, comandos, riscos e fontes por tarefa. O [AI_CONTEXT.md](../AI_CONTEXT.md) mantém a retomada e os detalhes técnicos por assunto. Leia o resumo ao retomar e navegue para as fontes abaixo conforme necessário.

## Visão geral

| Campo | Valor |
| --- | --- |
| Estado do mapeamento | Bootstrap executado em 31/12/2026 com inspeção documental e de código. Evidências e limites no [registro](features/2026-12-31-implantacao-sdd/RECORD.md). |
| Arquitetura | Frontend Next.js consome API ASP.NET Core. A API compõe Application, Domain, Infra e CrossCutting. O banco oficial é MySQL. |
| Linguagens e ferramentas | C# e .NET 8, EF Core 8 com Pomelo, TypeScript 5, Next.js 14.2.5 e React 18. Manifestos no [backend](../minhas-financas-back-end/minhas-financas-back-end/MinhasFinancas.API.csproj) e no [frontend](../minhas-financas-front-end/package.json). |
| Execução local | Use os comandos abaixo e o [README](../README.md). Configure um MySQL local apropriado e a URL da API. |
| Validação | Use o projeto de testes diretamente, e lint e build web quando pertinentes. Execute a validação do motor conforme as regras aplicáveis. |

## Módulos

| Módulo ou caminho | Responsabilidade | Tecnologia | Validação | Riscos e observações |
| --- | --- | --- | --- | --- |
| [API](../minhas-financas-back-end/minhas-financas-back-end/Program.cs) | Controllers, autenticação, composição de serviços, OpenAPI e jobs. | ASP.NET Core, Identity/JWT, Hangfire. | Build da solução e testes direcionados. | O startup usa MySQL, aplica migrations pendentes e configura jobs. |
| [Application](../minhas-financas-back-end/MinhasFinancas.Application/) | Casos de uso, serviços operacionais, mapeamento e orquestração. | C#, AutoMapper. | Build e testes do fluxo alterado. | Regras operacionais e cálculos analíticos têm camadas responsáveis distintas. |
| [Domain](../minhas-financas-back-end/MinhasFinancas.Domain/) | Entidades, contratos e serviços de `AnaliseFinanceira`. | C# .NET 8. | Testes do projeto de testes e validação do motor se aplicável. | UI, APIs e exportações consomem os resultados do motor. |
| [Infra](../minhas-financas-back-end/MinhasFinancas.Infra/) | Contexto EF Core, repositórios, migrations e adaptador do provedor IA. | EF Core, Pomelo/MySQL, HTTP. | Build, testes direcionados e homologação isolada quando aplicável. | A cobertura com SQLite não substitui a conferência da configuração MySQL. |
| [CrossCutting](../minhas-financas-back-end/MinhasFinancas.CrossCutting/) | Tipos e utilidades compartilhados. | C# .NET 8. | Build da solução e testes de consumidores. | Confira efeitos entre camadas ao alterar tipos compartilhados. |
| [Frontend](../minhas-financas-front-end/src/app/) | Rotas, formulários, telas e apresentação de resultados. | Next.js App Router, React, TypeScript, Tailwind e NextAuth. | Lint, build e conferência dos fluxos afetados. | Confira a URL da API e o encaminhamento da sessão. |
| [Testes](../minhas-financas-back-end/MinhasFinancas.Testes/) | Regressões do MF Score, do lançamento por texto, do saldo das contas e da visão do mês. | xUnit, TestServer, SQLite e Moq. | `dotnet test` no projeto diretamente. | Dados sintéticos, provedor simulado no lançamento por texto e testes do job sem o agendador real. |
| [Projeto auxiliar SignalR](../minhas-financas-back-end/Minhas-Financas-SignalR/Program.cs) | Aplicação ASP.NET Core separada, com controllers e Swagger no ponto de entrada. | ASP.NET Core .NET 8. | Build do projeto auxiliar quando ele for o alvo. | Fora da solução principal. Papel operacional **PENDENTE**. |

## Comandos

Os comandos abaixo partem da raiz, exceto os scripts npm executados após entrar no frontend. São referências para demandas que afetem essas áreas. Use o [guia de backend](knowledge/backend-e-dados.md) antes de iniciar a API com acesso a banco.

```powershell
dotnet run --project minhas-financas-back-end/minhas-financas-back-end/MinhasFinancas.API.csproj --launch-profile http
dotnet build minhas-financas-back-end/minhas-financas-back-end/minhas-financas.sln -c Release
dotnet test minhas-financas-back-end/MinhasFinancas.Testes/MinhasFinancas.Testes.csproj -c Release
dotnet build minhas-financas-back-end/Minhas-Financas-SignalR/Minhas-Financas-SignalR.csproj -c Release
```

```powershell
Set-Location minhas-financas-front-end
npm run dev
npm run lint
npm run build
```

O [guia de frontend](knowledge/frontend.md) indica os pré-requisitos web e o [guia do motor](knowledge/motor-financeiro.md) remete à validação oficial. Para alteração documental, verifique links, caminhos e diff.

## Fluxos importantes

| Fluxo | Entrada | Componentes | Saída | Invariantes |
| --- | --- | --- | --- | --- |
| Gestão financeira | Telas de lançamentos, contas, cartões, patrimônio, metas e perfil. | Frontend → API → Application → repositórios. | Operações persistidas e consultas. | Preserve vínculos, titularidade e rastreabilidade conforme as regras do projeto. |
| Pagamento e recebimento | Dashboard ou Lançamentos. | [Serviço](../minhas-financas-back-end/MinhasFinancas.Application/Services/LancamentoAppService.cs) e [repositório](../minhas-financas-back-end/MinhasFinancas.Infra/Data/Repositories/LancamentoRepository.cs). | Status do lançamento e saldo da conta. | Lançamento e saldo mudam na mesma transação. Pagamento sem conta e valor registrados nunca altera saldo. |
| Visão do mês | Abertura do Dashboard. | [VisaoMensalService](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/VisaoMensalService.cs). | Saldo de cada dia e contas a pagar. | A interface apresenta os valores e não recalcula. |
| Lançamento por texto | Texto informado em Lançamentos. | [Controller](../minhas-financas-back-end/minhas-financas-back-end/Controllers/LancamentoController.cs), [serviço](../minhas-financas-back-end/MinhasFinancas.Application/Services/LancamentoPorTextoAppService.cs) e provedor de IA. | Proposta revisada e confirmação pelo fluxo de cadastro. | A proposta não grava dados. A confirmação valida a operação e evita duplicação. |
| Saúde Financeira | Dados e perfil na data de referência. | `ContextoAnaliseFinanceira`, `IndicadoresFinanceirosService`, `SaudeFinanceiraService`. | Indicadores, MF Score e informações para telas, exportações e IA. | Centralize cálculo analítico no motor e consulte as fontes oficiais para fórmulas. |
| Histórico do MF Score | Execução do [job mensal](../minhas-financas-back-end/minhas-financas-back-end/Jobs/MfScoreJobs.cs). | Hangfire, motor e repositório de snapshots. | Snapshot da competência encerrada. | Corte no último dia da competência e preservação de snapshots existentes. |
| Assistente Financeiro | Solicitação do usuário e contexto preparado pelo sistema. | [Controller](../minhas-financas-back-end/minhas-financas-back-end/Controllers/AssistenteFinanceiroController.cs), Application, análise financeira e provedor. | Interpretação e orientação. | O modelo recebe contexto preparado. O usuário mantém a decisão financeira. |

## Dados e integrações

| Item | Tipo | Onde é configurado | Sensibilidade | Observações |
| --- | --- | --- | --- | --- |
| MySQL | Persistência oficial | `ConnectionStrings:ConnectionMinhasFinancas` no [startup](../minhas-financas-back-end/minhas-financas-back-end/Program.cs) e [ApplicationDbContext](../minhas-financas-back-end/MinhasFinancas.Infra/ApplicationDbContext.cs). | Credencial e dados financeiros. | Use alvo isolado para validação. O [Compose](../docker-compose.yml) descreve uma instância local com volume persistente. |
| Hangfire | Agendamento e storage MySQL | [HangfireExtensions.cs](../minhas-financas-back-end/minhas-financas-back-end/Extensions/HangfireExtensions.cs). | A execução pode escrever em banco. | A API usa a mesma conexão na configuração do storage. |
| OpenAI | Provedor externo de IA | Seção `OpenAI` no startup e [OpenAIProvider](../minhas-financas-back-end/MinhasFinancas.Infra/IA/Provedores/OpenAIProvider.cs). | Chave e conteúdo enviado. | Aplicam-se os limites do [design de IA](../docs/AI_DESIGN.md). |
| Identity, JWT e NextAuth | Autenticação e sessão | Startup da API e serviços de autenticação do frontend. | Tokens e credenciais. | Preserve fronteiras de sessão e de usuário. |
| Integração web → API | HTTP | [config.ts](../minhas-financas-front-end/src/services/api/config.ts) e [exemplo de ambiente](../minhas-financas-front-end/.env.example). | URL pública no frontend e tokens nas requisições autenticadas. | O perfil local `http` usa a porta 5242. |

## Dívidas e armadilhas conhecidas

- A suíte de testes tem um projeto próprio. A [solução](../minhas-financas-back-end/minhas-financas-back-end/minhas-financas.sln) contém uma pasta de testes, mas não inclui o projeto. Execute o `dotnet test` pelo caminho do projeto.
- O [contexto técnico](../AI_CONTEXT.md) registra uma falha preexistente no benchmark observada na validação dos lançamentos por texto. Esse resultado é histórico.
- Os testes substituem partes da infraestrutura. A implantação da v2.7 com MySQL e Hangfire e a conferência do lançamento por texto com provedor real e MySQL continuam para homologação, conforme a retomada existente.
- Os documentos do MF Score registram várias versões. Confira a constante de versão em [MfScoreCalculoAppService](../minhas-financas-back-end/MinhasFinancas.Application/Services/MfScoreCalculoAppService.cs), a data, o tipo de evidência e a decisão de adoção.

## Lacunas a confirmar com o usuário

- **PENDENTE** — alvos e dados autorizados para homologação, além do papel operacional do projeto auxiliar SignalR.
- **PENDENTE** — validação exigida por ambiente fora dos comandos versionados. Nenhum workflow ativo foi identificado entre os arquivos versionados inspecionados.
- As lacunas de produto e convenções estão no [brief](PROJECT-BRIEF.md).

## Fontes por assunto

| Assunto | Fonte responsável | Quando consultar |
| --- | --- | --- |
| Regras permanentes | [PROJECT_RULES.md](../PROJECT_RULES.md) | Antes de alterar arquitetura, domínio, interfaces, integrações ou documentação. |
| Retomada e contexto técnico | [AI_CONTEXT.md](../AI_CONTEXT.md) | Ao retomar trabalho ou precisar de detalhes arquiteturais por assunto. |
| Navegação e uso do SDD | [Índice de docs](../docs/README.md), [orientação de adoção](../docs/ai-config-model-report.md) | Para localizar documentação e entender o fluxo de colaboração. |
| Descobertas e pendências | [Comando de registro de issue](commands/registrar-issue.md), [issues do GitHub](https://github.com/SilasSousadeJesus/MinhasFinancas/issues) | Ao encontrar algo fora do escopo ou consultar o que já foi registrado. |
| Produto e prioridades | [Visão do produto](../docs/PRODUCT_VISION.md), [roadmap](../docs/ROADMAP.md) | Para objetivo e critérios do produto ou prioridades planejadas, respectivamente. |
| Comportamento e domínio | [Guia de módulos](../docs/MODULE_GUIDE.md), [glossário](../docs/DOMAIN_GLOSSARY.md) | Para efeito entre telas, termos e distinções de negócio. |
| Identidade visual e interface | [Design system](../docs/DESIGN_SYSTEM.md) | Antes de criar ou redesenhar telas e componentes. |
| Assistente e IA | [Visão do Assistente](../docs/ASSISTANT_VISION.md), [design da IA](../docs/AI_DESIGN.md) | Para direção de produto ou contrato técnico de contexto, prompts e provedor. |
| Indicadores e cálculo vigente | [Indicadores oficiais](../docs/INDICADORES_FINANCEIROS.md), [MF Score](../docs/MF_SCORE.md) | Para regras oficiais dos indicadores e versão, cálculo e penalizações do motor. |
| Validação e referência humana | [Validação](../docs/MF_SCORE_VALIDATION.md), [benchmark](../docs/MF_SCORE_BENCHMARK.md) | Para regressão e critérios de teste ou faixas humanas da revisão vigente. |
| Evidência de rodadas | [Auditoria](../docs/MF_SCORE_AUDIT.md), [changelog](../docs/CHANGELOG.md) | Para resultados datados, limitações observadas e histórico de entregas. |
| Decisões de modelagem | [Consolidação](../docs/MF_SCORE_CONSOLIDACAO_OFICIAL.md), [revisão](../docs/MF_SCORE_REVIEW.md) | Para entender decisões e comparar o escopo conceitual com a versão adotada. |
| Apoio à calibração | [Contexto de calibração](../docs/MF_SCORE_CALIBRATION_CONTEXT.md), [contexto para IA](../docs/MF_SCORE_AI_CONTEXT.md), [contexto para prompt](../docs/MF_SCORE_AI_CONTEXT_PROMPT_READY.md), [sequência de perguntas](../docs/MF_SCORE_AI_QUESTION_FLOW.md) | Para preparar uma análise ou rodada de calibração após conferir a versão oficial. |
| Propostas | [Framework de calibração](../docs/MF_Score_Framework_Definitivo.md), [propostas matemáticas](<../docs/propostas matemáticas para indicadores e penalizações.md>) | Para pesquisar propostas. Confirme sua adoção no motor e na documentação oficial. |
