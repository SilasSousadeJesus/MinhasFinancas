# MF Score Benchmark

## Benchmark Humano — Revisão 2

Referência oficial dos 12 cenários sintéticos, conferidos em 31/12/2026 pelo Laboratório com a base reconstruída e o motor `mf-score-v2.5-1000`. Os 12 scores retornados pela API coincidem com a exportação fornecida para essa data. Usuários reais foram excluídos das métricas. Os cenários 02, 07 e 09 voltam a integrar a referência oficial após a validação das massas reconstruídas.

A avaliação humana considera fluxo, capacidade de recuperação, liquidez e cumprimento das obrigações. Renda alta e patrimônio elevado, isoladamente, não garantem saúde ou liquidez. Financiamento patrimonial adimplente tem leitura distinta de dívida de consumo ou insolvência. Baixo patrimônio inicial e atraso leve precisam ser avaliados no contexto. Déficits persistentes continuam relevantes mesmo sem inadimplência. Mudanças na referência exigem justificativa da auditoria humana.

### Comparação da v2.7 com a Revisão 2

Resultados da versão oficial no código em 31/12/2026, reproduzidos com o gerador oficial, em ambiente isolado e com o mesmo corte. As fichas históricas abaixo e as notas humanas não foram alteradas.

| Versão | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v2.6 registrada | 820 | 640 | 710 | 870 | 170 | 460 | 500 | 30 | 750 | 130 | 650 | 310 |
| v2.7 no código | 820 | 640 | 710 | 870 | 170 | 460 | 500 | 30 | 750 | 130 | 650 | 300 |

Na v2.7, 10/12 ficam na faixa, com erro absoluto médio de 45 pontos. O 06 permanece com 460 contra nota humana 550 (faixa 500–600), e o 12 tem 300 contra 420 (faixa 370–470). Os oito controles já validados foram preservados. Ver [auditoria](MF_SCORE_AUDIT.md).

## Objetivo

Os resultados históricos e as diferenças registrados nas fichas pertencem à versão indicada em cada cenário. Eles não são recalculados ao consultar a candidata: o Laboratório mostra separadamente a diferença entre o cálculo atual e a mesma nota humana.

Este documento existe para validar o comportamento do Motor Financeiro diante dos cenários oficiais previamente auditados.

Ele não é:

- documentação matemática;
- documentação técnica do motor;
- substituto de `docs/MF_SCORE.md`.

Ele serve exclusivamente para auditoria, calibração e regressão do comportamento do `MF Score`.

A pergunta central deste benchmark é:

> A nota atribuída pelo motor faz sentido para este cenário?

Este benchmark faz parte da governança oficial do projeto.

## Como funciona o benchmark

Cada cenário representa um usuário sintético cuidadosamente construído.

Cada cenário possui:

- contexto financeiro coerente;
- comportamento financeiro consistente;
- objetivo específico de validação;
- resultado produzido pelo motor;
- avaliação humana esperada.

As notas humanas não representam uma verdade científica absoluta.

Elas representam o comportamento esperado oficialmente adotado pelo produto para fins de:

- calibração;
- comparação entre versões;
- identificação de regressões;
- auditoria do comportamento do MF Score.

Os cinco pilares, seus pesos e a escala de 0 a 1000 permanecem iguais na `mf-score-v2.6-1000`.

As diferenças registradas neste benchmark devem orientar ajustes futuros de:

- faixas;
- limites;
- pesos internos;
- curvas de pontuação;
- intensidade das penalizações.

Nenhuma regra específica deve ser criada para um cenário isolado.

## Regras de status

Os cenários usam os seguintes status:

- `Aprovado`: score atual dentro da faixa aceitável.
- `Aprovado com ressalvas`: score atual até `30` pontos fora da faixa.
- `Recalibrar`: score atual mais de `30` pontos fora da faixa.
- `Cenário inválido`: a massa sintética não representa corretamente o objetivo declarado.

Critério da diferença:

- diferença negativa: motor abaixo da referência humana;
- diferença positiva: motor acima da referência humana.

## Benchmark dos Cenários

### MF-CENARIO-01

#### Identificação

- **Código:** `MF-CENARIO-01`
- **Nome:** `Estudante Base`
- **Objetivo:** `Validar perfil inicial com baixa renda, baixo patrimônio e despesas controladas sem ruptura.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `820`
- **Score Final:** `820`
- **Classificação:** `Muito Bom`
- **Risco:** `Risco Baixo`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `780`
- **Faixa aceitável:** `760-820`
- **Diferença:** `40`
- **Status:** `Aprovado`

#### Justificativa Humana

Perfil saudável em início de vida financeira, sem dívidas, com economia mensal de aproximadamente 35% da renda e reserva em formação. O baixo patrimônio absoluto reflete o estágio de vida.

#### Indicadores Responsáveis

- `Economia mensal`
- `Liquidez e Reserva`
- `Patrimônio`

#### Decisão da Auditoria

Preservar como controle de um perfil inicial saudável.

### MF-CENARIO-02

#### Identificação

- **Código:** `MF-CENARIO-02`
- **Nome:** `Primeiro Emprego`
- **Objetivo:** `Validar transição entre vida financeira inicial e começo de estabilidade operacional.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `640`
- **Score Final:** `640`
- **Classificação:** `Atenção`
- **Risco:** `Risco Moderado-Alto`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `600`
- **Faixa aceitável:** `560-650`
- **Diferença:** `40`
- **Status:** `Aprovado`

#### Justificativa Humana

A massa reconstruída representa o início da estabilidade operacional, com fluxo positivo, ausência de inadimplência, margem mensal reduzida e reserva insuficiente.

#### Indicadores Responsáveis

- `Fluxo de Caixa`
- `Liquidez e Reserva`
- `Inadimplência`

#### Decisão da Auditoria

Preservar como controle para a transição ao primeiro emprego.

### MF-CENARIO-03

#### Identificação

- **Código:** `MF-CENARIO-03`
- **Nome:** `CLT Organizado`
- **Objetivo:** `Validar perfil saudável de média renda com disciplina consistente.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `710`
- **Score Final:** `710`
- **Classificação:** `Bom`
- **Risco:** `Risco Moderado`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `750`
- **Faixa aceitável:** `710-790`
- **Diferença:** `-40`
- **Status:** `Aprovado`

#### Justificativa Humana

Há renda estável, ausência de dívidas e reserva de cerca de dois meses, mas aproximadamente 91% da renda está comprometida e a formação de reserva é lenta. A referência anterior era otimista.

#### Indicadores Responsáveis

- `Comprometimento da Renda`
- `Liquidez e Reserva`
- `Capacidade de Formação de Reserva`

#### Decisão da Auditoria

O piso gradual de cobertura levou o resultado a 710, limite inferior da faixa. Manter como controle da reserva parcial.

### MF-CENARIO-04

#### Identificação

- **Código:** `MF-CENARIO-04`
- **Nome:** `Alta Renda Forte`
- **Objetivo:** `Validar cenário de baixo risco e alta maturidade financeira.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `870`
- **Score Final:** `870`
- **Classificação:** `Muito Bom`
- **Risco:** `Risco Baixo`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `910`
- **Faixa aceitável:** `870-950`
- **Diferença:** `-40`
- **Status:** `Aprovado`

#### Justificativa Humana

O perfil combina alta capacidade de economia, patrimônio expressivo e ausência de dívidas. A reserva líquida cobre aproximadamente 2,7 meses de despesas, o que limita a avaliação de excelência.

#### Indicadores Responsáveis

- `Fluxo de Caixa`
- `Liquidez e Reserva`
- `Patrimônio`

#### Decisão da Auditoria

Preservar como controle de perfil muito saudável, com reserva ainda incompleta.

### MF-CENARIO-05

#### Identificação

- **Código:** `MF-CENARIO-05`
- **Nome:** `Alta Renda Caos`
- **Objetivo:** `Validar risco moderado-alto em perfil de renda alta com disciplina fraca.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `320`
- **Score Final:** `170`
- **Classificação:** `Muito Crítico`
- **Risco:** `Risco Muito Alto`
- **Penalidade Total:** `150`

#### Avaliação Humana

- **Nota considerada justa:** `180`
- **Faixa aceitável:** `150-250`
- **Diferença:** `-10`
- **Status:** `Aprovado`

#### Justificativa Humana

A renda elevada convive com déficit persistente, patrimônio negativo e deterioração financeira.

#### Indicadores Responsáveis

- `Fluxo de Caixa`
- `Patrimônio`
- `Persistência temporal`

#### Decisão da Auditoria

Preservar como controle contra falsos positivos associados à renda elevada.

### MF-CENARIO-06

#### Identificação

- **Código:** `MF-CENARIO-06`
- **Nome:** `Dívida Organizada`
- **Objetivo:** `Validar cenário de dívida relevante sem inadimplência ativa.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `500`
- **Score Final:** `460`
- **Classificação:** `Crítico`
- **Risco:** `Risco Alto`
- **Penalidade Total:** `40`

#### Avaliação Humana

- **Nota considerada justa:** `550`
- **Faixa aceitável:** `500-600`
- **Diferença:** `-90`
- **Status:** `Recalibrar`

#### Justificativa Humana

O patrimônio líquido negativo expressivo e a reserva insuficiente justificam cautela. O fluxo positivo e o cumprimento das obrigações indicam capacidade de recuperação.

#### Indicadores Responsáveis

- `Endividamento e Obrigações`
- `Fluxo de Caixa`
- `Patrimônio`
- `Liquidez e Reserva`

#### Decisão da Auditoria

O resultado subiu a 460 com a redução condicionada da penalidade. Avaliar separadamente a falta do ativo do veículo na massa registrada.

### MF-CENARIO-07

#### Identificação

- **Código:** `MF-CENARIO-07`
- **Nome:** `Atraso Leve`
- **Objetivo:** `Validar inadimplência leve sem colapso completo do score.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `520`
- **Score Final:** `500`
- **Classificação:** `Crítico`
- **Risco:** `Risco Alto`
- **Penalidade Total:** `20`

#### Avaliação Humana

- **Nota considerada justa:** `500`
- **Faixa aceitável:** `450-550`
- **Diferença:** `0`
- **Status:** `Aprovado`

#### Justificativa Humana

A massa reconstruída apresenta fluxo e patrimônio líquido positivos, reserva reduzida e atraso pontual de R$ 270 por até seis dias. A referência anterior era severa para esse perfil.

#### Indicadores Responsáveis

- `Inadimplência`
- `Fluxo de Caixa`
- `Liquidez e Reserva`

#### Decisão da Auditoria

A calibração gradual do atraso levou o cenário a 500. Manter como controle de proporcionalidade e comparar com atraso grave.

### MF-CENARIO-08

#### Identificação

- **Código:** `MF-CENARIO-08`
- **Nome:** `Atraso Grave`
- **Objetivo:** `Validar cenário de risco alto por inadimplência grave e pouca proteção.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `280`
- **Score Final:** `30`
- **Classificação:** `Muito Crítico`
- **Risco:** `Risco Muito Alto`
- **Penalidade Total:** `250`

#### Avaliação Humana

- **Nota considerada justa:** `40`
- **Faixa aceitável:** `0-80`
- **Diferença:** `-10`
- **Status:** `Aprovado`

#### Justificativa Humana

O patrimônio negativo, a ausência de margem operacional relevante e a inadimplência grave caracterizam deterioração extrema.

#### Indicadores Responsáveis

- `Inadimplência`
- `Patrimônio`
- `Fluxo de Caixa`

#### Decisão da Auditoria

Preservar como controle de risco materializado extremo.

### MF-CENARIO-09

#### Identificação

- **Código:** `MF-CENARIO-09`
- **Nome:** `Autônomo com Reserva`
- **Objetivo:** `Validar perfil volátil com proteção financeira madura.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `750`
- **Score Final:** `750`
- **Classificação:** `Bom`
- **Risco:** `Risco Moderado`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `700`
- **Faixa aceitável:** `660-760`
- **Diferença:** `50`
- **Status:** `Aprovado`

#### Justificativa Humana

A massa reconstruída representa renda volátil, parcialmente compensada pela reserva, pela ausência de dívidas e pela disciplina. A atividade autônoma, por si só, não reduz a avaliação.

#### Indicadores Responsáveis

- `Liquidez e Reserva`
- `Fluxo de Caixa`
- `Planejamento e Disciplina`

#### Decisão da Auditoria

Preservar como controle de renda variável com proteção financeira.

### MF-CENARIO-10

#### Identificação

- **Código:** `MF-CENARIO-10`
- **Nome:** `Autônomo sem Reserva`
- **Objetivo:** `Validar risco elevado em perfil volátil sem colchão financeiro.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `280`
- **Score Final:** `130`
- **Classificação:** `Muito Crítico`
- **Risco:** `Risco Muito Alto`
- **Penalidade Total:** `150`

#### Avaliação Humana

- **Nota considerada justa:** `180`
- **Faixa aceitável:** `130-230`
- **Diferença:** `-50`
- **Status:** `Aprovado`

#### Justificativa Humana

Déficits persistentes, patrimônio negativo e reserva insuficiente indicam trajetória insustentável. A ausência de inadimplência diferencia o caso da deterioração extrema.

#### Indicadores Responsáveis

- `Fluxo de Caixa`
- `Patrimônio`
- `Liquidez e Reserva`
- `Persistência temporal`

#### Decisão da Auditoria

Preservar como controle de déficit persistente sem inadimplência materializada.

### MF-CENARIO-11

#### Identificação

- **Código:** `MF-CENARIO-11`
- **Nome:** `Família Financiada`
- **Objetivo:** `Validar cenário familiar com obrigações elevadas, mas sob controle.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `650`
- **Score Final:** `650`
- **Classificação:** `Atenção`
- **Risco:** `Risco Moderado-Alto`
- **Penalidade Total:** `0`

#### Avaliação Humana

- **Nota considerada justa:** `700`
- **Faixa aceitável:** `650-750`
- **Diferença:** `-50`
- **Status:** `Aprovado`

#### Justificativa Humana

A família tem patrimônio líquido positivo, financiamento patrimonial adimplente e capacidade de economia, mas dispõe de reserva inferior a um mês de despesas.

#### Indicadores Responsáveis

- `Endividamento e Obrigações`
- `Patrimônio`
- `Liquidez e Reserva`

#### Decisão da Auditoria

Preservar como controle de financiamento patrimonial em dia com vulnerabilidade de liquidez.

### MF-CENARIO-12

#### Identificação

- **Código:** `MF-CENARIO-12`
- **Nome:** `Patrimônio Alto com Fluxo Ruim`
- **Objetivo:** `Validar cenário em que riqueza acumulada não mascara deterioração operacional.`

#### Resultado histórico registrado

- **Modelo do Motor:** `mf-score-v2.6-1000`
- **Score Base:** `400`
- **Score Final:** `310`
- **Classificação:** `Muito Crítico`
- **Risco:** `Risco Muito Alto`
- **Penalidade Total:** `90`

#### Avaliação Humana

- **Nota considerada justa:** `420`
- **Faixa aceitável:** `370-470`
- **Diferença:** `-110`
- **Status:** `Recalibrar`

#### Justificativa Humana

O patrimônio líquido elevado amplia a capacidade potencial de recuperação. Déficit operacional persistente e baixa liquidez ainda expõem o usuário a risco relevante.

#### Indicadores Responsáveis

- `Patrimônio`
- `Fluxo de Caixa`
- `Liquidez e Reserva`
- `Endividamento e Obrigações`
- `Persistência temporal`

#### Decisão da Auditoria

O teto gradual elevou o resultado a 310. O déficit persistente e a baixa liquidez seguem relevantes. A distância até a faixa permanece em 60 pontos.

## Resumo Geral

### Comparação v2.5 e v2.6 na Revisão 2

Referência em 31/12/2026, mesmos 12 cenários e mesmas notas e faixas humanas. Usuários reais foram excluídos.

| Cenário | V2.5 | V2.6 | Nota humana | Faixa | V2.6 |
| --- | ---: | ---: | ---: | --- | --- |
| `MF-CENARIO-01` | 820 | 820 | 780 | 760-820 | Dentro |
| `MF-CENARIO-02` | 640 | 640 | 600 | 560-650 | Dentro |
| `MF-CENARIO-03` | 690 | 710 | 750 | 710-790 | Dentro |
| `MF-CENARIO-04` | 870 | 870 | 910 | 870-950 | Dentro |
| `MF-CENARIO-05` | 170 | 170 | 180 | 150-250 | Dentro |
| `MF-CENARIO-06` | 440 | 460 | 550 | 500-600 | Fora |
| `MF-CENARIO-07` | 390 | 500 | 500 | 450-550 | Dentro |
| `MF-CENARIO-08` | 30 | 30 | 40 | 0-80 | Dentro |
| `MF-CENARIO-09` | 750 | 750 | 700 | 660-760 | Dentro |
| `MF-CENARIO-10` | 130 | 130 | 180 | 130-230 | Dentro |
| `MF-CENARIO-11` | 650 | 650 | 700 | 650-750 | Dentro |
| `MF-CENARIO-12` | 270 | 310 | 420 | 370-470 | Fora |

A aderência passou de 8/12 (66,67%) para 10/12 (83,33%) e o erro absoluto médio de 60,00 para 44,17 pontos. A maior distância até a nota humana caiu de 150 para 110 pontos. Os oito controles preservaram os scores. Os cenários 06 e 12 ficaram 40 e 60 pontos abaixo dos limites, respectivamente. Veja os experimentos em [MF_SCORE_AUDIT.md](MF_SCORE_AUDIT.md).

### Comparação histórica das referências humanas na v2.5

| Cenário | Score v2.5 | Nota anterior | Nota atual | Faixa atual | Diferença absoluta | Distância até a faixa | Situação atual |
| --- | ---: | ---: | ---: | --- | ---: | ---: | --- |
| `MF-CENARIO-01` | 820 | 780 | 780 | 760-820 | 40 | 0 | Aprovado |
| `MF-CENARIO-02` | 640 | 600 | 600 | 560-650 | 40 | 0 | Aprovado |
| `MF-CENARIO-03` | 690 | 800 | 750 | 710-790 | 60 | 20 | Aprovado com ressalvas |
| `MF-CENARIO-04` | 870 | 930 | 910 | 870-950 | 40 | 0 | Aprovado |
| `MF-CENARIO-05` | 170 | 180 | 180 | 150-250 | 10 | 0 | Aprovado |
| `MF-CENARIO-06` | 440 | 620 | 550 | 500-600 | 110 | 60 | Recalibrar |
| `MF-CENARIO-07` | 390 | 320 | 500 | 450-550 | 110 | 60 | Recalibrar |
| `MF-CENARIO-08` | 30 | 40 | 40 | 0-80 | 10 | 0 | Aprovado |
| `MF-CENARIO-09` | 750 | 700 | 700 | 660-760 | 50 | 0 | Aprovado |
| `MF-CENARIO-10` | 130 | 220 | 180 | 130-230 | 50 | 0 | Aprovado |
| `MF-CENARIO-11` | 650 | 720 | 700 | 650-750 | 50 | 0 | Aprovado |
| `MF-CENARIO-12` | 270 | 500 | 420 | 370-470 | 150 | 100 | Recalibrar |

A faixa inclui seus limites. A diferença absoluta mede a distância até a nota humana, enquanto a distância até a faixa é zero para resultados aceitos e mede os pontos até o limite mais próximo para os demais.

| Métrica com os mesmos 12 scores de 31/12/2026 | Revisão 1 | Revisão 2 |
| --- | ---: | ---: |
| Dentro da faixa | 5/12 (41,67%) | 8/12 (66,67%) |
| Erro absoluto médio | 80,00 | 60,00 |
| Maior divergência absoluta | 230 (cenário 12) | 150 (cenário 12) |

A comparação reaplica as duas réguas humanas aos mesmos scores e inclui os 12 cenários após a reconstrução. A melhora de aderência decorre da revisão das referências humanas. Na Revisão 1, os cenários 02, 07 e 09 eram excluídos das métricas oficiais da época. Aqui suas referências anteriores foram reaplicadas para manter a amostra comparável.

Os controles 01, 02, 04, 05, 08, 09, 10 e 11 ficaram dentro da faixa. Os cenários 01, 04, 10 e 11 atingiram exatamente um dos limites. O cenário 03 segue fora da faixa com ressalvas pelo critério de até 30 pontos. Os cenários 12, 06 e 07 ultrapassam essa tolerância.

Os scores de 07 e 08 são 390 e 30 nesta execução. Na rodada anterior à Revisão 2, após a reconstrução, esses cenários haviam registrado 380 e 0. Cada nova rodada deve registrar o resultado efetivamente calculado na respectiva data.

## Acompanhamento após a v2.6

Os cenários 03 e 07 passam a integrar o acompanhamento de regressão. As divergências residuais dos cenários 06 e 12 seguem documentadas em [MF_SCORE_AUDIT.md](MF_SCORE_AUDIT.md). A investigação causal anterior permanece no mesmo documento como histórico.

## Histórico da Revisão 1

Tabela de referência e decisões anteriores à reconstrução. As invalidações abaixo pertencem àquela rodada. As justificativas individuais da Revisão 1 permanecem no histórico Git deste documento.

| Cenário | Score v2.4 | Nota humana | Faixa aceitável | Diferença | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| `MF-CENARIO-01` | 720 | 780 | 760-820 | -60 | Recalibrar |
| `MF-CENARIO-02` | 270 | 600 | 560-650 | -330 | Cenário inválido |
| `MF-CENARIO-03` | 570 | 800 | 780-850 | -230 | Recalibrar |
| `MF-CENARIO-04` | 740 | 930 | 900-960 | -190 | Recalibrar |
| `MF-CENARIO-05` | 0 | 180 | 150-250 | -180 | Recalibrar |
| `MF-CENARIO-06` | 350 | 620 | 580-680 | -270 | Recalibrar |
| `MF-CENARIO-07` | 0 | 320 | 280-380 | -320 | Cenário inválido |
| `MF-CENARIO-08` | 0 | 40 | 0-80 | -40 | Aprovado |
| `MF-CENARIO-09` | 520 | 700 | 660-760 | -180 | Cenário inválido |
| `MF-CENARIO-10` | 90 | 220 | 180-280 | -130 | Recalibrar |
| `MF-CENARIO-11` | 420 | 720 | 680-780 | -300 | Recalibrar |
| `MF-CENARIO-12` | 290 | 500 | 450-560 | -210 | Recalibrar |

## Achados da Auditoria Humana da v2.4

1. A `v2.4` corrigiu as principais distorções conceituais da `v2.3`.
2. Os cenários extremos passaram a ser reconhecidos corretamente, mas existe perda de granularidade na parte inferior da escala, com vários cenários terminando em zero ou próximos do piso.
3. Perfis saudáveis ou recuperáveis continuam sendo avaliados com severidade excessiva.
4. Liquidez incompleta ainda reduz fortemente usuários com boa capacidade de recuperação.
5. Dívida organizada e financiamento patrimonial ainda precisam ser melhor diferenciados, numericamente, de dívida de consumo problemática.
6. O pilar `Planejamento` melhorou, mas ainda deve ser observado para não premiar excessivamente configuração sem execução.
7. Alguns cenários da Base de Simulação não representam corretamente o objetivo declarado e devem ser corrigidos antes de se tornarem casos definitivos:
   - `MF-CENARIO-02`
   - `MF-CENARIO-07`
   - `MF-CENARIO-09`
8. Nenhuma conclusão desta auditoria autoriza criação de exceções específicas por cenário.

### Consolidação comparativa histórica da `mf-score-v2.5-1000`

Esta seção resume apenas a leitura comparativa da `v2.5` contra a referência humana já registrada neste benchmark.

As notas humanas, faixas aceitáveis e invalidações de cenários permanecem inalteradas.

#### Resumo dos 9 cenários válidos

| Cenário | Score v2.4 | Score v2.5 | Nota humana | Faixa | Status v2.5 |
| --- | ---: | ---: | ---: | ---: | --- |
| `MF-CENARIO-01` | 720 | 820 | 780 | 760-820 | Dentro da faixa |
| `MF-CENARIO-03` | 570 | 690 | 800 | 780-850 | Fora da faixa |
| `MF-CENARIO-04` | 740 | 870 | 930 | 900-960 | Fora da faixa |
| `MF-CENARIO-05` | 0 | 170 | 180 | 150-250 | Dentro da faixa |
| `MF-CENARIO-06` | 350 | 440 | 620 | 580-680 | Fora da faixa |
| `MF-CENARIO-08` | 0 | 0 | 40 | 0-80 | Dentro da faixa |
| `MF-CENARIO-10` | 90 | 130 | 220 | 180-280 | Fora da faixa |
| `MF-CENARIO-11` | 420 | 650 | 720 | 680-780 | Fora da faixa |
| `MF-CENARIO-12` | 290 | 270 | 500 | 450-560 | Fora da faixa |

#### Métricas oficiais da `v2.5`

- cenários válidos dentro da faixa:
  - `v2.4`: `1/9`
  - `v2.5`: `3/9`
- diferença absoluta média:
  - `v2.4`: `178,89`
  - `v2.5`: `92,22`
- redução percentual do erro médio: `48,45%`
- maior melhoria: `MF-CENARIO-11`
- regressão observada: `MF-CENARIO-12`

#### Cenários inválidos mantidos fora da métrica oficial

| Cenário | Score v2.5 | Situação |
| --- | ---: | --- |
| `MF-CENARIO-02` | 380 | Continua inválido para calibração definitiva |
| `MF-CENARIO-07` | 170 | Continua inválido para calibração definitiva |
| `MF-CENARIO-09` | 670 | Continua inválido para calibração definitiva |

O detalhamento completo dessa auditoria comparativa fica centralizado em `docs/MF_SCORE_AUDIT.md`.

## Governança do Benchmark

O benchmark passa a ser a principal referência de calibração do `MF Score`.

Toda alteração de:

- indicadores;
- pilares;
- pesos;
- penalizações;
- classificações;
- textos;
- regras críticas;
- fórmulas;

deverá obrigatoriamente ser validada contra todos os cenários oficiais.

O objetivo da calibração não é reproduzir exatamente um número, mas manter o resultado dentro da faixa considerada aceitável pela auditoria humana.

Toda futura versão do `MF Score` deverá informar:

- score por cenário;
- diferença em relação à referência;
- quantidade de cenários dentro da faixa;
- regressões;
- melhorias;
- cenários ainda inválidos.

Sempre que houver mudança no motor:

- todos os cenários deverão ser reexecutados;
- o benchmark deverá ser atualizado;
- qualquer regressão deverá ser registrada.

Nenhuma alteração do motor poderá ser considerada concluída sem atualização deste documento.

## Relação com a documentação oficial

Este benchmark complementa:

- `docs/MF_SCORE.md`
- `docs/MF_SCORE_AUDIT.md`
- `docs/MF_SCORE_VALIDATION.md`

Ele não substitui esses documentos.

Seu papel é registrar a expectativa humana oficial sobre o comportamento do motor diante dos cenários de referência do projeto.
