# `nova-tela-projecoes` — registro

## O que mudou

- Lista e detalhe novos em `components/projecao`, com gráfico, mês a mês, painel de edição e ajuste de um mês.
- `Cadastrar` e `Editar` aceitam `despesaMensalFixa`. A API preenche com esse valor os meses que não vieram em `dividasManuaisMensais`.
- O detalhe devolve `despesaMensalFixa`, que é o valor mais repetido nos meses da projeção, e `mediaDespesasRecentes`, a média dos três meses anteriores ao atual que tiveram despesas.
- O resultado devolve `semDespesasLancadas` em cada mês e `mesesSemDespesasLancadas`, contados até o mês do objetivo.
- A API recusa nome vazio, valores negativos e mais de 240 meses ao cadastrar e editar.
- A edição passou a ser gravada de uma vez. Antes, uma falha no meio podia deixar a projeção sem as rendas.
- Não há migration. A conta do acumulado não mudou.

## Comportamento

- **Prazo.** Aparece como "Em N meses" quando a projeção começa no mês atual. Nos outros casos, a tela diz a partir de que mês a contagem começa.
- **Mês que já passou.** Se o mês do objetivo ficou para trás, a tela pede que os valores sejam atualizados.
- **Gráfico.** Vai até dois meses depois do objetivo. Prazos longos são agrupados em até 24 barras.
- **Valor fixo.** Ao mudar o valor, os meses ajustados à mão são mantidos.
- **Desfazer.** Vale para criar, editar, ajustar e excluir. Depois de excluir, desfazer cria outra projeção com os mesmos dados e um novo endereço.

## Validação executada

- Backend: 147 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 148 testes, 10 são novos, em `ProjecaoTestes`.
- Front: tipos, lint e build sem erros.
- Navegador com API simulada: de 390 a 1440 px, temas claro e escuro, carregando, erro, vazio, não encontrada, incompleta, objetivo alcançado, objetivo fora do prazo, acumulado negativo, mês que já passou e textos longos. Todas as ações, os desfazeres e a falha ao salvar e ao excluir foram conferidos.

## Decisões e desvios

- O painel de edição mantém o mês de início e a duração, que já existiam e não estavam no protótipo.
- "O que entra na conta" só fica ao lado da tabela a partir de 1400 px. Abaixo disso, a tabela não caberia inteira.

## Descobertas fora do escopo

- `POST /api/Projecao/Calcular/{usuarioId}` sempre recusa o pedido. Registrado na [issue 29](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/29).
- `ProjecaoLoadingOverlay.tsx` ficou sem uso e foi removido em 02/01/2027, com autorização do usuário.

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
