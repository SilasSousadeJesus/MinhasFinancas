# `nova-tela-perfil-financeiro` — registro

## O que mudou

- `ConstrutorLeituraPerfilFinanceiro` compara cada meta e limite com a situação atual, usando os mesmos dados da Saúde financeira.
- `HistoricoPerfilFinanceiro` descreve o que mudou entre uma versão e a anterior.
- `BuscarPerfilFinanceiro` e `SalvarPerfilFinanceiro` devolvem também `leitura` e `mudancas`. Os campos anteriores continuam.
- Nova rota autenticada, com o usuário obtido do token: `POST /api/PerfilFinanceiro/Simular`. Ela calcula a prévia e não grava.
- Tela nova em `components/perfil-financeiro`, com o plano, três metas, dois limites, o que mudou e a anotação.
- Não há migration.

## Comportamento

- **Em dia.** O placar conta só as metas e os limites definidos. Zero ou vazio significa sem meta ou sem limite.
- **Reserva de emergência.** A meta é o número de meses. Ao mudar a meta pela tela, o percentual antigo passa a 100%. Até lá, os dois continuam multiplicados, como no cálculo existente.
- **Dívidas.** O percentual é o do motor, em que financiamentos pesam menos. Por isso, a tela não mostra um limite em reais.
- **Limites.** Passar deles gera aviso em Saúde financeira e não muda a nota.
- **Sugestão inicial.** O aviso some quando a pessoa confirma os valores ou muda qualquer um deles.
- **Desfazer.** Salva de novo os valores anteriores. As duas mudanças ficam no histórico.
- **Anotação.** O texto automático do perfil inicial não aparece como anotação da pessoa.

## Validação executada

- Backend: 116 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 117 testes, 7 são novos, em `PerfilFinanceiroTestes`.
- Front: tipos e build sem erros, lint da pasta sem avisos.
- Navegador com API simulada: 390, 768, 1024 e 1280 px, temas claro e escuro, carregando, erro, falha ao salvar, sugestão inicial, sem metas, sem dados do mês e textos longos. Mudar, remover, desfazer e confirmar enviaram os dados esperados.

## Decisões e desvios

- O investimento mínimo saiu da tela porque nenhum cálculo o usa. O valor guardado é mantido.
- O protótipo mostrava o limite de dívidas em reais. A tela explica que financiamentos pesam menos, para não mostrar um valor diferente do cálculo.

## Descobertas fora do escopo

- O investimento mínimo não participa de nenhum cálculo. Registrado na [issue 23](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/23).

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
