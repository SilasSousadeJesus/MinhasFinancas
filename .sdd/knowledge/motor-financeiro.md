# Motor Financeiro

Leia ao alterar indicadores, Saúde Financeira, MF Score, exportações analíticas, snapshots, benchmark ou calibração.

## Invariantes

Siga as [regras do projeto](../../PROJECT_RULES.md) para a camada analítica, a rastreabilidade e a validação obrigatória em mudança relevante do motor. Use [Indicadores Financeiros](../../docs/INDICADORES_FINANCEIROS.md) para a regra oficial dos indicadores e [MF Score](../../docs/MF_SCORE.md) para versão, nota e penalizações. A visão de telas está no [guia de módulos](../../docs/MODULE_GUIDE.md) e os termos no [glossário](../../docs/DOMAIN_GLOSSARY.md).

## Onde trabalhar e como validar

- O motor está em [AnaliseFinanceira](../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/). O [job de snapshots](../../minhas-financas-back-end/minhas-financas-back-end/Jobs/MfScoreJobs.cs) usa o motor integrado.
- Use o comando da [validação oficial](../../docs/MF_SCORE_VALIDATION.md) ou direcione a investigação com o filtro `FullyQualifiedName~MfScoreIntegracaoTestes` no mesmo comando. Consulte os [testes integrados](../../minhas-financas-back-end/MinhasFinancas.Testes/MfScoreIntegracaoTestes.cs) e a [referência humana](../../docs/MF_SCORE_BENCHMARK.md).
- A [auditoria](../../docs/MF_SCORE_AUDIT.md) registra evidências, limitações e resultados por versão. Consulte a rodada correspondente e o [changelog](../../docs/CHANGELOG.md) para saber o que foi entregue.

## Armadilhas

- Confirme a versão adotada no código e na fonte oficial antes de usar fórmulas vistas em rodadas anteriores. A [consolidação](../../docs/MF_SCORE_CONSOLIDACAO_OFICIAL.md) e a [revisão](../../docs/MF_SCORE_REVIEW.md) explicam o contexto das decisões.
- Para preparar estudos, use [contexto de calibração](../../docs/MF_SCORE_CALIBRATION_CONTEXT.md), [contexto para IA](../../docs/MF_SCORE_AI_CONTEXT.md), [versão para prompt](../../docs/MF_SCORE_AI_CONTEXT_PROMPT_READY.md) e [roteiro de perguntas](../../docs/MF_SCORE_AI_QUESTION_FLOW.md).
- O [framework de calibração](../../docs/MF_Score_Framework_Definitivo.md) e as [propostas matemáticas](<../../docs/propostas matemáticas para indicadores e penalizações.md>) são insumos de avaliação. Verifique na documentação oficial e no código quais ideias foram adotadas.
- Confira o [ponto de retomada](../../AI_CONTEXT.md) antes de tratar resultado histórico como execução atual ou rodar validações com dados reais.
