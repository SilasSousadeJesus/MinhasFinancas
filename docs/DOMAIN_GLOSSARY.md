# Glossário do Domínio - Minhas Finanças

Este documento registra os conceitos oficiais do domínio financeiro do sistema.

Sempre que surgir um novo conceito relevante, ele deve ser documentado aqui.

## Lançamento

Registro de uma movimentação financeira do usuário.

## Data de lançamento

Data em que o registro foi criado no sistema.

Não representa vencimento, pagamento nem recebimento.

## Data de vencimento

Data prevista para a movimentação ocorrer.

- em despesas, representa o vencimento da obrigação
- em receitas, representa a data prevista de entrada do valor

## Data de efetivação

Data em que o dinheiro realmente entrou ou saiu.

- em despesas, representa a data do pagamento
- em receitas, representa a data do recebimento

## Status do lançamento

Estado atual do ciclo de vida do lançamento.

## Pendente

Lançamento previsto, mas ainda não efetivado.

## Pago

Status final permitido para despesas efetivadas.

## Recebido

Status final permitido para receitas efetivadas.

## Cancelado

Lançamento que não deve mais produzir efeito financeiro previsto nem realizado.

## Receita

Movimentação de entrada de recursos.

Pode assumir apenas:

- `Pendente`
- `Recebido`
- `Cancelado`

## Despesa

Movimentação de saída de recursos.

Pode assumir apenas:

- `Pendente`
- `Pago`
- `Cancelado`

## Efetivação

Ato de registrar que a movimentação realmente ocorreu.

- receita: `Pendente -> Recebido`
- despesa: `Pendente -> Pago`

A efetivação altera o saldo da conta usada e registra no lançamento qual foi a conta e o valor aplicado, para que possa ser desfeita.

## Saldo previsto

Saldo das contas em uma data futura, somando ao saldo de hoje as receitas e despesas pendentes até lá. Despesas atrasadas entram. Receitas atrasadas não entram. É uma estimativa e não faz parte do MF Score.

## Ponto mais baixo do mês

Menor saldo entre hoje e o último dia do mês, considerando o saldo previsto.

## Conta

Meio financeiro do usuário usado para organizar saldo e lançamentos.

## Cartão

Meio de pagamento vinculado ao usuário, utilizado nos lançamentos e no controle financeiro.

## Categoria

Classificação principal de um lançamento.

## Subcategoria

Detalhamento de uma categoria.

## Fluxo de Caixa Previsto

Leitura baseada em datas previstas, especialmente `DataVencimento`.

## Fluxo de Caixa Realizado

Leitura baseada apenas em movimentações efetivadas, usando `DataEfetivacao`.

## Patrimônio

Conjunto de ativos e passivos do usuário.

## Ativo patrimonial

Bem ou recurso que compõe positivamente o patrimônio.

## Passivo patrimonial

Obrigação financeira que reduz o patrimônio.

## Patrimônio líquido

Resultado de:

`Total de Ativos - Total de Passivos`

## Snapshot patrimonial

Fotografia congelada do patrimônio em uma data de referência.

## Evolução patrimonial

Patrimônio líquido no fim de cada mês, calculado pelos valores registrados dos bens e dívidas e pelos saldos das contas.

## Dinheiro em conta

Soma dos saldos das contas cadastradas. Sem contas, é o valor informado pela pessoa.

## Meta

Objetivo financeiro acumulativo do usuário.

## Projeção

Simulação orientada a objetivo financeiro, com acumulado inicial, renda base, renda extra e horizonte temporal.

## Simulação Financeira

Cenário hipotético persistido por usuário para testar decisões futuras sem alterar dados reais.

## Perfil Financeiro

Conjunto de parâmetros pessoais usados para definir como o usuário deseja medir e avaliar sua própria saúde financeira.

## Perfil Financeiro Inicial

Configuração padrão criada automaticamente pelo sistema para garantir que o Motor Financeiro tenha parâmetros mínimos válidos desde o primeiro uso.

Ele não representa os objetivos reais do usuário.

Ele existe apenas como régua inicial até que o usuário personalize seu perfil.

## Origem do Perfil Financeiro

Classificação que identifica se a configuração vigente do perfil foi criada automaticamente pelo sistema ou personalizada pelo usuário.

Valores oficiais:

- `PerfilInicialSistema`
- `PersonalizadoPeloUsuario`

## Indicador Financeiro

Informação derivada dos dados financeiros do sistema para mostrar desempenho, risco, equilíbrio ou progresso do usuário.

Não é um dado bruto persistido.

É resultado de cálculo sobre lançamentos, patrimônio, perfil financeiro, metas, projeções ou outras bases existentes.

## Análise Financeira

Módulo responsável por transformar dados em indicadores reutilizáveis.

Essa camada não deve depender de tela específica.

Ela existe para servir dashboard, relatórios, exportações, APIs, módulos de saúde financeira e futuras integrações.

## Saúde Financeira

Leitura interpretativa construída a partir dos indicadores financeiros e dos parâmetros definidos no perfil financeiro do usuário.

## Pontuação de Saúde Financeira

Medida sintética de 0 a 1000 calculada a partir do conjunto de indicadores financeiros, enquanto os pilares permanecem em 0 a 100.

Ela resume, de forma simples, o equilíbrio financeiro atual do usuário.

## Insight Financeiro

Leitura acionável gerada a partir dos indicadores e da saúde financeira.

Pode representar:

- alerta
- oportunidade
- destaque positivo
- necessidade de configuração

## ResumoFinanceiroIA

Objeto consolidado da inteligência financeira do sistema.

Ele organiza, em um único payload:

- indicadores
- saúde financeira
- insights
- prioridades imediatas
- destaques positivos
- resumo executivo textual

## Contexto para IA

Representação textual e estruturada do `ResumoFinanceiroIA`, preparada pelo sistema para consumo externo sem expor dados desnecessários do banco.

## Provedor de IA

Abstração de infraestrutura responsável por receber um contexto já preparado e, futuramente, enviar esse material para um serviço externo de IA.

O provedor nunca deve acessar o banco diretamente.

## Assistente Financeiro

Experiência executiva do sistema que organiza saúde financeira, indicadores, insights e prioridades a partir do `ResumoFinanceiroIA`.

Na fase atual, funciona sem IA real e sem chat.

## Parâmetro Financeiro

Valor configurado pelo usuário para servir de referência em análises, indicadores, alertas e comparações futuras.

## Configuração vigente

Registro atualmente ativo dentro de um histórico de configurações.

Em módulos históricos, representa a configuração que deve ser considerada como referência atual do usuário.

## Histórico do Perfil Financeiro

Conjunto temporal de configurações anteriores do perfil financeiro do usuário.

Permite saber quais critérios estavam válidos em cada período.

## Ação de Simulação

Evento hipotético dentro de uma simulação financeira.

Na V1 pode representar:

- receita única
- despesa única
- receita recorrente mensal
- despesa recorrente mensal
- despesa parcelada

## Resultado simulado

Consolidação mensal que combina base real de lançamentos com ações hipotéticas.

## Saldo real

Saldo mensal obtido apenas dos lançamentos reais.

## Saldo simulado

Saldo mensal obtido ao aplicar as ações simuladas sobre a base real.

## Memória Financeira

Histórico persistido das análises financeiras geradas pelo Assistente Financeiro.

Esse histórico pertence ao sistema, e não ao provedor de IA.

## Análise Financeira Histórica

Fotografia analítica preservada em determinado momento.

Ela registra:

- o período de referência
- o estado resumido da inteligência financeira naquele instante
- a pergunta do usuário
- a resposta da IA
- as métricas técnicas da geração

## Histórico de Análises

Coleção de análises financeiras históricas de um usuário.

Permite auditoria, comparação temporal, evolução mensal e futura construção de memória para a IA.

## Base de Conhecimento Financeira

Conjunto de registros e interpretações persistidas que permitem ao sistema acompanhar a evolução financeira do usuário ao longo do tempo.

Ela pertence ao domínio do sistema e pode ser consumida pela IA, mas não pertence ao provedor externo.

## Memória Consultiva

Resumo estruturado de análises anteriores usado para dar continuidade às novas análises do Assistente Financeiro.

Não representa o histórico completo.

Serve para economizar tokens e preservar contexto recente.

## Plano Estratégico Financeiro

Direção financeira deliberadamente escolhida pelo usuário para um horizonte mais longo.

Ele registra:

- objetivos
- prioridades
- princípios
- decisões importantes
- direção de longo prazo

Exemplos:

- construir reserva de emergência
- reduzir endividamento
- iniciar investimentos
- planejar compra de imóvel

## Interpretador Estratégico

Camada que transforma o Plano Estratégico Financeiro em narrativa compreensível para IA e interfaces.

Na fase atual, ela já é usada para preparar o contexto do Assistente Financeiro antes da chamada de IA.

## Consistência Estratégica

Leitura que avalia se uma decisão está alinhada com o Plano Estratégico Financeiro vigente.

## Avaliador de Consistência Estratégica

Componente determinístico que calcula a consistência entre a pergunta do usuário, a situação financeira atual e o plano estratégico vigente.

## Nível de Consistência Estratégica

Classificação gerada pelo avaliador para indicar o grau de alinhamento.

Exemplos:

- Muito alta
- Alta
- Média
- Baixa
- Muito baixa
- Indeterminada

## Decisão Financeira

Intenção do usuário estruturada pelo sistema em uma forma própria de domínio antes da leitura estratégica.

## Interpretador da Decisão Financeira

Camada que transforma a pergunta do usuário em `DecisãoFinanceiraIA`, identificando tipo, categoria, valor estimado, prazo e objetivo relacionado.

## Compromissos Financeiros

Registro de intenções e decisões financeiras que o usuário deseja acompanhar ao longo do tempo.

Esse conceito funciona como memória operacional das ações assumidas com o próprio planejamento financeiro ou com sugestões vindas do Assistente Financeiro.

Campos conceituais principais:

- descrição do compromisso
- origem do compromisso
- status atual
- data de criação
- data de conclusão, quando aplicável
- data de cancelamento, quando aplicável
- observações complementares
- ativo/inativo

## Especialistas Financeiros

Camada interna do Assistente Financeiro responsável por aprofundar a leitura de domínios específicos sem criar uma segunda IA.

Os especialistas retornam pareceres estruturados por assunto, como:

- dívidas
- fluxo de caixa
- patrimônio
- reserva de emergência
- plano estratégico
- compromissos

Eles não substituem o Assistente Financeiro principal. Apenas aprofundam o contexto consolidado antes da resposta final.

Exemplos:

- fortalecer a reserva de emergência
- reduzir uso do cartão de crédito
- adiar uma compra não prioritária

No futuro, os compromissos poderão receber indicadores de execução, alertas e vínculo mais direto com o Plano Estratégico Financeiro.

## Comprometimento financeiro futuro

Leitura analítica que mostra quanto da renda prevista nos próximos 30 dias já está comprometida com despesas e obrigações futuras.

Ela complementa o `Comprometimento da renda` ao observar a pressão do caixa em diferentes horizontes.

A leitura oficial expõe de forma clara o valor das obrigações previstas, o valor da receita prevista e o percentual de comprometimento calculado.

## Pressão financeira acumulada

Leitura analítica que mostra quanto da renda prevista em um horizonte maior já está comprometida com despesas e obrigações futuras.

A camada analítica usa essa leitura para os horizontes de 90 dias, 180 dias e 12 meses.

Assim como o horizonte de 30 dias, essa leitura também expõe obrigações previstas, receita prevista e percentual de comprometimento para tornar a análise transparente.

## Endividamento patrimonial

Indicador que mede o peso dos passivos patrimoniais sobre a base patrimonial ativa.

Ele não representa obrigações futuras de cartão, parcelas ou lançamentos pendentes. Essa leitura é feita pelos indicadores de comprometimento financeiro futuro e de pressão financeira acumulada.

## Pontuação de Saúde Financeira

Medida sintética de 0 a 1000 calculada a partir de uma média ponderada dos indicadores financeiros, incluindo leituras de curto prazo, pressão financeira acumulada e penalizações críticas oficiais.

Indicadores de contexto ou configuração têm peso reduzido quando servem mais como régua pessoal do que como medida direta de desempenho.

## MF Score

Modelo oficial de avaliação de risco financeiro pessoal do sistema.

Ele substitui conceitualmente a antiga leitura de pontuação simples e passa a organizar os indicadores em cinco pilares:

- Fluxo de Caixa
- Liquidez
- Endividamento
- Patrimônio
- Planejamento

O MF Score produz:

- nota base;
- nota final;
- classificação;
- risco textual;
- tendência;
- indicadores críticos que aplicam penalizações.
- histórico mensal persistido por competência.

## HistoricoMfScore

Entidade persistida que registra a evolução mensal do `MF Score` por usuário e competência.

Serve para:

- preservar a fotografia histórica do score
- sustentar tendência com base real
- permitir auditoria e análise comparativa
- apoiar futuras leituras evolutivas

## Calibração do MF Score

Etapa contínua de amadurecimento do modelo oficial de risco.

Ela revisa:

- indicadores
- fórmulas
- pesos
- pilares
- penalizações
- classificações
- textos e interpretações

## MF Score Potencial

Versão futura do score que representa o ponto de evolução possível do usuário caso a trajetória atual seja mantida e os principais pontos de pressão sejam corrigidos.

## Suite Oficial de Validação do MF Score

Conjunto oficial de cenários usados para verificar se o MF Score continua coerente após qualquer alteração relevante do Motor Financeiro.

## Caso canônico

Cenário financeiro que nunca pode produzir resultado incoerente.

Esses casos protegem o modelo contra regressões graves de interpretação.

## Matriz de sensibilidade

Estrutura conceitual que documenta como o MF Score deve reagir quando uma variável importante muda de forma isolada.

## Auditoria operacional do MF Score

Ferramenta interna de desenvolvimento que executa personas sintéticas no motor oficial do `MF Score` e gera uma planilha `.xlsx` de conferência.

Ela existe para apoiar calibração, validação de regressão e leitura objetiva do comportamento do modelo.

## Laboratório do MF Score

Tela interna de auditoria visual e somente leitura do Motor Financeiro.

Ela permite selecionar usuários reais e inspecionar como o `MF Score` oficial foi construído, exibindo score, pilares, indicadores, penalizações, regras críticas e dados resumidos de entrada.

O laboratório:

- não cria personas
- não altera dados reais
- não duplica fórmulas
- não substitui a auditoria operacional nem a auditoria humana

## Base Oficial de Simulação do MF Score

Conjunto oficial de usuários sintéticos persistidos, gerados internamente pelo sistema para desenvolvimento, auditoria e calibração do Motor Financeiro.

Ela existe para:

- reproduzir cenários coerentes de risco
- validar o comportamento do MF Score em massa controlada
- complementar a leitura com usuários reais e personas de calibração

## Usuário sintético do MF Score

Usuário artificial criado exclusivamente para a Base Oficial de Simulação do MF Score.

Ele deve possuir identificação explícita de:

- origem
- código do cenário
- versão da base
- data de geração
- descrição do cenário
- objetivo do cenário

## Persona de calibração do MF Score

Cenário financeiro sintético usado para calibrar, validar e auditar o comportamento do Motor Financeiro.

Essa persona:

- não representa um usuário real;
- não substitui dados do domínio do usuário;
- existe para testar se o `MF Score` reage corretamente a perfis de risco conhecidos.

Na fase atual, ela pode existir tanto em código, para auditorias fixas, quanto persistida no CRUD interno de calibração.

## Caso canônico do MF Score

Persona de calibração já madura, auditada e documentada, usada como referência oficial para proteger o Motor Financeiro contra regressões conceituais.

## Achado da Auditoria do MF Score

Registro formal de uma limitação, lacuna conceitual, comportamento inesperado ou oportunidade relevante de evolução identificada no Motor Financeiro.

Cada achado deve possuir identificação própria, descrição, impacto, prioridade, status e possível evolução futura.

## Limitação conhecida do Motor Financeiro

Comportamento, ausência de cobertura ou simplificação relevante já reconhecida pelo projeto, mesmo quando ainda não houver correção imediata prevista.

## Dívida técnica do Motor Financeiro

Conjunto estruturado de limitações, lacunas e pontos de evolução que precisam acompanhar o amadurecimento do `MF Score` ao longo do tempo.

## Ponto de partida patrimonial neutro

Situação em que o usuário ainda não possui ativos nem passivos registrados e, por isso, tem patrimônio líquido igual a zero sem configurar insolvência.

No `MF Score`, esse cenário representa início de construção patrimonial, e não colapso financeiro.

## Capacidade de formação de reserva

Indicador auxiliar do `MF Score` que estima em quantos meses a sobra mensal atual conseguiria completar a reserva de emergência ideal restante.

Ele não substitui a reserva já acumulada.

Ele existe para mostrar a velocidade de recomposição da proteção financeira.
