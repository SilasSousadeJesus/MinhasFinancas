# Guia dos MÃ³dulos - Minhas FinanÃ§as

Este documento explica o papel funcional de cada mÃ³dulo do sistema.

Ele existe para responder, de forma simples:

- para que a tela serve
- o que o usuÃ¡rio faz nela
- quais dados ela produz
- como esses dados impactam o restante do sistema

Este arquivo nÃ£o substitui:

- `AI_CONTEXT.md`, que documenta arquitetura e fluxo tÃ©cnico
- `docs/DOMAIN_GLOSSARY.md`, que documenta conceitos oficiais do domÃ­nio
- `docs/ROADMAP.md`, que documenta evoluÃ§Ã£o futura do produto
- `docs/ASSISTANT_VISION.md`, que apresenta a visão humana e evolutiva do Assistente Financeiro

## Dashboard

### Finalidade
Ã‰ a visÃ£o geral da situaÃ§Ã£o financeira do usuÃ¡rio. O dashboard existe para transformar dados espalhados em uma leitura rÃ¡pida do momento atual, dos riscos prÃ³ximos e dos principais nÃºmeros de acompanhamento.

### Como a tela funciona

O Dashboard abre com o saldo previsto para o fim do mês e o saldo de cada dia. Dias passados e hoje aparecem sólidos. Dias previstos aparecem hachurados. A tela mostra também receitas, despesas e investimentos do mês, contas atrasadas e dos próximos 7 dias, despesas pagas por categoria e o MF Score.

O cálculo fica em `VisaoMensalService`, na camada `AnaliseFinanceira`, e segue estas regras:

- o saldo de hoje é a soma dos saldos das contas cadastradas;
- receitas e despesas pendentes entram no dia do vencimento;
- despesa atrasada ou que vence hoje entra amanhã. Receita atrasada fica fora até ser recebida;
- compras do cartão são somadas por vencimento, como uma única conta a pagar;
- dias passados são reconstituídos pela data de efetivação e são aproximados, porque transferências e ajustes manuais de saldo não são considerados.

Os botões **Marcar como pago** e **Desfazer** usam a mesma regra de saldo descrita em Lançamentos.

### O que o usuÃ¡rio faz aqui
- visualiza os principais agregados financeiros
- acompanha grÃ¡ficos e comparativos
- identifica prÃ³ximos vencimentos e contas atrasadas
- acessa atalhos para operaÃ§Ãµes importantes, como gerenciamento de contas e cartÃµes

### Dados gerados ou mantidos
- nÃ£o Ã© um mÃ³dulo de cadastro principal
- consome dados agregados de lanÃ§amentos, contas, cartÃµes e categorias
- consome indicadores calculados pela camada analÃ­tica
- consome parÃ¢metros do perfil financeiro para contextualizar indicadores

### Impacto no restante do sistema
- depende fortemente de lanÃ§amentos, contas, cartÃµes e categorias
- deverÃ¡ consumir dados de patrimÃ´nio para mostrar patrimÃ´nio lÃ­quido e evoluÃ§Ã£o patrimonial
- jÃ¡ consome dados do perfil financeiro para calcular indicadores e deverÃ¡ ampliar esse uso em alertas e leituras de saÃºde financeira
- poderÃ¡ consumir metas, projeÃ§Ãµes e simulaÃ§Ãµes para mostrar risco, progresso e cenÃ¡rio futuro

### O que jÃ¡ estÃ¡ funcional
- agregados principais
- grÃ¡ficos do dashboard
- radar financeiro com prÃ³ximos vencimentos, contas atrasadas, alertas e fluxo de caixa prÃ³ximo
- o dashboard deixou de repetir a leitura analÃ­tica detalhada da saÃºde financeira
- atalhos operacionais

### EvoluÃ§Ãµes futuras
- patrimÃ´nio lÃ­quido e evoluÃ§Ã£o patrimonial no dashboard
- metas em risco
- resumo financeiro inteligente

## SaÃºde Financeira

### Finalidade
Ã‰ a tela analÃ­tica da saÃºde financeira. Seu papel Ã© traduzir os indicadores da anÃ¡lise financeira em uma leitura detalhada da situaÃ§Ã£o atual do usuÃ¡rio.

Nesta evolução, a tela passa a exibir oficialmente o `MF Score`, com classificação de risco, nota final em escala `0 a 1000`, notas dos cinco pilares em `0 a 100` e indicadores críticos.

### O que o usuÃ¡rio faz aqui
- visualiza a pontuaÃ§Ã£o geral da saÃºde financeira
- entende a classificaÃ§Ã£o atual
- identifica os principais pontos de atenÃ§Ã£o
- acompanha todos os indicadores com valor atual, valor ideal, status e observaÃ§Ã£o
- consulta insights financeiros centralizados na prÃ³pria tela
- enxerga a Ã¡rea preparada para grÃ¡ficos analÃ­ticos futuros

### Dados gerados ou mantidos
- nÃ£o cria dados prÃ³prios
- consome o painel de indicadores financeiros
- consome o resumo interpretativo da saÃºde financeira

### Impacto no restante do sistema
- reutiliza a mesma camada analÃ­tica do dashboard
- reforÃ§a o uso do perfil financeiro como rÃ©gua pessoal
- jÃ¡ serve de base para a primeira versÃ£o de insights financeiros e do `ResumoFinanceiroIA`
- continuarÃ¡ servindo de base para relatÃ³rios, alertas e leituras futuras de saÃºde financeira

### O que jÃ¡ estÃ¡ funcional
- tela dedicada de saÃºde financeira
- pontuação geral do `MF Score` em `0 a 1000`
- classificaÃ§Ã£o textual
- pontos de atenÃ§Ã£o
- cards com todos os indicadores calculados
- valor atual, valor ideal, status e observaÃ§Ã£o por indicador
- insights financeiros centralizados nesta tela
- Ã¡rea reservada para grÃ¡ficos de evoluÃ§Ã£o patrimonial, economia mensal e reserva de emergÃªncia
- geraÃ§Ã£o backend de insights financeiros e de resumo consolidado para futuras interfaces e consumo por IA

### EvoluÃ§Ãµes futuras
- explicaÃ§Ãµes mais profundas por indicador
- recomendaÃ§Ãµes automÃ¡ticas
- integraÃ§Ã£o com relatÃ³rios e insights inteligentes

## Assistente Financeiro

### Finalidade
É a tela executiva da inteligência financeira. Seu papel é transformar o resumo consolidado do sistema em uma leitura clara, consultiva e orientada à decisão.

### O que o usuário faz aqui
- acompanha a saúde financeira em uma visão executiva baseada no `MF Score`
- lê resumo, prioridades, principais indicadores, leitura estratégica e conclusão
- consulta o histórico visual das últimas análises
- gera uma nova análise aprofundada com IA
- copia o conteúdo da análise e abre análises anteriores
- transforma sugestões da IA em compromissos financeiros reais
- acompanha uma leitura estratégica que conecta estado atual, evolução, plano, consistência e compromissos
- recebe pareceres internos de especialistas por domínio financeiro
- continua conversas persistentes com o Assistente Financeiro usando o contexto recente da interação atual

### Dados gerados ou mantidos
- consome `ResumoFinanceiroIA` como base consolidada
- registra a análise aprofundada na Memória Financeira quando a IA é acionada
- reutiliza o histórico das análises como continuidade da leitura executiva
- envia ao backend a intenção do usuário e o contexto necessário para a análise
- produz uma resposta consultiva apoiada na Fase 4.2.5 — IA Estratégica
- incorpora os pareceres dos especialistas internos antes da resposta final da IA

### Impacto no restante do sistema
- depende da cadeia `Dados -> Indicadores -> Saúde Financeira -> Insights -> ResumoFinanceiroIA`
- consulta a Memória Financeira para manter continuidade entre análises
- utiliza o Plano Estratégico Financeiro e os compromissos ativos como contexto adicional
- utiliza especialistas internos para aprofundar domínios específicos antes da consolidação final
- serve como ponto central para a próxima evolução do Assistente Financeiro

### O que já está funcional
- resumo executivo com possibilidade de minimizar e expandir
- principais indicadores em texto com link para a análise completa em Saúde Financeira
- leitura estratégica com pontos fortes e pontos de atenção
- conclusão dinâmica gerada por regras
- análise aprofundada com IA em Markdown dentro da própria tela
- histórico visual com paginação, abertura de itens anteriores e exclusão lógica
- sugestão de compromisso gerada pela IA e conversão direta em compromisso financeiro
- ações de copiar, gerar novamente e recarregar análises anteriores
- IA Estratégica já consolidada no texto final, conectando estado atual, evolução, plano e compromissos
- especialistas internos alimentando a leitura final do assistente com pareceres por domínio
- memória financeira reforçando continuidade consultiva entre análises relacionadas, sem transformar a experiência em chat

### Evoluções futuras
- especialistas temáticos reutilizando a mesma infraestrutura
- simulador inteligente integrado ao contexto do assistente financeiro

### Nota sobre indicadores

- a leitura da Saúde Financeira e do Assistente Financeiro agora considera também compromissos financeiros futuros em diferentes horizontes de tempo
- os indicadores temporais mostram de forma explícita obrigações previstas, receita prevista e percentual de comprometimento
- os indicadores oficiais, fórmulas e pesos estão documentados em `docs/INDICADORES_FINANCEIROS.md`

## Compromissos Financeiros

### Finalidade
Registrar intenções e decisões financeiras que o usuário deseja acompanhar ao longo do tempo. O módulo também serve como destino para sugestões relevantes geradas pelo Assistente Financeiro.

### O que o usuário faz aqui
- cria compromissos manualmente
- edita compromissos já registrados
- conclui compromissos em andamento
- cancela compromissos quando a intenção deixa de fazer sentido
- retoma compromissos concluídos ou cancelados
- exclui compromissos logicamente
- desfaz a última ação, sem perder a data em que o compromisso foi encerrado
- transforma sugestões da IA em compromissos reais

### Dados gerados ou mantidos
- descrição do compromisso
- origem do compromisso
- status atual
- datas de criação, conclusão e cancelamento
- observações complementares
- ativo/inativo

### Impacto no restante do sistema
- alimenta o Assistente Financeiro com contexto de intenções e decisões já assumidas
- pode ser consultado em leituras estratégicas futuras
- serve como base de rastreabilidade para recomendações e ações combinadas com o usuário

### O que já está funcional
- cadastro, edição, conclusão, cancelamento e exclusão lógica
- tela própria para gerenciamento
- integração com o Assistente Financeiro para transformar sugestões em registros reais
- leitura de compromissos ativos para contextualizar novas análises

### Evoluções futuras
- vínculo mais direto com o Plano Estratégico Financeiro
- indicadores de execução por compromisso
- alertas de compromissos atrasados
- visão consolidada de intenções assumidas versus intenções concluídas

## Jobs e rotinas automáticas

### Finalidade
Executar tarefas recorrentes de infraestrutura sem depender de um processo separado da API.

### O que o usuário faz aqui
- não existe interação direta do usuário final
- em ambiente de desenvolvimento, a equipe pode acompanhar os jobs pelo dashboard `/hangfire`

### Dados gerados ou mantidos
- histórico mensal do `MF Score`
- atualizações anuais de permanência dos bens patrimoniais

### Impacto no restante do sistema
- mantém rotinas operacionais importantes vivas mesmo com arquitetura simplificada
- evita a necessidade de subir um segundo projeto apenas para jobs
- garante que a API e os agendamentos compartilhem a mesma configuração, DI e connection string

### O que já está funcional
- Hangfire consolidado dentro da API principal
- dashboard disponível em desenvolvimento
- registro automático dos jobs recorrentes na inicialização da API

### Evoluções futuras
- novos jobs operacionais e analíticos
- observabilidade mais rica das execuções
- melhor integração futura com SignalR para feedback em tempo real

## Lançamentos

### Finalidade
Ã‰ o nÃºcleo operacional do sistema. Aqui o usuÃ¡rio registra receitas e despesas, organiza o passado e o futuro financeiro e constrÃ³i a base de quase todas as leituras do produto.

### O que o usuÃ¡rio faz aqui
- cria lanÃ§amentos
- edita lanÃ§amentos
- exclui lanÃ§amentos
- efetiva rapidamente pagamentos e recebimentos
- filtra, ordena e pagina a listagem
- exporta os resultados filtrados para Excel
- gerencia parcelamentos em lote a partir de qualquer parcela vinculada ao grupo

### Lista e filtros

A tela abre no mês atual, do vencimento mais antigo para o mais recente. As setas trocam o mês e a busca procura pela descrição. O botão **Filtros** abre um painel com tipo, situação, categoria, conta ou cartão, períodos e ordenação. A lista muda a cada escolha.

- Cada filtro em uso aparece como etiqueta acima da lista. Toque nela para tirar o filtro. **Limpar** tira todos e mantém o mês.
- Para ver vários meses, preencha o período de vencimento no painel. Ele substitui o mês até que as setas sejam usadas.
- Receitas, despesas e diferença somam tudo o que foi filtrado, inclusive as outras páginas. Cancelados não entram. Investimentos e transferências aparecem na lista, mas não nesses totais.
- **Atrasado** mostra despesas pendentes com vencimento anterior a hoje. **Pendente** inclui as atrasadas. Aportes aparecem como “Aplicado” e não entram em nenhum dos dois.
- O menu de cada lançamento reúne editar, gerenciar parcelas, desfazer e excluir. O menu ao lado de **Lançar por texto** reúne importar, baixar modelo, exportar e atualizar. A exportação usa os filtros em uso.

### Lançamento por texto

Em **Lançamentos**, selecione **Lançar por texto**, escreva uma receita, despesa ou compra no cartão e clique em **Interpretar**. Revise a descrição, as datas, o valor, o status e os vínculos no formulário. Preencha os campos pendentes e clique em **Confirmar lançamento**. Se houver mais de uma operação, envie cada uma em uma mensagem própria.

Para uma compra parcelada, informe o valor total ou deixe explícito o valor de cada parcela. A prévia mostra o cartão, o total, os valores das parcelas e o primeiro vencimento calculado pelo sistema. A alteração dos dados recalcula a prévia. Categorias preenchidas pela interpretação aparecem como sugestões. O botão **Novo lançamento** continua disponível para cadastro manual.

### Pagamento, recebimento e saldo da conta

Marcar uma despesa como paga desconta o valor do saldo da conta. Marcar uma receita como recebida soma. Quando o lançamento não tem conta vinculada, como nas compras do cartão, a tela pergunta qual foi usada. Também é possível escolher não alterar saldo algum. Quem não tem conta cadastrada continua podendo pagar e receber.

- Desfazer ou excluir devolve o valor à mesma conta.
- Editar um lançamento já pago ajusta a diferença ou move o valor para a nova conta.
- Ao mudar o status para pago ou recebido pelo formulário de edição, vale a conta do formulário. Sem conta nele, nenhum saldo muda.
- A regra vale para o que for marcado a partir dela. Pagamentos anteriores não têm a conta e o valor registrados e nunca alteram saldo, nem quando editados, desfeitos ou excluídos.
- O “Dinheiro em conta” do Patrimônio é a soma dos saldos das contas e acompanha essa mudança.

### Dados gerados ou mantidos
- receitas
- despesas
- status do lanÃ§amento
- datas de lanÃ§amento, vencimento e efetivaÃ§Ã£o
- categoria e subcategoria
- conta ou cartÃ£o vinculado
- agrupamentos de parcelamento e programaÃ§Ã£o

### Impacto no restante do sistema
- alimenta dashboard e radar financeiro
- alimenta fluxo de caixa simples
- alimenta projeÃ§Ãµes atreladas a despesas
- alimenta simulaÃ§Ãµes financeiras como base real
- impacta relatÃ³rios
- influencia leituras de patrimÃ´nio e metas em versÃµes futuras

### O que jÃ¡ estÃ¡ funcional
- CRUD completo
- filtros
- paginaÃ§Ã£o
- ordenaÃ§Ã£o
- exportaÃ§Ã£o para Excel respeitando os filtros aplicados e usando a infraestrutura compartilhada de relatÃ³rios
- efetivaÃ§Ã£o rÃ¡pida
- lanÃ§amentos Ãºnicos, parcelados, fixos e por dia Ãºtil
- gestÃ£o de parcelamentos por grupo, com visualizaÃ§Ã£o das parcelas e recÃ¡lculo dos vencimentos das parcelas elegÃ­veis

### EvoluÃ§Ãµes futuras
- visualizaÃ§Ã£o agrupada de parcelas
- ediÃ§Ã£o em lote de parcelamentos
- exclusÃ£o parcial ou total de parcelamentos
- histÃ³rico de alteraÃ§Ãµes

## Fluxo de Caixa Simples

### Finalidade
Ã‰ uma tela de conferÃªncia rÃ¡pida do mÃªs. Serve para responder, de forma objetiva, como estÃ¡ o fluxo financeiro do perÃ­odo sem exigir navegaÃ§Ã£o por muitos grÃ¡ficos ou filtros.

### O que o usuÃ¡rio faz aqui
- compara quanto sobra em cada um de 12 meses e escolhe o mês no gráfico
- vê a diferença para o mês anterior e para a meta de guardar do perfil
- vê receitas e despesas por categoria ou por data, com o que já foi pago ou recebido e o que está atrasado
- abre os lançamentos do mês em Lançamentos
- exporta um mês, um período de até 12 meses ou um ano inteiro para Excel

Meses futuros contam só o que já está lançado.

### Dados gerados ou mantidos
- nÃ£o cria dados prÃ³prios
- consolida dados dos lanÃ§amentos com base na data de vencimento

### Impacto no restante do sistema
- depende dos lanÃ§amentos jÃ¡ cadastrados
- usa a meta de guardar do perfil financeiro para comparar com a sobra do mês
- pode servir como base de leitura para relatÃ³rios mensais

### O que jÃ¡ estÃ¡ funcional
- tudo o que está listado em "O que o usuário faz aqui"
- planilha do Excel com uma aba por mês exportado

### EvoluÃ§Ãµes futuras
- alertas simples do mês

## ProjeÃ§Ãµes

### Finalidade
Permite planejar quando um objetivo financeiro poderÃ¡ ser alcanÃ§ado com base em renda, dÃ­vidas, acumulado inicial e horizonte de tempo.

### O que o usuÃ¡rio faz aqui
- cria vÃ¡rias projeÃ§Ãµes independentes
- define objetivo financeiro
- informa acumulado inicial
- cadastra rendas base
- ajusta rendas extras por mÃªs
- escolhe se a projeÃ§Ã£o serÃ¡ atrelada Ã s despesas reais ou manual
- usa um valor fixo de despesas por mês e ajusta um mês específico
- avisa quando há meses sem despesas lançadas, que contam como zero
- acompanha a evoluÃ§Ã£o mÃªs a mÃªs

### Dados gerados ou mantidos
- projeÃ§Ãµes por usuÃ¡rio
- rendas da projeÃ§Ã£o
- rendas extras mensais
- dÃ­vidas manuais mensais
- configuraÃ§Ã£o de vÃ­nculo com despesas reais

### Impacto no restante do sistema
- pode consumir lanÃ§amentos reais para montar as despesas da projeÃ§Ã£o
- futuramente pode dialogar com metas e perfil financeiro
- pode ser usada no dashboard como visÃ£o de alcance de objetivos

### O que jÃ¡ estÃ¡ funcional
- mÃºltiplas projeÃ§Ãµes
- cards de resumo
- detalhamento da projeÃ§Ã£o
- tabela mensal
- grÃ¡fico visual
- modo atrelado a despesas ou manual

### EvoluÃ§Ãµes futuras
- integraÃ§Ã£o mais forte com metas
- leitura comparativa com perfil financeiro
- indicadores de viabilidade
- cenÃ¡rios mais avanÃ§ados

## Patrimônio

### Finalidade
Responde quanto a pessoa tem, quanto deve e qual é o seu patrimônio líquido, hoje e nos últimos meses.

### O que o usuário faz aqui
- adiciona algo que tem ou algo que deve
- atualiza todos os valores de uma vez ou edita um item
- remove um item, com opção de desfazer
- acompanha a evolução de até 12 meses e a distância até a meta de patrimônio do perfil financeiro

### Regras
- Com contas cadastradas, “Dinheiro em conta” é a soma dos saldos e não pode ser editado. Sem contas, vale o valor informado.
- A evolução usa os valores registrados em cada data. O dinheiro em conta de meses passados é o saldo atual sem os movimentos posteriores. Correções manuais de saldo não têm data, então esse valor é uma estimativa.
- Um valor fica marcado para conferência com 3 meses ou mais sem atualizar. Salvar sem mudar o valor conta como conferência. A rotina anual não conta.
- A remoção preserva o item no histórico até a data em que ele saiu.

### Dados gerados ou mantidos
- bens e dívidas, com o valor de cada data
- snapshots patrimoniais gerados antes da tela atual

### Impacto no restante do sistema
- alimenta o MF Score, a Saúde financeira e a reserva de emergência com o mesmo dinheiro em conta

### Evoluções futuras
- valor investido acompanhando as contas
- relatórios patrimoniais dedicados

## SimulaÃ§Ãµes Financeiras

### Finalidade
Serve para testar cenÃ¡rios hipotÃ©ticos sem alterar os dados reais do usuÃ¡rio. Ã‰ o espaÃ§o para comparar decisÃµes antes de colocÃ¡-las em prÃ¡tica.

### O que o usuÃ¡rio faz aqui
- cria simulaÃ§Ãµes
- define perÃ­odo da simulaÃ§Ã£o
- adiciona aÃ§Ãµes hipotÃ©ticas
- compara fluxo real e fluxo simulado
- acompanha o impacto mÃªs a mÃªs

### Dados gerados ou mantidos
- simulaÃ§Ãµes financeiras
- aÃ§Ãµes de simulaÃ§Ã£o
- resultado consolidado por perÃ­odo

### Impacto no restante do sistema
- consome lanÃ§amentos reais como base de comparaÃ§Ã£o
- pode consumir perfil financeiro para avaliar qualidade do cenÃ¡rio
- poderÃ¡ conversar com patrimÃ´nio, metas e projeÃ§Ãµes em versÃµes futuras

### O que jÃ¡ estÃ¡ funcional
- overview de simulaÃ§Ãµes
- tela de ediÃ§Ã£o detalhada
- aÃ§Ãµes simuladas persistidas
- cÃ¡lculo comparativo mensal entre real e simulado

### EvoluÃ§Ãµes futuras
- comparaÃ§Ã£o entre mÃºltiplas simulaÃ§Ãµes
- duplicaÃ§Ã£o rÃ¡pida de cenÃ¡rios
- impacto em patrimÃ´nio lÃ­quido
- impacto em metas
- importaÃ§Ã£o de aÃ§Ãµes a partir de lanÃ§amentos reais

## Perfil Financeiro

### Finalidade
Ã‰ a rÃ©gua pessoal de avaliaÃ§Ã£o da saÃºde financeira do usuÃ¡rio. Esse mÃ³dulo nÃ£o registra movimentaÃ§Ãµes; ele define os parÃ¢metros que dizem o que Ã© saudÃ¡vel, aceitÃ¡vel ou desejado para aquela pessoa.

### O que o usuÃ¡rio faz aqui
- vê cada meta e limite comparado com a situação de hoje
- define metas: quanto guardar por mês, meses de reserva de emergência e patrimônio líquido
- define limites: gastos do mês e dívidas
- vê como fica antes de salvar e pode desfazer
- consulta o que mudou no perfil e registra uma anotação

O investimento mínimo continua guardado, mas não aparece na tela porque nenhum cálculo o usa.

### Dados gerados ou mantidos
- perfil financeiro do usuÃ¡rio
- origem da configuraÃ§Ã£o vigente
- histÃ³rico de configuraÃ§Ãµes
- configuraÃ§Ã£o vigente
- parÃ¢metros pessoais de leitura financeira

### Impacto no restante do sistema
- jÃ¡ Ã© consumido pela camada analÃ­tica para calcular indicadores financeiros
- jÃ¡ Ã© consumido pelo dashboard para contextualizar indicadores
- serÃ¡ consumido pelo radar financeiro para alertas personalizados
- poderÃ¡ ser consumido por patrimÃ´nio para comparar patrimÃ´nio atual com patrimÃ´nio alvo
- poderÃ¡ ser consumido por fluxo de caixa simples para comparar saldo do mÃªs com a economia desejada
- poderÃ¡ ser consumido por projeÃ§Ãµes para avaliar se a trajetÃ³ria planejada estÃ¡ alinhada ao padrÃ£o desejado
- poderÃ¡ ser consumido por simulaÃ§Ãµes financeiras para medir qualidade de cenÃ¡rios hipotÃ©ticos
- poderÃ¡ ser consumido por metas como referÃªncia estratÃ©gica
- poderÃ¡ ser consumido por relatÃ³rios e indicadores futuros

### O que jÃ¡ estÃ¡ funcional
- criaÃ§Ã£o automÃ¡tica do Perfil Financeiro Inicial para novos usuÃ¡rios
- criaÃ§Ã£o automÃ¡tica do Perfil Financeiro Inicial para usuÃ¡rios antigos sem perfil
- cadastro dos parÃ¢metros financeiros principais
- atualizaÃ§Ã£o do perfil
- histÃ³rico de vigÃªncia
- leitura da configuraÃ§Ã£o vigente
- identificaÃ§Ã£o visual de quando o usuÃ¡rio ainda usa a rÃ©gua padrÃ£o do sistema
- consumo inicial pelos indicadores financeiros do dashboard
- consumo real pela tela de SaÃºde Financeira
- consumo pelos insights financeiros e pelo resumo consolidado da inteligÃªncia do sistema

### EvoluÃ§Ãµes futuras
- integraÃ§Ã£o real com dashboard
- integraÃ§Ã£o com alertas do radar financeiro
- score de saÃºde financeira
- insights automÃ¡ticos com base no histÃ³rico

## Plano Estratégico Financeiro

### Finalidade
É o módulo que registra a direção financeira deliberadamente escolhida pelo usuário para o longo prazo. Ele complementa o `Perfil Financeiro`, que define a régua de avaliação, com uma camada de intenção, prioridade e estratégia.

### Diferença para o Perfil Financeiro
- o `Perfil Financeiro` define limites, parâmetros e metas numéricas de referência
- o `Plano Estratégico Financeiro` define prioridades, objetivos, princípios e direção de longo prazo
- os dois módulos são complementares e não devem ser confundidos

### O que o usuário faz aqui
- registra objetivos estratégicos
- define prioridades de longo prazo
- descreve princípios importantes para sua jornada financeira
- atualiza a direção escolhida ao longo do tempo

### Dados gerados ou mantidos
- plano estratégico do usuário
- objetivos estratégicos
- prioridades e princípios
- histórico de direção escolhida

### Impacto no restante do sistema
- será consumido pela IA para contextualizar recomendações
- poderá ser consumido por insights e leituras estratégicas futuras
- permitirá avaliar se decisões atuais estão alinhadas com a direção escolhida
- já possui interpretação estratégica preparada para o contexto do Assistente Financeiro
- alimenta a avaliação de Consistência Estratégica usada pelo Assistente Financeiro

### O que já está funcional
- backend funcional com CRUD de versões
- cada atualização cria uma nova versão preservando o histórico
- listagem de versões e carregamento da versão vigente
- a tela frontend já permite visualizar o plano vigente, criar o primeiro plano e gerar nova versão sem sobrescrever o histórico
- a tela frontend também permite cadastrar e editar objetivos estratégicos antes de salvar
- a listagem simples de versões permite consultar versões anteriores de forma compacta
- o usuário pode visualizar uma versão histórica sem alterar o plano ativo

### Evoluções futuras
- consistência estratégica
- IA estratégica

## Metas

### Finalidade
Ã‰ o mÃ³dulo voltado a objetivos financeiros acumulativos. Ele existe para transformar desejos financeiros em acompanhamento estruturado.

### O que o usuÃ¡rio faz aqui
- cadastra metas
- acompanha progresso
- consulta andamento das metas

### Dados gerados ou mantidos
- metas financeiras
- valores objetivos
- progresso associado

### Impacto no restante do sistema
- poderÃ¡ ser consumido por dashboard
- poderÃ¡ conversar com projeÃ§Ãµes e simulaÃ§Ãµes
- poderÃ¡ usar patrimÃ´nio e perfil financeiro como contexto de prioridade e viabilidade

### O que jÃ¡ estÃ¡ funcional
- existe base no backend
- existe estrutura de dados para o mÃ³dulo

### EvoluÃ§Ãµes futuras
- fechamento completo do frontend
- integraÃ§Ã£o com dashboard
- leitura de risco e progresso

## Contas e CartÃµes

### Finalidade
Organiza os meios financeiros utilizados pelo usuÃ¡rio. Esse mÃ³dulo dÃ¡ estrutura para que os lanÃ§amentos sejam vinculados a contas e cartÃµes reais.

### O que o usuÃ¡rio faz aqui
- cadastra contas
- cadastra cartÃµes
- edita dados
- remove ou inativa registros
- usa contas e cartÃµes nos lanÃ§amentos

### Faturas e conta que paga

A tela mostra o saldo das contas, o valor investido e as faturas em aberto. O cálculo fica em `ContasCartoesService`.

- A fatura soma as compras pendentes do cartão de crédito com o mesmo vencimento. O total de faturas em aberto inclui as próximas parcelas.
- **Pagar fatura** aparece na fatura mais antiga em aberto, a partir do dia do fechamento. Antes disso, ela aparece como “Em formação”. Sem datas válidas no cartão, o pagamento fica liberado.
- Pagar marca todas as compras da fatura como pagas e desconta o valor da conta escolhida. Com **Não alterar saldo de nenhuma conta**, só as compras mudam. **Desfazer** reverte os dois.
- A conta que paga é opcional. Quando existe, já vem marcada no pagamento. **Usar sempre esta conta neste cartão** salva a escolha.
- Cartão de débito não tem fatura e não exige dias de fechamento e vencimento.
- Conta ou cartão com lançamentos não pode ser excluído. A tela informa quantos lançamentos impedem e abre a lista filtrada. Ao excluir uma conta sem lançamentos, os cartões ligados a ela continuam, sem conta.

### Dados gerados ou mantidos
- contas
- cartÃµes
- saldos e dados cadastrais associados

### Impacto no restante do sistema
- Ã© consumido diretamente pelos lanÃ§amentos
- pode ser explorado no dashboard em anÃ¡lises por conta e cartÃ£o
- poderÃ¡ influenciar patrimÃ´nio e relatÃ³rios futuros

- pagamentos e recebimentos marcados em Lançamentos e no Dashboard atualizam o saldo da conta escolhida

### O que jÃ¡ estÃ¡ funcional
- CRUD de contas
- CRUD de cartÃµes
- uso real no modal de lanÃ§amentos
- gerenciamento rÃ¡pido via dashboard

### EvoluÃ§Ãµes futuras
- anÃ¡lises mais fortes por conta e cartÃ£o
- melhor integraÃ§Ã£o com patrimÃ´nio
- relatÃ³rios especÃ­ficos por meio financeiro

## Categorias e Subcategorias

### Finalidade
Classifica financeiramente os lanÃ§amentos. Esse mÃ³dulo existe para dar significado aos nÃºmeros e permitir leitura analÃ­tica por tipo de gasto ou receita.

### O que o usuÃ¡rio faz aqui
- cria categorias
- cria subcategorias
- edita classificaÃ§Ãµes
- gerencia a estrutura usada nos lanÃ§amentos

### Dados gerados ou mantidos
- categorias por usuÃ¡rio
- subcategorias por usuÃ¡rio
- relacionamento entre classificaÃ§Ã£o e lanÃ§amentos

### Impacto no restante do sistema
- Ã© consumido pelos lanÃ§amentos
- alimenta grÃ¡ficos e anÃ¡lises do dashboard
- poderÃ¡ alimentar relatÃ³rios por categoria e subcategoria
- ajuda projeÃ§Ãµes e simulaÃ§Ãµes a ganharem contexto analÃ­tico

### O que jÃ¡ estÃ¡ funcional
- CRUD completo
- seed inicial no cadastro do usuÃ¡rio
- integraÃ§Ã£o ponta a ponta com lanÃ§amentos

### EvoluÃ§Ãµes futuras
- refinamento da taxonomia inicial
- anÃ¡lises comparativas mais profundas
- relatÃ³rios mais detalhados por classificaÃ§Ã£o

## RelatÃ³rios

### Finalidade
Ã‰ o mÃ³dulo voltado Ã  leitura consolidada e histÃ³rica do sistema. Deve transformar os dados operacionais em visÃµes mais analÃ­ticas e Ãºteis para decisÃ£o.

### O que o usuÃ¡rio faz aqui
- consulta consolidaÃ§Ãµes financeiras
- compara perÃ­odos
- analisa comportamento financeiro

### Dados gerados ou mantidos
- nÃ£o deve ser um mÃ³dulo de cadastro principal
- consome dados de lanÃ§amentos, patrimÃ´nio, perfil financeiro, metas e demais mÃ³dulos analÃ­ticos

### Impacto no restante do sistema
- depende de quase todos os mÃ³dulos financeiros
- deve sintetizar leituras do sistema em formatos de anÃ¡lise

### O que jÃ¡ estÃ¡ funcional
- existem serviÃ§os e base no backend

### EvoluÃ§Ãµes futuras
- fechamento do frontend
- relatÃ³rios por categoria, conta, cartÃ£o e perÃ­odo
- relatÃ³rios patrimoniais
- relatÃ³rios comparativos com perfil financeiro e metas

## OrÃ§amento

### Finalidade
SerÃ¡ o mÃ³dulo responsÃ¡vel por definir limites planejados de gasto e acompanhar aderÃªncia ao plano financeiro do usuÃ¡rio.

### O que o usuÃ¡rio faz aqui
- definirÃ¡ valores orÃ§ados
- organizarÃ¡ limites por contexto financeiro
- acompanharÃ¡ desvio entre orÃ§ado e realizado

### Dados gerados ou mantidos
- valores planejados de orÃ§amento
- limites e referÃªncias para comparaÃ§Ã£o com despesas reais

### Impacto no restante do sistema
- deverÃ¡ impactar o dashboard
- deverÃ¡ impactar leituras de lanÃ§amentos
- poderÃ¡ dialogar com perfil financeiro, metas e relatÃ³rios

### O que jÃ¡ estÃ¡ funcional
- ainda nÃ£o existe integraÃ§Ã£o funcional concluÃ­da

### EvoluÃ§Ãµes futuras
- definiÃ§Ã£o formal da regra de negÃ³cio
- integraÃ§Ã£o com dashboard e lanÃ§amentos
- comparativo entre planejado e realizado

## Atualização do módulo Assistente Financeiro

A partir da Fase 4.2, o módulo passa a ter também uma camada oficial de design documentada em `docs/AI_DESIGN.md`.

### Complemento funcional

- a infraestrutura técnica da Fase 4.1 permanece a mesma
- a Fase 4.2 iniciou a formalização do comportamento textual da IA
- o primeiro prompt oficial foi estruturado para gerar uma análise consultiva, prudente, educativa e organizada em: diagnóstico, principais riscos, pontos positivos, recomendações, plano de ação e conclusão
- a IA continua consumindo exclusivamente o contexto consolidado derivado de `ResumoFinanceiroIA`

## Atualização do módulo Assistente Financeiro — Base de Conhecimento Financeira

### O que já está funcional no backend

- cada análise real gerada pelo endpoint do Assistente Financeiro passa a ser registrada na **Memória Financeira**
- o sistema preserva o `ResumoFinanceiroIA` usado na geração
- o sistema preserva indicadores resumidos, insights resumidos e perfil financeiro vigente
- o sistema preserva a resposta da IA, sucesso ou falha, e métricas técnicas da chamada
- existem endpoints de listagem e detalhe do histórico
- antes de cada nova análise, o backend recupera um resumo das últimas análises e o envia ao contexto da IA como **Memória Consultiva**
- antes da montagem final do contexto, esse histórico resumido passa pelo `InterpretadorMemoriaFinanceira`, que gera a seção **Evolução Financeira**
- nenhuma tela nova foi criada nesta etapa

### Evolução futura imediata

- a próxima etapa visual será a exibição da análise aprofundada usando essa memória como base histórica
- a evolução posterior da Base de Conhecimento seguirá aprofundando a memória analítica e os especialistas temáticos

## MF Score e calibração do motor financeiro

O `MF Score` já é a referência oficial de risco financeiro do sistema.

### O que isso significa para os módulos

- a **Saúde Financeira** exibe a nota, os próximos passos e as cinco áreas, conforme a seção Tela de Saúde financeira
- o **Assistente Financeiro** passou a usar o score como base executiva da análise
- o **Dashboard** deve consumir apenas o resumo já consolidado, sem recalcular nada
- futuras telas e integrações devem tratar o score como a régua central de avaliação
- o sistema agora preserva histórico mensal do `MF Score` para evolução temporal e auditoria

### O que a nova etapa de calibração faz

- revisa indicadores, pesos, pilares, penalizações e regras críticas
- reforça a separação entre nota de pilar e penalização crítica
- valida cenários oficiais de teste
- consolida explicações sobre subida, queda e tendência do score
- prepara o terreno para o `MF Score Potencial` como evolução futura

### Impacto no sistema

- o Motor Financeiro passa a ser o principal ativo intelectual do produto
- a IA continua apenas comunicando o conhecimento produzido pelo sistema
- qualquer evolução futura deve preservar a arquitetura `Dados -> Indicadores -> MF Score -> IA`







Nota de leitura: a Saúde Financeira separa o comprometimento financeiro futuro de curto prazo da pressão financeira acumulada em horizontes maiores, para evitar confusão entre risco imediato e peso projetado.

### Tela de Saúde financeira

- `GET /api/SaudeFinanceira/{usuarioId}` devolve `leitura` junto do painel. Ela é montada por `ConstrutorLeituraSaudeFinanceira` a partir do resultado pronto e não altera a nota.
- O histórico traz até cinco meses encerrados, e a tela acrescenta a nota atual. A variação só aparece quando o último mês usou a mesma versão do modelo.
- "Por onde começar" mostra até três áreas com nota abaixo de 80, das que mais tiram pontos para as que menos tiram. Uma causa repetida em mais de uma área aparece uma vez.
- Cada área mostra peso, nota e números. Um valor acima do limite da própria pessoa aparece como "Acima do seu limite", mesmo quando a classificação do motor é boa.
- Os descontos fecham a conta entre a soma das áreas e a nota final.
- Plano estratégico e compromissos são opcionais e não reduzem a nota.
- Sem dados essenciais, a tela mostra o que falta preencher no lugar da nota.
- O aviso de contas atrasadas abre `/lancamentos?situacao=atrasado&desde=2000-01-01`.

## Infraestrutura interna de auditoria do MF Score

### Finalidade
Fornecer uma ferramenta técnica de calibração do Motor Financeiro sem criar tela de usuário.

### O que o usuário faz aqui
- o usuário final não interage com esse fluxo
- o uso é interno, para desenvolvimento e auditoria

### Dados gerados ou mantidos
- planilha `.xlsx` de auditoria com cenários sintéticos, score obtido, score esperado, pilares, indicadores críticos e dados de entrada

### Impacto no restante do sistema
- protege a coerência do `MF Score`
- ajuda a validar mudanças que afetam Saúde Financeira, Assistente Financeiro e futuras leituras executivas

### O que já está funcional
- endpoint interno `POST /api/MfScoreAuditoria/GerarPlanilha`
- endpoint interno `POST /api/MfScoreAuditoria/GerarPlanilhaAuditoriaHumana`
- geração da planilha com abas de resumo, cenários, pilares, indicadores críticos e dados de entrada
- execução do motor oficial em personas sintéticas padronizadas
- geração de planilha específica para avaliação humana cega das personas, com campos manuais para nota e observações

### Evoluções futuras
- ampliar a base de personas
- registrar histórico comparativo entre versões do motor
- usar a auditoria como apoio para calibração mais fina do `MF Score`

### Governança técnica
- `docs/MF_SCORE_AUDIT.md` passou a funcionar como documento oficial de governança técnica do Motor Financeiro
- nele ficam registradas coberturas, lacunas, achados e dívida técnica que afetam Saúde Financeira, Assistente Financeiro e futuras camadas analíticas

## Laboratório do MF Score

### Finalidade
É a tela interna de leitura do Motor Financeiro. Seu papel é permitir que produto e desenvolvimento selecionem usuários reais e entendam, de forma auditável, como o `MF Score` foi construído pelo motor oficial.

### O que o usuário faz aqui
- pesquisa usuários reais do sistema
- seleciona um usuário para análise
- abre a leitura completa do `MF Score`
- inspeciona score base, score final, classificação, risco e penalidade total
- consulta pilares, indicadores, indicadores críticos, penalizações e regras críticas
- verifica os dados resumidos usados no cálculo e as observações de limitação/cobertura

### Dados gerados ou mantidos
- não cria dados novos
- não altera usuários
- não persiste snapshots próprios
- consome apenas o resultado oficial do `MF Score` calculado sob demanda para o usuário selecionado

### Impacto no restante do sistema
- melhora a auditabilidade do Motor Financeiro em usuários reais
- ajuda a explicar variações do `MF Score` sem duplicar fórmulas
- complementa a auditoria operacional em planilha e a auditoria humana das personas
- reforça a separação entre cenários sintéticos de calibração e dados reais do sistema

### O que já está funcional
- rota dedicada `/mf-score-laboratorio`
- compatibilidade mantida para `/mf-score-personas`, agora apontando para o laboratório
- listagem de usuários reais e sintéticos
- análise completa do `MF Score` usando o motor oficial
- filtros por todos, usuários reais e usuários sintéticos
- geração e limpeza da Base Oficial de Simulação do MF Score
- exibição de origem, código do cenário, descrição resumida e objetivo do cenário sintético
- exibição de pilares, indicadores, indicadores críticos, penalizações, regras críticas, dados de entrada e limitações
- interface estritamente somente leitura

### Evoluções futuras
- filtros adicionais de busca e recorte de usuários
- comparação lado a lado entre usuários ou competências
- acesso rápido ao histórico mensal do `MF Score` dentro do próprio laboratório

## Atualizacao funcional - MF Score v2.3

- A tela `Saude Financeira` agora evidencia tambem a `Capacidade de Formacao de Reserva`, mostrando quando a reserva ainda esta zerada, mas pode ser formada rapidamente pela sobra mensal atual.
- A leitura patrimonial tambem deixa claro quando o usuario ainda esta em `ponto de partida patrimonial neutro`, evitando confundir inicio de construcao patrimonial com insolvencia.
