# Design system

Fonte oficial da identidade visual do Minhas Finanças. Consulte antes de criar ou redesenhar uma tela. Os valores vigentes estão em [globals.css](../minhas-financas-front-end/src/app/globals.css) e em [tailwind.config.ts](../minhas-financas-front-end/tailwind.config.ts). Ao mudar um valor, atualize o código e este documento juntos.

Referências visuais, com acesso restrito à conta do usuário: [design system](https://claude.ai/artifact/7rTDBTXMKFEsC4Asr8VVHV) e [protótipo do Dashboard](https://claude.ai/artifact/FQky4ssLdVvM6ajtriksbz).

## Ideia central

**O que aconteceu é sólido, o que está previsto é hachurado, e hoje é amarelo.**

1. **Comece pela resposta.** Cada tela abre com a informação que a pessoa veio buscar.
2. **Separe fato de previsão.** Realizado usa preenchimento cheio. Previsto, pendente e projetado usam hachura ou contorno.
3. **Diga a consequência.** Um número vem com o que ele significa, como “O ponto mais baixo será no dia 20”.
4. **Não julgue.** Despesa não é erro. Reserve alarme para atraso e falha.

## Cores

Use pelo nome no Tailwind, como `bg-profundo` e `text-entrada`. Não escreva cores em hexadecimal nem use a paleta padrão do Tailwind em telas novas.

| Nome | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `fundo` | `#f6f8f6` | `#071d21` | Fundo de toda página. |
| `superficie` | `#ffffff` | `#0d292e` | Cartões, tabelas, campos e diálogos. |
| `superficie-suave` | `#e9f0ee` | `#153840` | Cabeçalho de tabela, trilho de barra e item sob o cursor. |
| `linha` | `#cfdcd9` | `#27505a` | Divisórias e contorno decorativo. Não usar como único limite de um controle. |
| `linha-forte` | `#6a8583` | `#6d959b` | Contorno de campos e botões secundários. Mínimo de 3:1 sobre fundo e superficie. |
| `tinta` | `#0b2a30` | `#eef6f4` | Texto principal sobre fundo, superficie e superficie-suave. |
| `tinta-suave` | `#48636a` | `#a9c3c5` | Texto de apoio sobre fundo, superficie e superficie-suave. |
| `marca` | `#08707a` | `#5cc9cf` | Turquesa da marca. Ação principal, link, item ativo e progresso. Legível como texto sobre fundo e superficie. |
| `sobre-marca` | `#ffffff` | `#06262b` | Texto e ícone sobre marca. |
| `marca-suave` | `#d5efee` | `#12444b` | Fundo de item selecionado e da etiqueta Pago. Texto em tinta. |
| `profundo` | `#07343c` | `#0f4650` | Painel de destaque, um por tela, para a resposta principal. |
| `sobre-profundo` | `#ffffff` | `#ffffff` | Texto principal sobre profundo. |
| `sobre-profundo-suave` | `#b5d6d8` | `#bcdcde` | Texto de apoio e barras sobre profundo. |
| `sol` | `#ffc533` | `#ffc533` | Marca o dia de hoje e a posição atual. Nunca usar como cor de texto sobre fundo claro. |
| `sobre-sol` | `#2b2100` | `#2b2100` | Texto sobre sol. |
| `entrada` | `#1a5fbf` | `#8bbcff` | Receitas e valores que entram. Sempre com sinal + ou rótulo. Sobre fundo e superficie. |
| `entrada-suave` | `#e1ecfb` | `#14335a` | Fundo de etiqueta de receita. Texto em tinta. |
| `saida` | `#b93815` | `#ff9d7d` | Despesas, atraso e ação destrutiva. Sempre com sinal, rótulo ou ícone. Sobre fundo e superficie. |
| `sobre-saida` | `#ffffff` | `#3a1207` | Texto sobre saida. |
| `saida-suave` | `#fde8e0` | `#522417` | Fundo de erro e da etiqueta Atrasado. Texto em tinta. |
| `investimento` | `#76489e` | `#cfa8ee` | Investimentos e patrimônio. Sobre fundo e superficie. |
| `investimento-suave` | `#f0e6f8` | `#3d2a52` | Fundo de etiqueta de investimento. Texto em tinta. |
| `atencao` | `#855400` | `#ffce5c` | Ícone e texto de aviso que ainda permite agir. Sobre superficie e atencao-suave. |
| `atencao-suave` | `#fff0c7` | `#473608` | Fundo de aviso. Texto em tinta. |
| `foco` | `#08707a` | `#5cc9cf` | Anel de foco, 3px sólido, sobre fundo e superficie. Sobre profundo, usar sol. |
| `categoria-1` | `#08707a` | `#5cc9cf` | Primeira categoria em gráficos. Rotular direto no gráfico. |
| `categoria-2` | `#c07c00` | `#ffc533` | Segunda categoria em gráficos. |
| `categoria-3` | `#76489e` | `#cfa8ee` | Terceira categoria em gráficos. |
| `categoria-4` | `#d4552f` | `#ff9d7d` | Quarta categoria em gráficos. |
| `categoria-5` | `#3b82d0` | `#8bbcff` | Quinta categoria em gráficos. |
| `categoria-6` | `#6f8281` | `#93abac` | Demais categorias, agrupadas em Outras. |

- `profundo` aparece na navegação e em um painel por tela. Dentro dele, texto e botões brancos usam branco fixo nos dois temas.
- `sol` significa “agora”. Não o use como enfeite.
- `entrada` e `saida` sempre vêm com sinal, rótulo ou ícone. A cor não pode ser a única diferença.

Os componentes do shadcn/ui usam nomes próprios, que apontam para estas cores: `primary` é `marca`, `muted` e `secondary` são `superficie-suave`, `accent` é `marca-suave`, `destructive` é `saida`, `border` é `linha`, `input` é `linha-forte` e `ring` é `foco`.

## Tipografia

**Gabarito** (`font-titulo`) em títulos e valores de destaque. **Public Sans** (`font-sans`, padrão) no restante. As duas são carregadas por `next/font` no [layout raiz](../minhas-financas-front-end/src/app/layout.tsx).

| Estilo | Tamanho e linha | Peso | Uso |
| --- | --- | --- | --- |
| Valor de destaque | 52/54 px, 36 px no celular | 700 | A resposta principal, uma vez por tela. |
| Valor de cartão | 28/32 px | 600 | Indicadores. |
| Título da página | 32/36 px | 700 | Um por página. |
| Título de seção | 22/28 px | 600 | Seções e diálogos. |
| Título de cartão | 18/24 px | 600 | Cartões. |
| Corpo | 16/24 px | 400 | Texto corrido. |
| Corpo menor | 14/20 px | 400 | Linhas de tabela e apoio. |
| Legenda | 13/18 px | 400 | Eixos e notas. É o menor tamanho permitido. |

Valores usam `tabular-nums`. Em tabelas, alinhe à direita.

## Forma e espaço

- Raio de 10 px em controles, 16 px em cartões e 28 px no painel de destaque (20 px no celular).
- Cartões têm contorno e nenhuma sombra. `shadow-flutuante` é só para o que flutua, como diálogo e menu.
- Cartões usam 24 px por dentro. Entre cartões, 16 ou 24 px.

## Peças prontas

| Peça | Onde está | Quando usar |
| --- | --- | --- |
| Menu lateral e barra do celular | [Sidebar](../minhas-financas-front-end/src/components/Sidebar/Sidebar.tsx) e [MenuNavegacao](../minhas-financas-front-end/src/components/NavegacaoMenu/MenuNavegacao.tsx) | Já incluídos em toda rota autenticada pelo layout. Não inclua na tela. |
| Painel de destaque | classe `painel-profundo` | Uma vez por tela, para a resposta principal. |
| Hachura | classe `hachura` | Tudo o que é previsto. Herda a cor do texto. |
| Saldo por dia | [PainelSaldo](../minhas-financas-front-end/src/components/dashboard/PainelSaldo.tsx) | Evolução diária com fato, hoje e previsão. |
| Pagar e receber | [useEfetivacao](../minhas-financas-front-end/src/components/lancamentos/useEfetivacao.tsx) | Qualquer botão que marque lançamento como pago ou recebido. Pergunta a conta quando falta. |
| Situação do lançamento | [EtiquetaSituacao](../minhas-financas-front-end/src/components/lancamentos/EtiquetaSituacao.tsx) | Concluído, pendente, atrasado ou cancelado. Sempre com ícone e texto. |
| Painel de filtros | [PainelFiltros](../minhas-financas-front-end/src/components/lancamentos/PainelFiltros.tsx) | Referência para telas com muitos filtros. |
| Painel de formulário | [PainelFormulario](../minhas-financas-front-end/src/components/contas-cartoes/PainelFormulario.tsx) | Cadastro e edição curtos, sem sair da tela. Ações fixas no rodapé. |
| Aviso com Desfazer | [AvisoFlutuante](../minhas-financas-front-end/src/components/AvisoFlutuante.tsx) | Confirma uma ação por 8 segundos e oferece desfazer quando possível. |
| O que mudou | [Mudancas](../minhas-financas-front-end/src/components/Mudancas.tsx) | Histórico por data, com os cinco mais recentes à vista. |
| Valores e datas | [formatos.ts](../minhas-financas-front-end/src/lib/formatos.ts) | Reais, sinal e dia do mês. |
| Telas de entrada | [PaginaAcesso](../minhas-financas-front-end/src/components/acesso/PaginaAcesso.tsx), com [CampoAcesso](../minhas-financas-front-end/src/components/acesso/CampoAcesso.tsx) e [AvisoAcesso](../minhas-financas-front-end/src/components/acesso/AvisoAcesso.tsx) | Páginas fora do login. A identidade fica ao lado do formulário e vira uma faixa no celular. |
| Escolha entre poucas opções | [Segmentos](../minhas-financas-front-end/src/components/configuracoes/Segmentos.tsx) | Até quatro opções curtas, todas visíveis. |
| Botões, campos, diálogos e tabelas | [components/ui](../minhas-financas-front-end/src/components/ui/) | Já seguem as cores e os raios. |

## Telas de lista

A tela de [Lançamentos](../minhas-financas-front-end/src/components/lancamentos/LancamentosManager.tsx) é a referência.

- A lista vem primeiro. Acima dela ficam só o período, a busca e o botão Filtros, em uma linha no computador.
- Os demais filtros ficam em um painel à direita, que ocupa a tela toda no celular. Eles valem na hora.
- Cada filtro em uso vira uma etiqueta removível. O botão mostra a quantidade.
- Deixe visível só a ação principal da linha. As outras ficam no menu de três pontos.
- Use tabela a partir de 1280 px e lista abaixo disso.
- Ao recarregar, mantenha os itens esmaecidos. O esqueleto é só para a primeira carga.

## Texto da interface

Complementa as regras de idioma do [PROJECT_RULES](../PROJECT_RULES.md).

- Trate a pessoa por “você” e escreva frases curtas.
- Use maiúscula só no início, como em “Novo lançamento”.
- Comece botões com verbo.
- Em erros, diga o que houve e como resolver.
- Não use emoji nem exclamação.

## Estados e acessibilidade

- Toda tela com dados trata carregando, vazio e erro. O vazio diz o primeiro passo. O erro oferece nova tentativa.
- Contraste mínimo de 4,5:1 em texto e 3:1 em contorno de controle, nos dois temas.
- Área de toque de pelo menos 40 px. Botões principais têm 44 px.
- Foco visível em todo controle. Sobre `profundo`, o foco é `sol`.
- Ícones da biblioteca Lucide acompanham texto. Sozinhos, precisam de nome acessível.
- Animações param quando o sistema pede menos movimento.

## Situação da adoção

O Dashboard, as telas de Login, de Cadastro, de Configurações, de Lançamentos, de Contas e cartões, de Saúde financeira, de Patrimônio, de Perfil financeiro, de Fluxo de caixa, de Compromissos financeiros, de Projeções, do Assistente financeiro e do Plano estratégico e o menu seguem o design system por inteiro. Os diálogos de novo lançamento, edição e parcelamento ainda usam a organização anterior. As demais telas autenticadas receberam cores, fontes e menu, mas o conteúdo ainda usa a organização anterior e parte das cores antigas.
