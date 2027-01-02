# `nova-tela-fluxo-de-caixa` — registro

## O que mudou

- `ConstrutorLeituraFluxoCaixa` calcula 12 meses, com a sobra, a comparação com o mês anterior e com a meta do perfil, as categorias e a situação de cada lançamento.
- Nova rota autenticada, com o usuário obtido do token: `GET /api/FluxoCaixa?ano&mes`. Sem parâmetros, vale o mês atual.
- Tela nova em `components/fluxo-caixa-simples`. A exportação usa a rota que já existia.
- `/lancamentos` aceita também `mes` (AAAA-MM) e `tipo`.
- `PainelFormulario` aceita o texto do botão durante o envio.
- Não há migration.

## Comportamento

- **Base.** Conta receitas e despesas pela data de vencimento e ignora os cancelados. Transferências, depósitos, saques e investimentos ficam de fora, como antes.
- **Período.** O padrão tem 5 meses antes do atual e 6 depois. Ao sair dele, o gráfico avança ou volta 12 meses. A navegação deixou de parar em 12 meses.
- **Meta.** É a meta de guardar do perfil vigente. Nos meses passados, o texto diz "meta atual". Sem meta, não há comparação.
- **Mês futuro.** Não compara com o mês anterior nem com a meta, porque só conta o que já está lançado.
- **Tudo pago.** Só aparece quando todos os lançamentos foram pagos, inclusive em meses passados.
- **Atrasado.** Vale para despesa pendente com vencimento anterior a hoje, como em Lançamentos. Receita não atrasa.
- **Celular.** O valor sobre cada barra só aparece a partir de 1024 px. Nas telas menores, tocar no mês mostra o valor no título.

## Validação executada

- Backend: 127 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 128 testes, 11 são novos, em `FluxoCaixaTestes`.
- Front: tipos e build sem erros, lint das pastas alteradas sem avisos.
- Navegador com API simulada: 390, 768, 1024 e 1280 px, temas claro e escuro, carregando, erro, falha ao trocar de período, falha ao exportar, mês vazio, sem nenhum lançamento, só receitas, mês negativo, mês futuro e textos longos. A exportação do ano e o link para Lançamentos enviaram os dados esperados.

## Decisões e desvios

- A lista por data mostra também a categoria, que não estava no protótipo.
- O mês vazio mantém o gráfico quando há dados nos outros meses, para a pessoa sair dele com um clique.

## Descobertas fora do escopo

- A rota `GET /api/Lancamento/FluxoCaixaSimples/{usuarioId}` deixou de ser usada pelo front. Foi mantida e a remoção depende de aprovação.

## Lacunas

- Conferência com a API real e MySQL, e da planilha gerada, a cargo do usuário na `develop`.
