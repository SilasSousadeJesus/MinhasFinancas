# `nova-tela-plano-estrategico` — plano

## Problema

A tela do Plano estratégico mostra um formulário longo e uma lista de versões. Ela não diz quanto guardar por mês, se o plano cabe no que sobra nem o que mudou. O usuário escolheu a versão A do protótipo em 02/01/2027.

## Escopo

- **Dentro** — valor por mês de cada objetivo, comparação com a sobra do mês e histórico do que mudou, na API; prévia antes de salvar; tela nova; documentação.
- **Fora** — mudança no contexto enviado à IA, no MF Score e no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Ver os objetivos por prioridade, com progresso e valor por mês | `ConstrutorLeituraPlanoEstrategico`. |
| Saber se o plano cabe no que sobra | `LeituraPlanoEstrategico`. |
| Ver o efeito de um valor antes de salvar | `POST /api/PlanoEstrategicoFinanceiro/Simular`. |
| Saber o que mudou no plano | `HistoricoPlanoEstrategico`. |
| Versão A do protótipo | `components/plano-estrategico-financeiro`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `ConstrutorLeituraPlanoEstrategico` | Calcular o valor por mês e a leitura do plano. | — |
| 2 | `HistoricoPlanoEstrategico` | Descrever a diferença entre versões. | — |
| 3 | `PlanoEstrategicoFinanceiroAppService` e API | Expor visão geral e prévia. | 1 e 2 |
| 4 | Front | Tela e painéis da versão A. | 3 |
| 5 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 a 4 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Os campos antigos de observação saem do formulário novo. Textos já guardados precisam continuar visíveis e editáveis.
- Cada gravação cria uma versão com ids novos. A tela precisa usar sempre os ids devolvidos.
