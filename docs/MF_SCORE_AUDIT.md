# Auditoria do MF Score

## Auditoria global de sensibilidade — 31/12/2026

Referência `mf-score-v2.6-1000` do commit `1698fe8`, com os 12 cenários da Revisão 2, sem usuários reais. O console temporário das auditorias anteriores carregou os repositórios em modo sem rastreamento. As variações foram aplicadas em memória e passaram pelos 13 calculadores de indicadores, pelo construtor do contexto complementar e pelo serviço de Saúde Financeira. As fórmulas experimentais ficaram em cópias locais do console ou foram medidas por substituição da contribuição afetada. O motor oficial, o histórico, a massa e as referências humanas permanecem intactos.

Foram executadas **5.940 avaliações de contexto** (495 por cenário) e **1.200 avaliações de pesos** (100 distribuições × 12), totalizando **7.140 casos avaliados**, sem somar as reexecuções, calibrações candidatas ou leituras intermediárias. A grade por contexto teve 72 verificações de referência e ausência de dados, 480 de fluxo e persistência, 516 de reserva e meta, 432 de passivos, 408 de ativos/patrimônio, 444 de horizontes, 180 de planejamento e 3.408 de atraso, cura e reincidência. Os 12 baselines bateram com o benchmark e os 12 pares repetidos foram idênticos para valores, status, pilares e score. Nenhuma nota saiu das escalas de 0–100 ou 0–1000.

### Achados por pilar, indicador e gravidade

| Ordem | Classificação | Resultado confirmado | Referência |
| --- | --- | --- | --- |
| 1 | Erro lógico | Com R$ 4.489 de despesa no cenário 06, renda zero dá economia percentual 0% e comprometimento 100%, Fluxo 42 e score 300. Com R$ 52 de receita, a economia é −8.532,69%, o comprometimento 8.632,69%, Fluxo 6 e score 190. A economia em reais melhora de −4.489 para −4.437. Todos os 12 contextos exibiram a inversão 0 → 1% da receita original no pilar. | [ConstruirDadosReferencia](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L74) |
| 2 | Erro lógico temporal | Uma despesa vencida em D−5 e paga em D+1, D+89, D+90 ou D+91 é considerada cura na data D. No contexto do 03, a regra retorna 740 com penalidade de cura de 5; tratando a despesa como ainda pendente em D, resulta 610. A janela verifica o limite inferior e não o superior. | [AvaliarHistoricoAtrasos](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ConstrutorContextoComplementarMfScoreFinanceiro.cs#L238) |
| 3 | Erro matemático e calibragem | No 06, a exposição cai de 31,33% para 23,92% quando o veículo cresce de R$ 26 mil para R$ 35 mil. Endividamento cai 82 → 78 pelo teto condicionado a exposição ≤25% e pressão de 30 dias ≥80%; o score cai 620 → 610. Os tetos de exposição ≤5% e ≤25% também causam inversões nos passivos do 01, 06, 07 e 11. Um financiamento de R$ 500, contra R$ 100, elevou o pilar de 82 para 91 no 01. | [CalcularNotaEndividamento](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L187) |
| 4 | Erro lógico no denominador | Com dívida e nenhum ativo, a exposição recebe 100%. No 06, acrescentar R$ 44,89 a uma reserva zerada faz a exposição saltar de 100% a 20.271,78%, Endividamento cair de 58 a 43 e o score de 460 a 430. A reserva não perdeu valor e Liquidez continuou em 18. | [ConstruirDadosReferencia](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L136) |
| 5 | Erro lógico no piso de Patrimônio | O piso 60 dispara quando o patrimônio líquido e o percentual da meta valem zero, mesmo com ativos e passivos existentes. Com o mesmo passivo no contexto do 06, patrimônio de −R$ 1, R$ 0 e +R$ 1 gera 510, 600 e 560. Todos os contextos repetiram a queda de zero para positivo. O indicador já distingue ponto de partida sem ativos e passivos. | [CalcularPilarPatrimonio](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L237), [PatrimonioLiquidoIndicador](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/Indicadores/PatrimonioLiquidoIndicador.cs#L10) |
| 6 | Problema de calibração | A regra de formação rápida com reserva exatamente zero é frágil. No 01, a primeira fração de reserva (0,01 mês) reduz Liquidez 50 → 38. O score sobe de 750 para 770 porque o novo ativo também melhora Patrimônio. No 03, reduzir despesa de R$ 4 mil para zero (receita de R$ 10 mil) eleva Fluxo 98 → 100, mas Liquidez cai de 64 para 50, pois a reserva ideal tem denominador zero. O score cai 830 → 810. | [CalcularNotaLiquidez](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L7), [ConstruirDadosReferencia](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L104) |
| 7 | Qualidade de dados e limite de projeção | A base do 06 descreve financiamento de veículo sem o ativo correspondente. Os horizontes acumulados usam o mesmo conjunto de lançamentos e recebem 30/15/6/4% no pilar. Com um mês futuro, receitas pontuais dão 90% nos quatro indicadores. Marcando a receita como fixa, dão 90/30/15/7,5%, já que as despesas não recebem extensão simétrica. Registrar mais competências então pode elevar a pressão sem que o perfil econômico mude. | [GeradorBaseSimulacaoMfScoreService](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/../../../MinhasFinancas.Application/Services/GeradorBaseSimulacaoMfScoreService.cs#L877), [IndicadoresFinanceirosService](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L199) |
| 8 | Problema de calibração | Mantendo R$ 9.500 de reserva e 2,01 meses de cobertura no 03, mudar a meta de 1 para 2, 3 e 6 meses reduz o score de 850 para 830, 770 e 710. O piso da v2.6 estabiliza o resultado para metas de 6 a 60 meses no mesmo caso. A proteção física permanece constante; o prazo e a meta afetam simultaneamente Liquidez e parte da consistência de Planejamento. | [CalcularPilarLiquidezEReserva](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L156), [CalcularPilarPlanejamentoEDisciplina](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L274) |
| 9 | Limitação conhecida e comportamento parcialmente coerente | Planejamento responde à execução, mas a média dos sinais opcionais pode reduzir a nota ao iniciar um compromisso: no 04, sem compromisso / em andamento / concluído dão 92/84/89 no pilar e 880/870/880 no final. Um objetivo prioritário isolado em andamento e concluído dá a mesma nota no exemplo, pois os respectivos bônus valem 15. No 03, configurar 0 a 5 parâmetros no teste resultou em 55/65/69/67/71/76 no pilar, com efeitos conjuntos da meta de economia e reserva. O custo de informação incompleta também limita a nota. | [AvaliarPlanoEstrategico e AvaliarCompromissosFinanceiros](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ConstrutorContextoComplementarMfScoreFinanceiro.cs#L169), [CalcularPilarPlanejamentoEDisciplina](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L274) |

**Cobertura dos 13 indicadores.** Economia Mensal manteve a diferença receita–despesa e o sinal em moeda na grade, enquanto Percentual de Economia e Comprometimento da Renda exibiram a inversão em renda zero. Reserva Atual acompanhou o valor líquido; Reserva Ideal acompanhou a meta e as despesas; Capacidade de Formação reproduziu prazo estimado, saturação e o sentinela 999 em déficit. Cobertura do 01 em 0/0,5/1/1,5/2/3/6/9/12 meses deu Liquidez 50/50/60/68/76/92/100/100/100 na configuração original do cenário. A saturação em 100 a partir de seis meses nesse exemplo é coerente com meta e superávit, com perda esperada de granularidade acima do objetivo. Exposição a Dívidas distinguiu os tipos (consumo 100%, obrigação estrutural 60%, financiamento 35%) e saturou em nota 0 a partir de 180% de exposição; a exceção com ativos zerados é o achado 4. Patrimônio Líquido acompanhou os saldos, e Percentual do Patrimônio-Alvo acompanhou a meta. No 03 a meta de R$ 1 mil a R$ 10 mil fez esse percentual cair de 950 para 95, e o score de 720 para 710. Os quatro indicadores futuros respeitaram suas janelas de vencimento, mas a cobertura incompleta limitou a interpretação dos percentuais.

**Fluxo e limites de dados.** A grade de margens de −100% a +100% não mostrou queda do próprio pilar por melhora de margem na amostra, embora o score tenha caído em cinco contextos no extremo de despesa zero por interação com Liquidez. No 03, margem −1%, 0% e +1% deu Fluxo 42/44/47 e score 540/560/580. Comparar renda estável e alternada com mesma média de R$ 5 mil, mas renda do último mês de R$ 5 mil versus R$ 2 mil, deu 630 e 390 no 12. A diferença observada mede competência e déficit, sem isolar efeito próprio da volatilidade. Sem dados (sem lançamentos, ativos, passivos ou perfil), Endividamento chega a 100 e score a 520, já descontados 30 de dados insuficientes. Trata-se de risco de interpretação por falta de evidência, e não de solvência comprovada.

### Penalizações, arredondamento e interações

- **Persistência:** déficit controlado no 12 por 1/2/3/5/6/11/12 meses gerou penalidades 10/30/50/50/70/70/90 e finais 470/450/430/430/410/410/390. O primeiro mês positivo após a sequência removeu integralmente essa penalidade. No teste de recuperação também se retiraram lançamentos futuros para isolar a competência; o score 720 inclui esse efeito de janela e não deve ser atribuído somente à cura do déficit.
- **Inadimplência:** em um contexto do 07 com superávit e atraso de 6% da renda, os scores foram 670 sem atraso, 630 em um dia, 520 no sexto e sétimo, 470 no oitavo, 360 no 30º, 290 no 31º e 60º, e 230 no 61º. Com déficit, sem atraso e nas mesmas primeiras fronteiras o score foi 430/400/350/350/310. Os saltos de 40 e 60 da penalidade explícita permanecem mesmo com os pilares graduados. Reincidência usa competências distintas e soma 10 ou 20; a cura usa 5 ou 10. Os ensaios de recorrência deslocaram vencimentos e recalcularam também saldo e nível, portanto seu efeito total não é apenas o adicional de reincidência.
- **Patrimônio e dados:** a penalidade de patrimônio negativo foi 60, ou 40 quando elegível pelo histórico de três competências positivas. Cenário 08 manteve 250 de penalidades na referência (60 patrimonial e 190 de inadimplência com reincidência). Dados insuficientes aplicaram 30. A sobreposição Fluxo/Planejamento/penalidade mede sinais diferentes, mas os testes confirmam soma de efeitos pelo mesmo evento de atraso ou déficit. Recomenda-se corrigir as inversões e a referência temporal antes de reavaliar a intensidade.
- **Arredondamento:** curvas de pilar usam arredondamento para longe de zero no empate. O agregado usa arredondamento para o par antes da escala, e novamente após deduzir penalidades normalizadas. Uma penalidade nominal de 5 pode alterar o final em 0 ou 10 conforme o empate e a base. O piso em zero agrupa alguns casos graves; preservar essa distinção fora do piso é mais importante do que perseguir igualdade com a nota humana. Fontes: [CalcularMfScore](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L59) e [MontarIndicadoresCriticos](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L417).

### Experimentos e critérios de homologação

A coluna **Fronteiras zero** combina duas correções para teste: sem renda e com despesa, usar −40%/150% como entradas saturadas e neutralizar a contribuição da meta em déficit extremo (Fluxo 0 na faixa com margem ≤−40% e comprometimento ≥150%); com dívida e sem ativos, saturar a exposição em 180% para a curva. Valores para apresentação devem distinguir **não mensurável** de percentuais reais. A primeira tentativa de apenas trocar os percentuais por −40/150 ainda deixou Fluxo 24 na renda zero, acima de 6 com renda mínima, e foi rejeitada. A segunda eliminou a inversão da fronteira 0 → 1% nos 12 scores avaliados, mas a borda da categoria extremo deve ser substituída por continuidade antes de entrar no motor.

A coluna **Piso patrimonial** restringe a nota neutra de 60 ao ponto de partida sem ativos nem passivos. No 06, os resultados de −R$ 1, zero e +R$ 1 passam de 510/600/560 para 510/550/560. **Data da quitação** trata como pendente, na data de referência, um lançamento liquidado depois dela. Isso corrige a antecipação em todos os contextos testados. Fixar também o limite superior da janela de cura e preservar os campos originais dos lançamentos são requisitos da implementação definitiva.

O experimento **Tetos contínuos** substituiu os dois tetos condicionados a exposição ≤5% ou ≤25% por desconto interpolado de 0 a 4 na pressão de 30 dias entre 60% e 95%, independente da exposição. O caso 06 com veículo de R$ 26 mil e R$ 35 mil passa de 620/610 para 610/620, mas os controles 01 e 10 saem da faixa. **Combinado** é esse experimento com a primeira hipótese de denominadores (−40/150/180). Preservou as mesmas regressões de referência e não é candidato à promoção.

| Cenário | Oficial v2.6 | Fronteiras zero | Piso patrimonial | Data da quitação | Tetos contínuos | Combinado |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 820 | 820 | 820 | 820 | 850 | 850 |
| 02 | 640 | 640 | 640 | 640 | 650 | 650 |
| 03 | 710 | 710 | 710 | 710 | 720 | 720 |
| 04 | 870 | 870 | 870 | 870 | 870 | 870 |
| 05 | 170 | 170 | 170 | 170 | 160 | 160 |
| 06 | 460 | 460 | 460 | 460 | 450 | 450 |
| 07 | 500 | 500 | 500 | 500 | 500 | 500 |
| 08 | 30 | 30 | 30 | 30 | 30 | 30 |
| 09 | 750 | 750 | 750 | 750 | 750 | 750 |
| 10 | 130 | 130 | 130 | 130 | 120 | 120 |
| 11 | 650 | 650 | 650 | 650 | 650 | 650 |
| 12 | 310 | 310 | 310 | 310 | 310 | 310 |

Os três primeiros protótipos isolados manteriam **10/12, erro 44,17 e oito controles**, pois atuam em fronteiras ausentes na referência. Tetos contínuos e seu combinado ficaram em **8/12, erro 49,17 e seis controles**. Para a próxima tentativa, testar desconto entre 0 e 4 com ativação atenuada em pressão de 90 dias, sobre a mesma grade, exigindo ausência de inversão na exposição e recuperação dos controles. Para Liquidez, testar a extensão gradual do piso 50 da reserva em formação rápida nos primeiros 10 pontos percentuais de progresso; distinguir despesa realmente zero de despesa não informada. Na ausência de dados suficientes, testar marcar o resultado como não comparável para fins de homologação e impedir uso como sinal de aprovação. Para os saltos de atraso, testar rampas de pelo menos sete dias, com valores extremos mantidos, e executar grade cruzada de dias, materialidade, reincidência e cura. Essas alternativas ainda não foram medidas como correções completas.

### Pesos globais

Foram transferidos 1 a 5 pontos percentuais entre cada par dirigido de pilares, mantendo a soma em 100%. Dos 100 vetores, 25 conservaram os oito controles. O erro absoluto médio variou de 39,17 a 56,67. O melhor erro nominal (30/22/20/15/13) tirou 01 e 02 da faixa, com 8/12 aprovados. Transferir cinco pontos de Fluxo para Planejamento (25/25/20/15/15) deu 10/12 e erro 40, mas elevou 05, 08 e 10 em dez pontos sem mudança de risco ou comportamento desses perfis. Transferir cinco de Fluxo para Patrimônio deu 360 ao 12, reduziu 06 a 430 e tirou 10 da faixa. Recomenda-se manter **30/25/20/15/10**: alterar pesos para compensar erros de fronteira aumentaria a influência da configuração ou de patrimônio ilíquido sem corrigir a origem.

**Parecer.** Manter a v2.6 como referência e condicionar a homologação final à correção e reteste dos quatro primeiros grupos de inversão/tempo (renda e ativos zerados, data de quitação, saldo patrimonial nulo e interação dos tetos de exposição). Usar os 12 baselines, as comparações pareadas e os controles sobre atraso grave. A amostra de grade é finita; não demonstra monotonicidade global nem generalização para dados reais. Uma eventual alteração da massa do 06 exige decisão separada. Os achados de meta, planejamento, projeção incompleta e degraus explícitos ficam como testes de pressão, a serem promovidos a correção apenas se a próxima validação mostrar impacto material na homologação.

## V2.6 — Calibração numérica e validação final

Execução de 31/12/2026, sobre a Revisão 2 e os 12 usuários sintéticos persistidos. O console temporário leu os mesmos repositórios sem rastreamento e sem gravar dados. A v2.5 foi reproduzida com as classes do commit anterior, e a v2.6 foi executada pelo motor atualizado. Para isolar os ajustes em dezembro, foram substituídos apenas o pilar ou a penalidade correspondente sobre a base v2.5, antes de reaplicar a ponderação. Nos perfis elegíveis desta amostra, os sinais das quatro mudanças não se cruzaram. A execução conjunta passou pelos serviços de domínio na íntegra.

| Cenário | V2.5 | Pressão isolada | Recuperação isolada | Atraso isolado | Reserva isolada | V2.6 conjunta |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 820 | 820 | 820 | 820 | 820 | 820 |
| 02 | 640 | 640 | 640 | 640 | 640 | 640 |
| 03 | 690 | 690 | 690 | 690 | 710 | 710 |
| 04 | 870 | 870 | 870 | 870 | 870 | 870 |
| 05 | 170 | 170 | 170 | 170 | 170 | 170 |
| 06 | 440 | 440 | 460 | 440 | 440 | 460 |
| 07 | 390 | 390 | 390 | 500 | 390 | 500 |
| 08 | 30 | 30 | 30 | 30 | 30 | 30 |
| 09 | 750 | 750 | 750 | 750 | 750 | 750 |
| 10 | 130 | 130 | 130 | 130 | 130 | 130 |
| 11 | 650 | 650 | 650 | 650 | 650 | 650 |
| 12 | 270 | 310 | 270 | 270 | 270 | 310 |

### Decisões e testes de fronteira

1. **Pressão futura.** O teto de Endividamento desce de 100 a partir de 120% para 32 em 135%, usando o menor valor entre 30 e 90 dias. Em perfil adimplente, com patrimônio líquido positivo e exposição ponderada até 20%, o teto terminal é 55. Entre 20% e 25% de exposição, o alívio diminui linearmente. Sem patrimônio positivo ou na presença de atraso, o alívio não se aplica no cálculo do extremo com atraso. Rejeitou-se acionar um teto fixo já em 120%. Variando ambas as pressões no contexto do 12 de 119,99% para 120%, 120,01%, 125%, 130%, 135% e 140%, a nota do pilar foi 70, 70, 70, 68, 65, 55 e 55. O déficit e a penalidade temporal de 90 foram preservados.
2. **Dívida organizada.** A penalidade de patrimônio líquido negativo cai de 60 para 40 quando há superávit em três competências mensais consecutivas, incluindo a atual, e ausência de inadimplência ativa. Um mês positivo com histórico insuficiente manteve 60 pontos e score 440; o contexto original, com três meses positivos, passou a 460. Rejeitou-se a redução por um único mês ou para todo patrimônio negativo. Em memória, a adição de um automóvel ilíquido de R$ 15 mil, R$ 26 mil e R$ 35 mil produziu 500, 620 e 610 na v2.5 e 520, 620 e 610 na v2.6. A reserva ficou igual. O valor do veículo altera solvência e exposição, e confirma que a massa sem veículo explica parte do desvio. A queda de 620 para 610 já existia na v2.5, quando a menor exposição aciona o teto de 78 por obrigações elevadas. O teste preservou a massa persistida.
3. **Atraso leve.** Para níveis 1 e 2, cada pilar afetado aproxima gradualmente sua nota do extremo anterior de inadimplência. O fator usa o maior sinal entre dias (0/6/31 → 0/0,5/1) e materialidade (0%/6%/25% → 0/0,5/1). No nível 1, a materialidade progride durante os primeiros seis dias. Planejamento aplica o mesmo fator ao desconto máximo de 35. Níveis 3 e 4 mantêm a intensidade integral. O candidato de tetos fixos 55/50 e desconto fixo 20 no nível 1 foi preterido porque aplicaria o mesmo degrau desde o primeiro dia. Com os sinais do 07, Fluxo ficou em 55 e Endividamento em 51. Sem atraso, no primeiro dia e no sexto dia, o final foi 630, 590 e 500. Nas fronteiras 7/8, 30/31 e 60/61 dias, foi 500/450, 350/290 e 290/230. Para materialidade de 1%, 9,99%, 10%, 25% e 50,01%, foi 500, 480, 440, 290 e 230. Reincidência em 2/3 meses gerou 490/480; cura recente, 620; e o teste isolado de déficit com atraso leve, 410. As penalidades explícitas permanecem em degraus por nível e explicam parte dos saltos residuais. O nível grave original do controle 08 permaneceu em 30 pontos.
4. **Reserva parcial.** A cobertura já calculada alimenta um piso progressivo de 0 a 48 entre um e dois meses, para superávit sem inadimplência ativa. A composição anterior de reserva e prazo permanece acima do piso. Com a meta e o superávit do 03, coberturas de 0,99/1/1,5/1,90/1,99/2/2,01/3 meses dão notas de Liquidez 27/27/33/43/48/48/48/68. Rejeitou-se o acionamento binário em dois meses. A nota pode continuar limitada pela reserva e pelos tetos aplicáveis em déficit ou atraso.

### Competências e parecer

Com atraso de um dia, materialidades de 9,99%, 10%, 24,99%, 25%, 50% e 50,01% produziram 590, 550, 350, 290, 290 e 230 pontos. O ajuste final usa a fração de dias até o sexto e reduz progressivamente essa modulação entre 10% e 25% da renda, evitando um salto no fator dos pilares ao passar de nível 1 para 2 pela materialidade. A penalidade explícita continua escalonada.

Na competência de 30/11/2026, as únicas mudanças foram 06 de 460 para 480 e 03 de 710 para 730. Em 31/10/2026, foram 06 de 460 para 480 e 03 de 730 para 760. A comparação nessas datas mantém a massa e os dados patrimoniais disponíveis hoje. Elas são testes de sensibilidade temporal, sem faixas humanas próprias nem reconstrução patrimonial histórica.

Em dezembro, a aderência subiu de 8/12 para 10/12 e o erro absoluto médio caiu de 60,00 para 44,17. Os oito controles mantiveram suas pontuações; a ordem dos 12 cenários por score foi preservada. Os casos 06 e 12 continuam fora da faixa. O efeito dos horizontes parcialmente cobertos sobre outras massas e a inversão preexistente no 06 permanecem pontos de investigação. A amostra comprova a monotonicidade das fronteiras testadas, sem cobrir toda combinação possível de condições e tetos.

A versão `mf-score-v2.6-1000` foi oficializada. A chave de histórico continua incluindo a versão, e a geração ignora uma competência que já tenha registro naquela versão. Os registros antigos não foram reprocessados.

## V2.6, etapa 1 — Diagnóstico causal da Revisão 2

Investigação em 31/12/2026, com data de referência congelada em 31/12/2026. Foram carregados os 12 usuários sintéticos existentes com os repositórios da aplicação e EF sem rastreamento. O diagnóstico executou `IndicadoresFinanceirosService.Calcular`, `ConstrutorContextoComplementarMfScoreFinanceiro.Construir` e `SaudeFinanceiraService.GerarPainel` em um console temporário fora do repositório, sem executar a API, aplicar migrations ou salvar dados. Os 12 scores foram reproduzidos exatamente. As variantes mudaram entidades ou sinais somente em memória. Alterações de fórmula foram estimadas à parte por substituição isolada de nota ou penalidade e reaplicação da composição oficial. A tendência histórica foi omitida do console, pois o motor a calcula depois do score final.

### Composição matemática

Em [SaudeFinanceiraService.CalcularMfScore](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L59), os pesos globais são 30% Fluxo, 25% Liquidez, 20% Endividamento, 15% Patrimônio e 10% Planejamento. As contribuições abaixo estão na escala de 100. A base é `10 × Round(soma ponderada)`. O final é `10 × Clamp(Round(base normalizada − penalidades normalizadas), 0, 100)`. O arredondamento agregado é para o par em empate, como no cenário 02 (64,50 → 64 → 640) e no cenário 10 (27,50 → 28 → 280). Os três pilares numéricos arredondam seus próprios resultados com empate afastado de zero em [CalibradorNumericoMfScore.NormalizarNota](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L365). Patrimônio e Planejamento usam o arredondamento padrão de `Math.Round`. No baseline, a diferença entre base e final coincide com a penalidade explícita nos quatro casos.

| Cenário | Notas na ordem dos pesos | Contribuições ponderadas | Soma | Base | Penalidade | Final |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 12 | 11 / 18 / 32 / 97 / 70 | 3,30 / 4,50 / 6,40 / 14,55 / 7,00 | 35,75 | 360 | 90 | 270 |
| 06 | 76 / 27 / 43 / 25 / 78 | 22,80 / 6,75 / 8,60 / 3,75 / 7,80 | 49,70 | 500 | 60 | 440 |
| 07 | 34 / 24 / 30 / 80 / 67 | 10,20 / 6,00 / 6,00 / 12,00 / 6,70 | 40,90 | 410 | 20 | 390 |
| 03 | 74 / 38 / 78 / 93 / 76 | 22,20 / 9,50 / 15,60 / 13,95 / 7,60 | 68,85 | 690 | 0 | 690 |

### Prioridade 1 — MF-CENARIO-12, patrimônio alto com fluxo ruim

- **Confirmada, deterioração operacional.** R$ 7.200 de receita menos R$ 9.621 de despesas dão déficit de R$ 2.421, economia de −33,625% e comprometimento de 133,625%. Em [CalcularNotaFluxoDeCaixa](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L82), os sinais interpolados são 3,19, 30,00 e 9,83. Pesos de 45%, 20% e 35% dão 10,87. Os tetos de déficit (32) e persistência (38) não reduzem 10,87, que arredonda para 11.
- **Confirmada, liquidez limitada pelo estoque e pela ausência de formação.** R$ 4.400 sobre R$ 57.726 de meta dão 7,62% constituídos e apenas 0,46 mês de despesas. A capacidade é zero na curva pela ausência de superávit. Em [CalcularNotaLiquidez](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L5), 25,62 × 70% + 0 × 30% = 17,94. Os tetos 25, 45 e 38 não atuam na base deste caso. Estoque líquido baixo e fluxo negativo medem riscos relacionados, mas distintos.
- **Confirmada, pressão futura aciona um teto dominante.** Endividamento é 4,77% (R$ 25.000 de empréstimo sobre R$ 524.400 em ativos). Em [CalcularNotaEndividamento](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L178), as notas de exposição e 30/90/180/365 dias são 98,57 / 19,96 / 41,61 / 55,49 / 66,93. Os pesos 45/30/15/6/4% dão 62,59 antes do teto 32, acionado pelo par 137,56% e 135,42%. O corte equivale a cerca de 61 pontos brutos na escala de 1000 antes dos arredondamentos. O déficit do mês somente desabilita um piso de 78 que já não se aplicaria pelas pressões. **Refutada neste caso** a hipótese de que o sinal booleano do déficit chama um redutor direto de Endividamento.
- **Confirmada, mesma janela disponível nos horizontes longos.** O [gerador sintético](../minhas-financas-back-end/MinhasFinancas.Application/Services/GeradorBaseSimulacaoMfScoreService.cs#L455) materializa três competências futuras e as receitas-base são pontuais ([criação do lançamento](../minhas-financas-back-end/MinhasFinancas.Application/Services/GeradorBaseSimulacaoMfScoreService.cs#L557)). Em [IndicadoresFinanceirosService](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L198), despesas pendentes são somadas por vencimento e só receitas com frequência Fixo ou DiaUtil compõem a extensão recorrente. Por isso 90/180/365 dias repetem R$ 21.600 de receitas e R$ 29.250 de obrigações. Os horizontes acumulados são correlacionados e somam 25% do pilar, mas **foi refutado um impacto marginal no score deste caso**: zerar somente as pressões 180/365 ou marcar a receita mensal de R$ 7.200 como fixa em memória (receita projetada de R$ 43.200 e R$ 86.400 nos dois prazos) preservou os 270 pontos. Remanesce **evidência insuficiente** sobre o efeito dessa compressão em históricos reais sem o teto 32.
- **Confirmada, persistência aparece em mais de um ponto.** Em [CalcularPilarPlanejamentoEDisciplina](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L258), higiene 100 cai para 65 (−20 pelo mês e −15 pela sequência de pelo menos dois meses). Consistência 25 dá execução comportamental 41; com plano 85, compromisso 60 e configuração 100, resulta em 69,60 → 70. A passagem de um para dois meses reduz Planejamento em 1, sem alterar o score base arredondado. A penalização explícita sobe de 10 para 30/50/70/90 nos marcos 2/3/6/12 ([ObterPenalizacaoFluxoNegativo](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L505)). Os valores da função homônima do calibrador (linha 302) não têm chamada no motor. A hipótese de uma segunda penalidade temporal explícita acumulada é **refutada**.
- **Confirmado o reconhecimento patrimonial.** R$ 499.400 líquidos recebem 97 (100 do patrimônio × 85% + 80 da meta × 15%), aproximadamente 145,5 pontos brutos, conforme [CalcularPilarPatrimonio](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L222). Mais R$ 100 mil em bem ilíquido não mudam a nota, pois o sinal já está na mesma categoria. Patrimônio alto sustenta o score, enquanto a baixa liquidez continua visível.

| Variação isolada | Notas dos cinco pilares | Base | Penalidade | Final |
| --- | --- | ---: | ---: | ---: |
| Duração isolada: 1 mês | 11 / 18 / 32 / 97 / 71 | 360 | 10 | 350 |
| Duração isolada: 2 meses | 11 / 18 / 32 / 97 / 70 | 360 | 30 | 330 |
| Duração isolada: 3 meses | 11 / 18 / 32 / 97 / 70 | 360 | 50 | 310 |
| Duração isolada: 6 meses | 11 / 18 / 32 / 97 / 70 | 360 | 70 | 290 |
| Magnitude: déficit de 10% (inputs operacionais) | 32 / 18 / 32 / 97 / 70 | 420 | 90 | 330 |
| Pressão: reduzir apenas 30 e 90 dias a 119,99% | 11 / 18 / 70 / 97 / 70 | 430 | 90 | 340 |
| Duplicação: remover apenas pressão marginal 180/365 (0%) | 11 / 18 / 32 / 97 / 70 | 360 | 90 | 270 |
| Receitas de 7200 como fixas (diagnóstico da janela) | 11 / 18 / 32 / 97 / 70 | 360 | 90 | 270 |
| Reserva +10000 | 11 / 25 / 32 / 97 / 70 | 380 | 90 | 290 |
| Patrimônio ilíquido +100000 | 11 / 18 / 32 / 97 / 70 | 360 | 90 | 270 |

### Prioridade 2 — MF-CENARIO-06, dívida organizada

- **Confirmada a classificação do passivo e o desconto patrimonial.** O [gerador](../minhas-financas-back-end/MinhasFinancas.Application/Services/GeradorBaseSimulacaoMfScoreService.cs#L877) descreve financiamento de veículo em dia e grava `Financiamento`. O motor classifica esse enum como patrimonial e pesa seu saldo a 35% ([IndicadoresFinanceirosService.ConstruirDadosReferencia](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/IndicadoresFinanceirosService.cs#L77)). Os ativos registrados são R$ 3.050. Assim, 35% de R$ 26.000 ÷ R$ 3.050 = 298,36% de exposição. Como a curva já chega a zero em 180%, reclassificar como empréstimo eleva a exposição para 852,46%, mas mantém a mesma nota. A diferenciação funciona no insumo e satura neste perfil. Não foi verificado se haveria um bem do veículo a contabilizar fora da massa oficial.
- **Confirmada a sobreposição de exposição patrimonial.** Patrimônio e meta são críticos (25 e 25), gerando pilar 25 e 37,5 pontos ponderados na escala de 1000. A exposição do passivo dá nota 0 no componente de 45% de Endividamento; 30/90/180/365 dão 73,25 / 81,75 / 89,16 / 92,77 e produzem 43,30 → 43, sem piso ativo. A mesma posição patrimonial também recebe 60 pontos de penalidade binária em [MontarIndicadoresCriticos](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L392). Tirar somente a penalidade leva 440 → 500, tornando-a decisiva para a saída da faixa. A relevância de solvência e de serviço da dívida é distinta; ponderar o saldo contra ativos, penalizar o patrimônio líquido e ainda aplicar 60 pelo mesmo saldo negativo justifica revisar a intensidade. O teste que zera apenas o sinal patrimonial congela o status e serve para isolar a penalidade.
- **Refutada a ausência de reconhecimento da recuperação.** Economia de R$ 711 (13,67%), meta R$ 624 e comprometimento de 86,33% geram nota bruta 74,71, elevada a 76 pelo piso de superávit adimplente. R$ 3.050 / R$ 26.934 = 11,32% de reserva, prazo 33,59 meses; as curvas 29,24 e 22,01 ponderadas a 70/30 dão 27,07 → 27. A adimplência evita tetos e penalização específica, e mantém a higiene em 100. A consistência ponderada resulta 55, a execução comportamental 73 e o planejamento 78,13 → 78. Superávit duas vezes maior nos sinais do teste melhora o final para 490, mas a fragilidade patrimonial permanece.

| Variação isolada | Notas dos cinco pilares | Base | Penalidade | Final |
| --- | --- | ---: | ---: | ---: |
| Remover somente a penalidade patrimonial | 76 / 27 / 43 / 25 / 78 | 500 | 0 | 500 |
| Patrimônio líquido zero (somente sinal) | 76 / 27 / 43 / 25 / 78 | 500 | 0 | 500 |
| Mesmo passivo como empréstimo | 76 / 27 / 43 / 25 / 78 | 500 | 60 | 440 |
| Passivos reduzidos a 13000 | 76 / 27 / 48 / 25 / 78 | 510 | 60 | 450 |
| Superávit maior (sinais operacionais e prazo) | 88 / 34 / 43 / 25 / 78 | 550 | 60 | 490 |
| Atraso técnico n1 no mesmo contexto | 34 / 27 / 30 / 25 / 74 | 340 | 80 | 260 |

### Prioridade 3 — MF-CENARIO-07, atraso leve

- **Confirmado o salto desproporcional do atraso técnico.** R$ 270 vencidos em até seis dias correspondem a 6,19% de R$ 4.361; duas ocorrências em um mês, nível 1, sem agravamento. [DeterminarNivelInadimplencia](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ConstrutorContextoComplementarMfScoreFinanceiro.cs#L97) usa dias ou materialidade e [MontarIndicadoresCriticos](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L428) aplica 20/60/120/180 conforme o nível, mais 10 ou 20 por recorrência em meses distintos. Os pilares, porém, recebem apenas um booleano.
- Fluxo, com superávit de R$ 597 (13,69%) e comprometimento 86,31%, gera nota 70,90 antes dos limites. Sem atraso, aplica o piso 76; com atraso, desabilita os pisos e impõe teto 34. Diferença ponderada contra o cenário sem atraso: 42 × 30% × 10 = 126 pontos. É a causa da distância frente ao fluxo 74 do cenário 03 e 76 do cenário 06.
- Endividamento, com exposição 56,25% e pressões 89,16% / 87,50% / 87,50% / 87,50%, parte de 73,13 e cai para 30, contra 73 arredondados sem atraso. São 86 pontos ponderados. Liquidez parte de 23,77 → 24; o teto 32 existe, mas não atua com esta reserva. Planejamento usa consistência 55, higiene 65 em vez de 100, configuração 100, sem sinais opcionais, resultando 67,20 em vez de 78,40. São mais 11 pontos ponderados após arredondamento dos pilares. As rotas estão em [CalibradorNumericoMfScore](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/CalibradorNumericoMfScore.cs#L82) e [SaudeFinanceiraService](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L258).
- A diferença bruta é 223 pontos antes do arredondamento agregado. Bases 630 → 410 dão 220 pontos efetivos; com penalidade de 20 o impacto total é **240**. **Refutada** a hipótese de que somente os 20 explicam a queda. Não há multiplicador específico de atraso nos pilares. Dentro do atraso ativo, a gravidade é monotônica por degraus na penalidade, porém as notas dos pilares permanecem constantes. Dobrar apenas o valor nominal com materialidade e nível congelados não altera nada, pois o valor afeta a nota via percentual de renda e nível.

| Variação isolada | Notas dos cinco pilares | Base | Penalidade | Final |
| --- | --- | ---: | ---: | ---: |
| Sem atraso e sem cura | 76 / 24 / 73 / 80 / 78 | 630 | 0 | 630 |
| Dias: 1 | 34 / 24 / 30 / 80 / 67 | 410 | 20 | 390 |
| Dias: 7 | 34 / 24 / 30 / 80 / 67 | 410 | 20 | 390 |
| Dias: 8 | 34 / 24 / 30 / 80 / 67 | 410 | 60 | 350 |
| Dias: 31 | 34 / 24 / 30 / 80 / 67 | 410 | 120 | 290 |
| Dias: 61 | 34 / 24 / 30 / 80 / 67 | 410 | 180 | 230 |
| Materialidade: 1% | 34 / 24 / 30 / 80 / 67 | 410 | 20 | 390 |
| Materialidade: 9,99% | 34 / 24 / 30 / 80 / 67 | 410 | 20 | 390 |
| Materialidade: 10% | 34 / 24 / 30 / 80 / 67 | 410 | 60 | 350 |
| Materialidade: 25% | 34 / 24 / 30 / 80 / 67 | 410 | 120 | 290 |
| Materialidade: 50,01% | 34 / 24 / 30 / 80 / 67 | 410 | 180 | 230 |
| Reincidência: 2 meses | 34 / 24 / 30 / 80 / 67 | 410 | 30 | 380 |
| Reincidência: 3 meses | 34 / 24 / 30 / 80 / 67 | 410 | 40 | 370 |
| Valor nominal isolado: 540, mantendo materialidade e nivel | 34 / 24 / 30 / 80 / 67 | 410 | 20 | 390 |
| Somente penalidade explícita retirada | 34 / 24 / 30 / 80 / 67 | 410 | 0 | 410 |

### Prioridade 4 — MF-CENARIO-03, reserva parcial

- **Confirmada a origem da nota 38.** R$ 9.500 / R$ 4.721 = 2,01 meses de cobertura; R$ 9.500 / R$ 28.326 = 33,54% da meta. Prazo: (28.326 − 9.500) / 479 = 39,30 meses. O status usa a cobertura em meses em [ReservaEmergenciaAtualIndicador.Calcular](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/Indicadores/ReservaEmergenciaAtualIndicador.cs#L10), mas o pilar lê o percentual da meta e o prazo ([SaudeFinanceiraService.CalcularPilarLiquidezEReserva](../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/SaudeFinanceiraService.cs#L156)). Não há um peso direto para a cobertura nem para o status da Reserva Ideal. As curvas geram 47,46 e 17,25, com 70/30 dando 38,40 → 38. Não há teto ativo. A formação lenta deixa de habilitar o piso 60, que exige pelo menos 25% da meta e nota de capacidade ≥75.
- **Confirmado o efeito da meta sobre a proteção já existente.** Mudar de 6 para 3, 9 ou 12 meses com a mesma reserva e renda dá Liquidez 68, 31 ou 27. Com a meta fixa, cinco aumentos de reserva preservaram ou elevaram a nota. É evidência de monotonicidade local, não uma prova para todas as combinações de tetos e pisos.
- **Parcialmente confirmada a redundância com Planejamento.** O status de capacidade entra com 45% em consistência, que pesa 60% no sinal comportamental e 80% na composição final. Com dois sinais opcionais, o peso efetivo desse status em Planejamento é 7,2% antes de arredondamentos (0,45 × 0,60 × 0,80 ÷ 3). A consistência vale 42, higiene 100, plano 85, compromisso 60 e configuração 100; Planejamento dá 76,05 → 76. Variar apenas o prazo preserva seu status original no teste e não altera Planejamento. Ao recomputar a meta ou a reserva pelo contexto completo, o status pode mudar e subir o pilar para 78 ou 81. A duplicação do insumo é real; não se demonstrou excesso no baseline.
- Fluxo bruto 64,37 sobe para 74 pelo piso de superávit ≥8% sem atraso. Endividamento bruto 86,34 cai para 78 pelo teto de baixa exposição e comprometimento futuro ≥80%. Patrimônio combina 100 e 55 com 85/15, resultando em 93. Não há penalidade explícita. Assim, Liquidez é a principal hipótese de calibração para os 20 pontos faltantes até a faixa, sem presumir que todo o desvio de 60 até a nota humana pertença ao mesmo pilar.

| Variação isolada | Notas dos cinco pilares | Base | Penalidade | Final |
| --- | --- | ---: | ---: | ---: |
| Reserva +500 | 74 / 39 / 78 / 93 / 76 | 690 | 0 | 690 |
| Reserva +2500 | 74 / 44 / 78 / 93 / 76 | 700 | 0 | 700 |
| Reserva +5000 | 74 / 68 / 78 / 93 / 76 | 760 | 0 | 760 |
| Reserva +10000 | 74 / 68 / 78 / 93 / 76 | 760 | 0 | 760 |
| Reserva +20000 | 74 / 92 / 78 / 93 / 81 | 830 | 0 | 830 |
| Meta: 3 meses | 74 / 68 / 78 / 93 / 78 | 770 | 0 | 770 |
| Meta: 9 meses | 74 / 31 / 78 / 93 / 76 | 670 | 0 | 670 |
| Meta: 12 meses | 74 / 27 / 78 / 93 / 76 | 660 | 0 | 660 |
| Somente prazo: 48 meses | 74 / 36 / 78 / 93 / 76 | 680 | 0 | 680 |
| Somente prazo: 24 meses | 74 / 42 / 78 / 93 / 76 | 700 | 0 | 700 |
| Somente prazo: 12 meses | 74 / 50 / 78 / 93 / 76 | 720 | 0 | 720 |
| Somente prazo: 8 meses | 74 / 60 / 78 / 93 / 76 | 740 | 0 | 740 |
| Somente prazo: 4 meses | 74 / 60 / 78 / 93 / 76 | 740 | 0 | 740 |
| Somente superávit +479 (sinais operacionais) | 77 / 38 / 78 / 93 / 76 | 700 | 0 | 700 |

### Propostas numéricas e controles

As propostas abaixo são hipóteses para teste, com pesos globais preservados. Cada coluna dos controles representa a aplicação isolada de uma proposta. A amostra usa somente usuários sintéticos. Os quatro cenários acima devem ser as primeiras investigações, na mesma ordem.

1. **Pressão futura e solvência.** Para exposição ponderada ≤25%, patrimônio líquido positivo e sem atraso, testar teto 55 em vez de 32 quando 30 e 90 dias estejam ambos ≥120%. No 12, 62,59 ainda seria limitado a 55 e o final subiria de 270 a 310; a penalidade temporal e os pilares operacionais permanecem. Pode favorecer usuários solventes com pressão persistente, inclusive os que possuem patrimônio de difícil realização, então o risco é subestimar a necessidade imediata de caixa. Testar 119,99/120%, exposição de 25%, patrimônio próximo de zero e controles com e sem atraso. Verificar também cobertura efetiva de cada horizonte antes de qualquer mudança nos pesos futuros. No console, foi substituída a nota por 55 no único perfil elegível da amostra, cuja nota antes do teto foi calculada em 62,59. Uma implementação futura deve conservar a operação de mínimo.
2. **Recuperação com passivo.** Testar 40 em vez de 60 pontos de penalidade por patrimônio negativo quando houver superávit e adimplência. O 06 sobe de 440 a 460, ainda aquém da faixa. Manter o saldo patrimonial e a exposição no pilar. Uma redução irrestrita para 40 elevaria também 05, 08 e 10 (190, 50 e 150), o que motiva a condição. O risco é premiar um único mês superavitário com recuperação frágil. Testar superávit pequeno, isolado e recorrente e patrimônio próximo de zero, incluindo financiamento com e sem ativo associado.
3. **Atraso técnico proporcional.** Testar tratamento próprio para nível 1: teto 55 em Fluxo, teto 50 em Endividamento, desconto de higiene 20 em vez de 35. Preservar o teto atual de Liquidez (32 ou 45 conforme a meta), as penalidades explícitas e o rigor dos níveis 2–4. O 07 vai de 390 a 500 na decomposição isolada. O risco é criar um degrau excessivo entre 7 e 8 dias ou entre 9,99% e 10%; simular também casos em cura, recorrência e os limites de todos os níveis. Retirar integralmente o efeito no score base levaria o 07 a 610 mesmo preservando a penalidade, acima da faixa. Medir a transição entre níveis antes de aprovar os valores sugeridos.
4. **Proteção parcial.** Testar piso 48 em Liquidez com cobertura ≥2 meses, superávit e adimplência. O 03 sobe de 690 a 710, mantendo a sensibilidade ao prazo acima do piso. Uma alteração isolada da curva de prazo de 10 para 20 aos 48 meses só levaria o pilar de 38 a 40 e manteria o score 690, além de levar o cenário 02 ao limite superior 650. O piso pode favorecer perfis que já têm proteção apesar de meta elevada; testar 1,99/2,00 meses, meta, despesas, ausência de renda, caixa em declínio e intenção de reserva por tipo de ativo.

| Controle | Faixa | Atual | Teto de pressão | Penalidade condicionada | Atraso técnico | Piso de reserva |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 01 | 760–820 | 820 | 820 | 820 | 820 | 820 |
| 02 | 560–650 | 640 | 640 | 640 | 640 | 640 |
| 04 | 870–950 | 870 | 870 | 870 | 870 | 870 |
| 05 | 150–250 | 170 | 170 | 170 | 170 | 170 |
| 08 | 0–80 | 30 | 30 | 30 | 30 | 30 |
| 09 | 660–760 | 750 | 750 | 750 | 750 | 750 |
| 10 | 130–230 | 130 | 130 | 130 | 130 | 130 |
| 11 | 650–750 | 650 | 650 | 650 | 650 | 650 |

Os oito controles mantiveram o score observado nas quatro simulações isoladas. Isso limita a evidência à massa disponível. Quatro controles já estão no limite da faixa (01, 04, 10 e 11), de modo que alterações pequenas podem mudar sua situação em nova competência. Ordem recomendada: validar o teto de pressão e o horizonte no 12, confirmar o critério de recuperação no 06, desenhar as transições de inadimplência no 07 e testar o piso de liquidez no 03. Reexecutar todos os controles após cada proposta, antes de avaliar interações.

A base de referência, as massas persistidas, a versão `mf-score-v2.5-1000` e o código do motor permanecem como estavam. O diagnóstico local congela data, sinais independentes e, nos testes ao nível de indicador, seus status quando explicitado. Os resultados de substituição numérica medem efeitos isolados; o comportamento combinado e a generalização para outras datas e massas ainda precisam de validação.

> A [Revisão 2 do Benchmark Humano](MF_SCORE_BENCHMARK.md) registra a execução de 31/12/2026 com os 12 cenários válidos. As comparações abaixo preservam as condições das rodadas anteriores.

## Auditoria Comparativa da `mf-score-v2.5-1000`

Esta seção consolida a auditoria comparativa oficial da `v2.5`.

Escopo desta leitura:

- diagnóstico e documentação apenas;
- nenhum código alterado;
- nenhuma fórmula, faixa, peso, indicador, pilar ou penalização alterados;
- métricas oficiais calculadas somente sobre os 9 cenários válidos do benchmark:
  - `MF-CENARIO-01`
  - `MF-CENARIO-03`
  - `MF-CENARIO-04`
  - `MF-CENARIO-05`
  - `MF-CENARIO-06`
  - `MF-CENARIO-08`
  - `MF-CENARIO-10`
  - `MF-CENARIO-11`
  - `MF-CENARIO-12`

### Métricas oficiais da auditoria

- `v2.4`: `1/9` cenários válidos dentro da faixa.
- `v2.5`: `3/9` cenários válidos dentro da faixa.
- diferença absoluta média da `v2.4`: `178,89` pontos.
- diferença absoluta média da `v2.5`: `92,22` pontos.
- redução percentual do erro médio: `48,45%`.
- cenários que melhoraram: `7`.
- cenários que pioraram: `1`.
- cenários sem mudança relevante: `1`.

### Tabela comparativa dos 9 cenários válidos

| Cenário | Score v2.4 | Score v2.5 | Nota humana | Faixa aceitável | Dif. v2.4 | Dif. v2.5 | Variação do erro | Status v2.5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `MF-CENARIO-01` | 720 | 820 | 780 | 760-820 | -60 | +40 | +20 | Dentro da faixa |
| `MF-CENARIO-03` | 570 | 690 | 800 | 780-850 | -230 | -110 | +120 | Fora da faixa |
| `MF-CENARIO-04` | 740 | 870 | 930 | 900-960 | -190 | -60 | +130 | Fora da faixa |
| `MF-CENARIO-05` | 0 | 170 | 180 | 150-250 | -180 | -10 | +170 | Dentro da faixa |
| `MF-CENARIO-06` | 350 | 440 | 620 | 580-680 | -270 | -180 | +90 | Fora da faixa |
| `MF-CENARIO-08` | 0 | 0 | 40 | 0-80 | -40 | -40 | 0 | Dentro da faixa |
| `MF-CENARIO-10` | 90 | 130 | 220 | 180-280 | -130 | -90 | +40 | Fora da faixa |
| `MF-CENARIO-11` | 420 | 650 | 720 | 680-780 | -300 | -70 | +230 | Fora da faixa |
| `MF-CENARIO-12` | 290 | 270 | 500 | 450-560 | -210 | -230 | -20 | Fora da faixa |

Leitura consolidada:

- a maior melhoria individual foi `MF-CENARIO-11`, com ganho de `230` pontos na aproximação ao benchmark;
- a única regressão líquida foi `MF-CENARIO-12`, piorando `20` pontos;
- `MF-CENARIO-08` permaneceu estável e coerente no piso da escala;
- a `v2.5` foi especialmente eficaz na transição dos cenários médios e recuperáveis, mas ainda não resolveu a base residual dos casos com fluxo persistentemente ruim.

### Tabela separada dos 3 cenários inválidos

| Cenário | Score v2.5 | Nota humana atual | Faixa atual | Leitura técnica | Situação |
| --- | ---: | ---: | ---: | --- | --- |
| `MF-CENARIO-02` | 380 | 600 | 560-650 | Continua incompatível com a ideia de “primeiro emprego” porque a massa mantém deterioração prolongada demais. | Inválido para calibração |
| `MF-CENARIO-07` | 170 | 320 | 280-380 | Continua não representando atraso leve; o cenário ainda se comporta como deterioração estrutural mais grave do que o nome sugere. | Inválido para calibração |
| `MF-CENARIO-09` | 670 | 700 | 660-760 | O score ficou próximo da faixa, mas a massa ainda não representa proteção madura suficiente para o objetivo declarado. | Inválido para calibração |

Esses três casos continuam úteis para regressão técnica, mas não podem orientar a calibragem residual da próxima versão enquanto a massa sintética não for reconstruída.

### Grupo A - Dentro da faixa

#### `MF-CENARIO-01`

- a calibração corrigiu bem o falso negativo do perfil inicial disciplinado;
- `Liquidez e Reserva` ainda não chega a nota excelente, mas já não derruba o caso;
- principal risco de regressão futura: aliviar demais perfis iniciais e perder separação em relação a perfis medianos mais maduros.

#### `MF-CENARIO-05`

- a `v2.5` descomprimiu a base e devolveu granularidade ao cenário “alta renda em caos”;
- o caso segue muito crítico, mas deixa de colapsar artificialmente para zero;
- principal risco de regressão futura: suavizar demais a combinação de patrimônio negativo, fluxo ruim e endividamento relevante.

#### `MF-CENARIO-08`

- o cenário extremo permaneceu corretamente no piso;
- a inadimplência grave continua funcionando como sinal materializado mais severo do motor;
- principal risco de regressão futura: reduzir a pena da inadimplência a ponto de aproximar atraso grave de cenários apenas vulneráveis.

### Grupo B - Próximos da faixa

#### `MF-CENARIO-03`

- ainda está `110` pontos abaixo da referência humana;
- o principal freio residual é `Liquidez e Reserva`, com secundário em `Fluxo de Caixa`;
- o caso já saiu da zona crítica excessiva, mas ainda não recebe crédito suficiente por disciplina consistente e ausência de ruptura.

#### `MF-CENARIO-04`

- ainda está `60` pontos abaixo da faixa, já em zona de calibração fina;
- a diferença residual parece vir mais de compressão no topo de `Liquidez e Reserva` e do uso conservador da escala alta do que de erro estrutural;
- o motor já identifica corretamente o perfil como forte, mas ainda não o leva com folga para a zona `900+`.

#### `MF-CENARIO-11`

- foi o maior avanço da sprint e ficou apenas `30` pontos abaixo da faixa mínima;
- a diferença restante parece fina e concentrada em `Liquidez e Reserva`, com influência secundária de `Endividamento e Obrigações`;
- não há sinal de leitura estrutural errada; o caso já parece mais próximo de severidade residual do que de falha conceitual.

### Grupo C - Distantes da faixa

#### `MF-CENARIO-06`

- continua `180` pontos abaixo da referência humana;
- principal responsável: `Endividamento e Obrigações`, agravado por `Liquidez e Reserva`;
- o motor ainda enxerga a dívida organizada com severidade alta demais quando combinada com patrimônio líquido negativo e baixa proteção.

#### `MF-CENARIO-10`

- continua `90` pontos abaixo da referência humana;
- o principal problema é a soma de `Fluxo de Caixa` muito baixo com `Liquidez e Reserva` quase colapsada;
- a pontuação final já fica acima de `MF-CENARIO-08`, o que preserva a lógica entre vulnerabilidade severa sem atraso e inadimplência grave, mas a distância ainda parece curta demais.

#### `MF-CENARIO-12`

- continua como principal caso residual da base ruim com patrimônio alto;
- o cenário combina:
  - `Fluxo de Caixa` muito baixo;
  - `Liquidez e Reserva` muito baixa;
  - `Endividamento e Obrigações` ainda fraco;
  - `Patrimônio` forte, mas insuficiente para compensar o risco operacional;
  - penalização ativa por persistência de fluxo negativo.
- o motor acerta a tese de que patrimônio não mascara deterioração operacional, mas ainda subestima demais a proteção patrimonial em relação à nota humana.

### Grupo D - Cenários inválidos

#### `MF-CENARIO-02`

- precisa voltar a representar transição saudável de início de vida financeira;
- a nova massa precisa remover a persistência longa de fluxo negativo;
- a validação futura deve provar estabilidade operacional crescente, e não deterioração crônica.

#### `MF-CENARIO-07`

- precisa representar atraso leve real;
- a nova massa precisa introduzir inadimplência leve explícita sem colapsar o resto da estrutura financeira;
- a validação futura deve comprovar atraso leve distinguível de atraso grave e de caos estrutural.

#### `MF-CENARIO-09`

- precisa representar proteção madura de autônomo;
- a nova massa deve elevar claramente a reserva e a resiliência de curto prazo;
- a validação futura deve provar que volatilidade com boa proteção não se confunde com vulnerabilidade sem colchão.

### Investigação obrigatória - `MF-CENARIO-12`

A regressão de `MF-CENARIO-12` de aproximadamente `290` para `270` não veio do pilar `Patrimônio`.

Leitura residual consolidada:

- o pilar `Patrimônio` continua sendo o melhor componente do cenário e preserva a ideia de proteção patrimonial;
- a queda final aparece porque o caso continua muito pressionado por:
  - `Fluxo de Caixa` extremamente fraco;
  - `Liquidez e Reserva` ainda muito baixa;
  - `Endividamento e Obrigações` ainda conservador demais para um perfil com riqueza acumulada;
  - penalização por persistência de fluxo negativo.

Em outras palavras:

- a `v2.5` melhorou o tratamento de vários cenários médios;
- mas o ganho nesses blocos não se converteu neste caso porque a deterioração operacional segue dominando a leitura;
- a regressão parece evitável em calibragem futura, não um efeito colateral arquitetural obrigatório.

### Investigação obrigatória - `MF-CENARIO-06`

O caso de dívida organizada permanece baixo porque três sinais continuam se reforçando:

- baixa liquidez;
- patrimônio líquido negativo;
- exposição relevante a obrigações e passivos, mesmo sem inadimplência.

Diagnóstico:

- o motor já separa conceitualmente dívida organizada de inadimplência;
- a distância residual é mais numérica do que conceitual;
- o tratamento de patrimônio negativo e de pressão de obrigações ainda empurra o caso para baixo demais.

### Investigação obrigatória - `MF-CENARIO-10`

O score `130` parece baixo principalmente por correlação de fragilidades:

- fluxo persistentemente ruim;
- ausência de reserva;
- patrimônio líquido negativo;
- baixa capacidade de absorção de volatilidade.

Diagnóstico:

- a `v2.5` preserva corretamente o fato de `MF-CENARIO-10` ficar acima de `MF-CENARIO-08`;
- ainda assim, a distância entre vulnerabilidade severa sem inadimplência e atraso grave continua curta;
- o problema residual parece ser mais de severidade combinada do que de erro conceitual isolado.

### Investigação obrigatória - `MF-CENARIO-11`

O score `650` já parece entrar em zona de diferença fina.

Leitura residual:

- o motor já reconhece solvência, patrimônio líquido positivo e financiamento sob controle;
- o principal freio ainda é `Liquidez e Reserva`;
- `Endividamento e Obrigações` ainda contribui, mas já não parece equiparar o caso a endividamento problemático.

### Investigação obrigatória - `MF-CENARIO-03` e `MF-CENARIO-04`

Nos dois casos, a diferença residual aponta mais para:

- conservadorismo remanescente de `Liquidez e Reserva`;
- compressão da parte alta da escala;
- e, em menor grau, folga operacional ainda não plenamente premiada.

Não há evidência, nesta auditoria, de necessidade de rever o benchmark humano desses dois cenários.

### Ranking residual dos pilares

Entre os 9 cenários válidos, a ordem residual mais consistente ficou:

1. `Liquidez e Reserva`
2. `Fluxo de Caixa`
3. `Endividamento e Obrigações`
4. `Patrimônio`
5. `Planejamento e Disciplina`

Justificativa resumida:

- `Liquidez e Reserva` ainda aparece em praticamente todos os casos próximos ou distantes da faixa;
- `Fluxo de Caixa` continua dominando a base residual dos cenários `10` e `12`;
- `Endividamento e Obrigações` segue relevante principalmente em `06`, `11` e parte de `12`;
- `Patrimônio` hoje pesa mais como agravante em cenários com patrimônio líquido negativo do que como erro autônomo de leitura nos casos fortes;
- `Planejamento e Disciplina` deixou de ser o gargalo principal desta rodada.

### Avaliação das penalizações

#### Persistência de fluxo negativo

- continua sendo a penalização crítica mais sensível da base residual;
- afeta de forma importante `06`, `10` e `12`;
- hoje ela confirma fragilidade real, mas ainda comprime a recuperação em casos não terminais.

#### Patrimônio líquido negativo

- segue coerente em `05`, `08` e `10`;
- em `06`, o efeito combinado com baixa liquidez e obrigações ainda parece severo demais para um caso adimplente e organizado.

#### Inadimplência gradual

- continua coerente no extremo grave de `08`;
- ajuda a manter `05` e `10` acima de `08`, preservando a hierarquia entre caos sem atraso grave e inadimplência materializada.

Síntese:

- o score-base já é baixo antes das penalizações nos cenários mais problemáticos;
- as penalizações não são a única causa do resultado ruim;
- mas ainda reduzem demais a granularidade entre perfis muito frágeis e perfis praticamente terminais.

### Ordenação relativa dos cenários válidos

Pontos coerentes:

- `MF-CENARIO-04` continua acima dos demais cenários fortes;
- `MF-CENARIO-11` continua acima de `MF-CENARIO-06`;
- `MF-CENARIO-06` continua acima de `MF-CENARIO-10`;
- `MF-CENARIO-10` continua acima de `MF-CENARIO-08`;
- `MF-CENARIO-12` continua acima de perfis insolventes sem patrimônio;
- `MF-CENARIO-05` continua acima de `MF-CENARIO-08`, preservando a diferença entre caos grave sem inadimplência extrema e atraso grave.

Incoerências residuais:

- `MF-CENARIO-01` ficou acima de `MF-CENARIO-03`, enquanto o benchmark humano espera `CLT Organizado` acima de `Estudante Base`;
- a distância entre `MF-CENARIO-04` e `MF-CENARIO-01` ainda é pequena demais para o topo da escala, indicando compressão residual da zona alta.

### Recomendação documentada para o próximo passo

Sem iniciar a `v2.6`, a recomendação oficial desta auditoria é:

1. manter a arquitetura da `v2.5` congelada;
2. reconstruir primeiro os cenários inválidos `02`, `07` e `09`;
3. definir a próxima rodada de calibração fina com foco em:
   - `Liquidez e Reserva`;
   - `Fluxo de Caixa`;
   - severidade combinada entre patrimônio negativo, pressão operacional e persistência temporal;
4. revalidar explicitamente `MF-CENARIO-06`, `MF-CENARIO-10` e `MF-CENARIO-12` antes de qualquer nova discussão estrutural.

Este documento consolida a visão oficial de auditoria do `MF Score`.

Ele responde:

1. como o motor está desenhado hoje;
2. quais problemas conceituais já foram corrigidos;
3. quais limitações continuam abertas;
4. qual deve ser a próxima rodada de calibração.

## Resumo executivo

O `MF Score` continua sendo o modelo oficial de saúde financeira do sistema.

Na versão atual, `mf-score-v2.5-1000`, o motor preserva:

- cinco pilares;
- escala final de `0 a 1000`;
- histórico mensal;
- tendência;
- laboratório;
- personas e base oficial de simulação.

Esta rodada foi uma refatoração conceitual, não uma reinvenção arquitetural.

As principais correções incorporadas foram:

- separação semântica entre dívida de consumo, financiamento patrimonial, obrigações recorrentes e inadimplência;
- reposicionamento do pilar `Patrimônio` para priorizar a situação patrimonial real;
- foco operacional mais claro no pilar `Fluxo de Caixa`;
- redução do peso de configuração pura no pilar `Planejamento e Disciplina`;
- substituição da penalização temporal somada por um único nível progressivo de persistência de fluxo negativo;
- correção da projeção de receitas recorrentes nos horizontes de `180` e `365` dias;
- endurecimento qualitativo dos indicadores de pressão acumulada acima de `100%`;
- melhoria da linguagem de apresentação dos indicadores.

Após a primeira rodada completa de auditoria humana pós benchmark, a conclusão oficial passou a ser:

- a arquitetura da versão `mf-score-v2.4-1000` está aprovada;
- a próxima etapa do projeto deve focar calibração fina de notas e curvas;
- mudanças estruturais só devem voltar a ser discutidas se uma auditoria futura demonstrar falha conceitual relevante.
- o detalhamento oficial por cenário agora está consolidado em `docs/MF_SCORE_BENCHMARK.md`, incluindo notas humanas, faixas aceitáveis, diferenças e a invalidação formal de `MF-CENARIO-02`, `MF-CENARIO-07` e `MF-CENARIO-09`.

## Arquitetura atual do score

O cálculo oficial continua em quatro camadas:

1. indicadores
2. pilares
3. penalizações críticas
4. histórico e persistência temporal

### Pilares oficiais

1. Fluxo de Caixa
2. Liquidez e Reserva
3. Endividamento e Obrigações
4. Patrimônio
5. Planejamento e Disciplina

## Governança oficial

### Regra de não dupla penalização

Permanece oficial:

- reserva baixa reduz `Liquidez e Reserva`, mas não gera crítica automática;
- comprometimento alto reduz `Fluxo de Caixa`, mas não simula ruptura sozinho;
- pressão futura reduz `Endividamento e Obrigações`, mas não equivale automaticamente a inadimplência;
- persistência de fluxo negativo usa apenas o nível progressivo mais grave, sem empilhar penalizações temporais sobre o mesmo fato.

### Penalizações críticas aceitas na versão atual

- inadimplência atual
- reincidência ou cura recente da inadimplência
- persistência de fluxo negativo
- patrimônio líquido negativo
- dados essenciais insuficientes

## Cobertura atual dos pilares

| Pilar | Cobertura atual | Avaliação técnica |
| --- | --- | --- |
| Fluxo de Caixa | Excelente | Passou a medir melhor a capacidade operacional do mês, com menos redundância conceitual. |
| Liquidez e Reserva | Excelente | Continua robusto e agora mantém leitura mais humana na formação de reserva. |
| Endividamento e Obrigações | Boa | Evoluiu bastante ao separar naturezas diferentes de dívida, mas ainda precisa calibração numérica fina. |
| Patrimônio | Boa | Agora reflete melhor a situação patrimonial real, sem depender em excesso do patrimônio-alvo. |
| Planejamento e Disciplina | Boa | Ficou conceitualmente mais correto, mas ainda exige amadurecimento de execução histórica e estratégica. |

## Cobertura do domínio

| Conceito | Cobertura atual | Observação |
| --- | --- | --- |
| Fluxo de Caixa | Forte | Mais aderente à pergunta operacional: o mês fecha bem ou mal? |
| Liquidez | Forte | Boa combinação entre reserva atual, reserva ideal e capacidade de formação. |
| Endividamento | Melhorada | Já diferencia dívida de consumo, passivo patrimonial e obrigações futuras. |
| Patrimônio | Melhorada | O foco principal passou a ser a situação patrimonial real. |
| Planejamento | Parcial | Ainda há espaço para aprofundar aderência, disciplina histórica e execução estratégica. |
| Persistência temporal | Parcial | A lógica ficou mais correta, mas ainda precisa validação quantitativa completa no laboratório. |

## Limitações conhecidas

- o pilar `Planejamento e Disciplina` ainda não captura toda a execução comportamental ao longo do tempo;
- a reincidência e a cura da inadimplência ainda podem amadurecer em granularidade histórica;
- os horizontes `30/90/180/365` continuam válidos, mas ainda precisam nova rodada de confirmação quantitativa após a correção da projeção de receitas;
- a auditoria completa do laboratório deve ser rerrodada formalmente com a versão `mf-score-v2.4-1000` para consolidar as novas faixas e notas;
- a calibração fina entre cenários de alta renda, autônomos, patrimônio elevado com fluxo ruim e famílias financiadas ainda depende da próxima rodada operacional.

## Achados formais

### MF-001 — Planejamento ainda não mede toda a execução real

- **Impacto:** o pilar já evoluiu, mas ainda não captura integralmente disciplina histórica e aderência de longo prazo.
- **Prioridade:** Alta
- **Status:** Aberto

### MF-002 — Endividamento precisava separar naturezas diferentes de obrigação

- **Impacto:** financiamento patrimonial estava conceitualmente próximo demais de dívida de consumo.
- **Prioridade:** Alta
- **Status:** Mitigado nesta rodada conceitual

### MF-003 — Patrimônio-alvo não podia dominar a leitura patrimonial

- **Impacto:** usuários com patrimônio líquido positivo relevante poderiam ser subavaliados por estarem distantes da meta.
- **Prioridade:** Alta
- **Status:** Mitigado nesta rodada conceitual

### MF-004 — Projeção futura de receitas estava subestimando cenários recorrentes

- **Impacto:** a pressão futura ficava artificialmente inflada, especialmente em `180` e `365` dias.
- **Prioridade:** Alta
- **Status:** Mitigado em código; pendente rerrodada formal da auditoria do laboratório

## Dívida técnica do Motor Financeiro

- rerrodar a auditoria operacional completa dos cenários oficiais na versão `mf-score-v2.4-1000`
- consolidar a auditoria humana sobre os 12 cenários do laboratório
- revisar pesos finos dos horizontes futuros após observar a nova projeção de receitas
- amadurecer reincidência e cura da inadimplência com base histórica mais longa
- aprofundar o pilar `Planejamento e Disciplina` com sinais determinísticos de execução real

## Laboratório do MF Score

O laboratório continua sendo a referência oficial de validação prática do motor.

Ele deve ser usado para:

- inspecionar usuários reais;
- inspecionar a base oficial de simulação;
- comparar o comportamento do score entre cenários;
- validar se a refatoração conceitual manteve coerência entre casos como:
  - estudante
  - família financiada
  - alta renda organizada
  - patrimônio elevado com fluxo ruim
  - autônomos
- inadimplência materializada

## Benchmark oficial

O projeto passa a manter também `docs/MF_SCORE_BENCHMARK.md` como referência permanente de comportamento esperado.

Esse benchmark não substitui a auditoria técnica. Ele registra a expectativa humana oficial sobre os 12 cenários da Base Oficial de Simulação e deve ser atualizado em toda rodada relevante do motor.

## Situação atual

O `MF Score` hoje está:

- implementado;
- integrado à Saúde Financeira;
- integrado ao Assistente Financeiro;
- historizado;
- governado por documentação própria;
- pronto para a próxima rodada operacional de calibração da versão `mf-score-v2.4-1000`.

## Resultado oficial da sprint `mf-score-v2.5`

A sprint `v2.5` confirmou a leitura da auditoria da `v2.4`: a arquitetura estava correta, mas a sensibilidade numérica ainda precisava amadurecer.

Resultado consolidado:

- saída de `1/12` para `4/12` cenários dentro da faixa aceitável;
- redução da diferença média absoluta de `205` para `102,5` pontos;
- melhora relevante em `MF-CENARIO-01`, `MF-CENARIO-05`, `MF-CENARIO-09` e nos cenários intermediários de renda organizada.

As divergências remanescentes ficaram concentradas em:

- cenários com fluxo persistentemente negativo por longos períodos;
- base inferior da escala ainda comprimida em alguns casos recuperáveis;
- necessidade de ajuste fino adicional em `Liquidez e Reserva` e na tradução final dos cenários de meia nota.

## Próxima rodada oficial

Depois desta refatoração conceitual, a próxima rodada deve:

1. recalibrar notas, faixas, pesos finos e curvas com base no benchmark oficial;
2. revisar a dominância relativa de `Liquidez e Reserva`;
3. revisar a influência residual dos horizontes `30/90/180/365`;
4. preservar a arquitetura da `v2.4`, salvo evidência futura de falha conceitual relevante.

## Direção oficial da auditoria para a `v2.5`

A auditoria consolidada da `v2.4` passa a reconhecer o seguinte padrão:

- `Fluxo de Caixa` continua excessivamente severo em cenários saudáveis ou recuperáveis;
- `Liquidez e Reserva` é hoje a maior fonte de divergência entre motor e benchmark humano;
- os extremos da escala ainda estão comprimidos;
- a arquitetura do motor continua correta, mas a sensibilidade numérica ainda não está madura.

### Leitura oficial da divergência atual

1. `Liquidez e Reserva` tende a exigir uma reserva muito próxima da ideal para conceder notas realmente boas.
2. `Fluxo de Caixa` ainda derruba demais cenários com organização razoável, pouca folga e ausência de ruptura.
3. `Endividamento e Obrigações` ainda precisa distinguir melhor dívida organizada de risco equivalente à inadimplência.
4. as penalizações críticas existentes ainda achatam demais a base da escala em alguns cenários ruins, porém não terminais.

### Diretriz de execução da próxima sprint

A próxima sprint do MF Score deverá ser tratada como **calibração fina numérica**.

Ela não deverá:

- criar novos indicadores;
- criar novos pilares;
- alterar a arquitetura do motor;
- criar novas penalizações.

Ela deverá atuar apenas em:

- curvas;
- pesos finos;
- faixas qualitativas;
- severidade relativa das penalizações já existentes.

### Ordem prioritária de atuação

Com base na evidência dos cenários auditados, a ordem oficial de impacto passa a ser:

1. `Liquidez e Reserva`
2. `Fluxo de Caixa`
3. `Endividamento e Obrigações`
4. compressão das penalizações

### Critério de fechamento da `v2.5`

A `v2.5` só deverá ser considerada concluída quando:

1. os 12 cenários oficiais forem rerrodados;
2. o benchmark for comparado automaticamente;
3. for medido quantos cenários entraram na faixa aceitável;
4. a documentação registrar claramente quais divergências restantes ainda exigem nova calibração.
