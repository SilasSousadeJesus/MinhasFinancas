# `nova-tela-compromissos-financeiros` — registro

## O que mudou

- Tela nova em `components/compromissos-financeiros`, com resumo, lista do que está em andamento e encerrados.
- Novas rotas autenticadas, com o usuário obtido do token: `PUT /api/CompromissosFinanceiros/Retomar/{id}` e `PUT /api/CompromissosFinanceiros/Restaurar/{id}`.
- `Concluir` e `Cancelar` aceitam uma `data` opcional, usada só para devolver a data original ao desfazer uma retomada. Ela precisa ficar entre a criação do compromisso e agora.
- A API recusa descrição com mais de 1.000 caracteres e anotação com mais de 4.000, os limites que o banco já tinha.
- Não há migration.

## Comportamento

- **Ordem.** Em andamento, do mais antigo ao mais novo. Encerrados, do mais recente ao mais antigo, com cinco visíveis e a opção de ver todos.
- **Desfazer.** Vale para registrar, editar, cumprir, cancelar, retomar e excluir, enquanto o aviso está na tela.
- **Cancelar.** Pede confirmação e explica o efeito na nota de Saúde financeira. O cálculo não mudou.
- **Origem.** Deixou de ser escolhida no cadastro. O que é criado nesta tela é manual, e o que vem do Assistente aparece como "Sugerido pelo assistente".
- **Datas.** A API grava em UTC, e a tela mostra no horário local. Antes, um registro feito à noite podia aparecer no dia seguinte.

## Validação executada

- Backend: 137 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 138 testes, 10 são novos, em `CompromissoFinanceiroTestes`.
- Front: tipos e build sem erros, lint das pastas alteradas sem avisos.
- Navegador com API simulada: 390, 768, 1024 e 1280 px, temas claro e escuro, carregando, erro, vazio, só encerrados, um compromisso, textos longos e falha em uma ação. Todas as ações e os seus desfazeres enviaram as chamadas esperadas.

## Decisões e desvios

- Os encerrados mostram a anotação e têm um menu com Editar e Excluir, que não estava no protótipo. A tela antiga permitia as duas ações.
- `CompromissoFinanceiroModal` continua em uso só no Assistente financeiro e será revisto com aquela tela.

## Descobertas fora do escopo

- Nenhuma nova. As rotas antigas deste controller recebem o usuário no endereço, o que já está na [issue 6](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/6).

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
