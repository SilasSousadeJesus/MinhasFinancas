# MF Score Validation

## Testes integrados da v2.7

Na raiz do repositório, execute:

```powershell
dotnet test minhas-financas-back-end/MinhasFinancas.Testes/MinhasFinancas.Testes.csproj -c Release
```

A suíte usa data fixa e dados sintéticos. O host HTTP verifica versão, avisos, exportações e ausência de escrita no histórico. O método real do job usa o motor integrado e um repositório de teste para validar corte, idempotência e preservação de snapshots. Os 12 resultados são conferidos no corte de 31/12/2026 em SQLite em memória, com a massa reproduzida pelo gerador oficial. Não exige MySQL ou agendador. Consulte os limites no [relatório de auditoria](MF_SCORE_AUDIT.md).

O [refinamento experimental](MF_SCORE_AUDIT.md#refinamento-do-pacote-matemático-experimental--31122026) compara as seis correções isoladas e os três pacotes. Na próxima revisão, verificar também a largura dos platôs de Endividamento e a grade cruzada de exposição, pressão e patrimônio.

A continuidade experimental de 31/12/2026 preservou o benchmark vigente. Para reproduzir a próxima revisão, confira no [relatório](MF_SCORE_AUDIT.md#continuidade-experimental-da-v26--31122026) os pares adjacentes de renda, reserva, exposição, patrimônio e data de quitação, além dos dez cenários dentro da faixa.

Para homologação após a v2.6, use também a [auditoria global de sensibilidade](MF_SCORE_AUDIT.md#auditoria-global-de-sensibilidade--31122026). Ela registra a grade de fronteiras, a comparação de pesos e as inversões a cobrir, além dos 12 resultados do benchmark.

> A referência humana continua sendo a [Revisão 2](MF_SCORE_BENCHMARK.md), com 12 cenários válidos. A v2.7 preserva 10/12 dentro da faixa. O [relatório de auditoria](MF_SCORE_AUDIT.md) registra os testes de fronteira, as oito referências de controle preservadas e os dois casos residuais (06 e 12).

Este documento registra como validamos se o `MF Score` continua coerente ao longo do tempo.

Enquanto `docs/MF_SCORE.md` explica o funcionamento oficial do motor, este arquivo explica como protegemos o modelo contra regressões conceituais e numéricas.

## Objetivo

Garantir que mudanças no Motor Financeiro:

- melhorem a leitura do risco real;
- não criem distorções entre cenários;
- não violem a regra de não dupla penalização;
- permaneçam coerentes com o laboratório oficial.

## Filosofia de validação

O `MF Score` é um modelo de saúde financeira com apetite de risco `moderado`.

Portanto, a validação não deve procurar:

- maximizar severidade a qualquer custo;
- suavizar artificialmente casos ruins;
- premiar configuração em vez de execução;
- tratar financiamentos patrimoniais como se fossem iguais a dívidas de consumo.

## Escalas oficiais

- `MF Score final`: `0 a 1000`
- `MF Score base`: `0 a 1000`
- `pilares`: `0 a 100`

## Princípio central

Um mesmo fato econômico não deve ser punido duas vezes.

Logo:

- reserva baixa reduz `Liquidez e Reserva`
- comprometimento alto reduz `Fluxo de Caixa`
- pressão futura reduz `Endividamento e Obrigações`
- persistência de fluxo negativo usa apenas o nível progressivo mais grave

Esses fatores só devem virar penalização crítica quando houver:

- inadimplência;
- patrimônio líquido negativo;
- persistência temporal relevante;
- risco materializado.

## Referência oficial de cenários

Os cenários do laboratório continuam sendo a referência oficial de validação do Motor Financeiro.

A primeira rodada humana oficial já está consolidada em `docs/MF_SCORE_BENCHMARK.md`. Esse benchmark passa a registrar, além do score produzido, a nota humana de referência, a faixa aceitável, a diferença observada e o status de cada um dos 12 cenários.

Após a implementação da `mf-score-v2.5-1000`, a validação oficial também passa a registrar a evolução por bloco da sprint numérica:

- `bloco 1`: `1/12` dentro da faixa;
- `bloco 2`: `2/12` dentro da faixa;
- `bloco 3`: `2/12` dentro da faixa;
- `bloco 4`: `4/12` dentro da faixa.

Nesta rodada, eles devem ser usados para verificar se a versão `mf-score-v2.4-1000` corrigiu os principais problemas conceituais identificados na auditoria:

- mistura entre dívida de consumo e financiamento patrimonial;
- peso excessivo do patrimônio-alvo na leitura patrimonial;
- redundância interna do pilar `Fluxo de Caixa`;
- peso exagerado da simples configuração no pilar `Planejamento e Disciplina`;
- soma indevida de penalizações temporais de fluxo negativo;
- subprojeção de receitas recorrentes em `180` e `365` dias;
- faixas qualitativas brandas demais em pressões acima de `100%`.

Na primeira rodada, os cenários `MF-CENARIO-02`, `MF-CENARIO-07` e `MF-CENARIO-09` foram classificados como inválidos. Após a reconstrução das massas, a [Revisão 2 do Benchmark Humano](MF_SCORE_BENCHMARK.md) passou a reconhecer os 12 cenários como válidos. Use suas faixas e seus cenários de controle nas próximas validações.

A [investigação causal da etapa 1](MF_SCORE_AUDIT.md#v26-etapa-1--diagnóstico-causal-da-revisão-2) reproduziu os 12 resultados com a competência de 31/12/2026. Na próxima etapa, use também os testes de fronteira ali descritos e compare os oito controles após cada ajuste isolado.

## Casos que a validação precisa proteger

- estudante com estrutura ainda inicial
- família financiada
- alta renda organizada
- patrimônio elevado com fluxo ruim
- autônomos com oscilação real
- inadimplência materializada
- forte renda sem reserva
- boa execução com pouco patrimônio

## Regras esperadas por tema

### Endividamento e Obrigações

- dívida de consumo deve pesar mais que financiamento patrimonial de mesmo valor relativo;
- obrigações futuras recorrentes devem reduzir a nota, mas não equivaler automaticamente a inadimplência;
- inadimplência continua sendo o sinal mais grave do pilar.

### Patrimônio

- patrimônio líquido positivo relevante deve sustentar uma boa leitura patrimonial;
- patrimônio-alvo deve funcionar como evolução, não como base principal da nota;
- patrimônio negativo continua sendo sinal grave.

### Fluxo de Caixa

- o pilar deve responder se o mês fecha bem ou mal;
- `Economia Mensal`, `Percentual de Economia` e `Comprometimento da Renda` não devem competir entre si de modo redundante;
- pressão futura não deve dominar o fluxo mensal.

### Planejamento e Disciplina

- configuração mínima do perfil continua importante;
- execução real deve pesar mais do que simples preenchimento de parâmetros;
- plano estratégico e compromissos só contam quando existirem;
- a ausência desses elementos não deve punir automaticamente.

### Persistência temporal

- a penalização do mês negativo não deve ser somada com a penalização de recorrência;
- deve prevalecer somente o nível mais grave entre:
  - `1 mês`
  - `2 meses`
  - `3+ meses`
  - `6+ meses`
  - `12+ meses`

### Projeção futura

- receitas recorrentes precisam aparecer corretamente em `180` e `365` dias;
- pressões futuras acima de `100%` não podem permanecer apenas como `Atenção`.

## Auditoria operacional

A validação conceitual precisa ser acompanhada de auditoria operacional.

Endpoint interno:

- `POST /api/MfScoreAuditoria/GerarPlanilha`

Uso obrigatório quando houver mudança em:

- indicadores
- pilares
- pesos
- penalizações críticas
- classificação
- tendência
- projeção futura

## Base oficial de simulação

Além das personas em memória, o projeto possui uma base oficial de simulação persistida para inspeção pelo laboratório.

Essa base deve ser usada para:

- comparar comportamento entre cenários;
- inspecionar a leitura do motor em usuários sintéticos completos;
- validar se a correção conceitual permaneceu coerente em casos mais realistas.

## Resultado esperado desta rodada

Após a refatoração conceitual da versão `mf-score-v2.4-1000`, a próxima execução da auditoria deve confirmar:

- melhor separação entre dívida de consumo e financiamento patrimonial;
- leitura patrimonial menos dependente da meta;
- fluxo mensal mais coerente com a operação do mês;
- planejamento menos dependente de configuração pura;
- melhor coerência dos horizontes futuros após correção da projeção de receitas;
- classificação mais severa quando a pressão acumulada ultrapassa `100%`.

## Consolidação oficial pós auditoria humana da `v2.4`

A primeira rodada completa de auditoria humana confirmou que a versão `mf-score-v2.4-1000` corrigiu praticamente todas as distorções conceituais relevantes da `v2.3`.

Com isso:

- a arquitetura da `v2.4` passa a ser considerada estável;
- o benchmark oficial dos 12 cenários passa a ser obrigatório em qualquer evolução futura;
- a próxima etapa de validação deixa de buscar redesenho estrutural e passa a focar calibração fina numérica.

Com a conclusão da `v2.5`, a validação passa a exigir também:

- comparação antes/depois por bloco de calibração;
- medição explícita da diferença média absoluta em relação ao benchmark;
- registro formal das regressões e das melhoras antes de iniciar qualquer `v2.6`.
