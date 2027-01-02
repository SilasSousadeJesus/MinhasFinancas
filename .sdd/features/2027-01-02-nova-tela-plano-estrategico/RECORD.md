# `nova-tela-plano-estrategico` — registro

## O que mudou

- `ConstrutorLeituraPlanoEstrategico` calcula quanto guardar por mês em cada objetivo e compara o total com o que sobra no mês.
- `HistoricoPlanoEstrategico` descreve o que mudou, agrupado por dia.
- Rotas novas: `GET /api/PlanoEstrategicoFinanceiro/BuscarVisaoGeral/{usuarioId}` e `POST /api/PlanoEstrategicoFinanceiro/Simular`, que não grava.
- `Cadastrar` e `AtualizarVersao` passam a devolver a visão geral: `plano`, `leitura` e `mudancas`.
- Tela nova em `components/plano-estrategico-financeiro`. A lista "O que mudou" virou `components/Mudancas`, usada também no Perfil financeiro.
- Não há migration.

## Comportamento

- **Por mês.** Divide o que falta pelos meses até o prazo, com mínimo de um mês. Objetivos sem valor, sem prazo, atingidos ou vencidos ficam fora da soma.
- **Ordem.** Prioridade e, no empate, prazo mais próximo. A API define a ordem. A pessoa não escolhe mais o número.
- **Prazo.** A tela pede mês e ano e guarda o último dia do mês. Uma data antiga só muda se o mês mudar.
- **Concluir, reabrir e excluir.** Valem na hora e podem ser desfeitos. Desfazer salva de novo os valores anteriores.
- **Cancelados.** Continuam na lista, identificados, e podem ser reabertos. A tela não cancela mais objetivos. Para desistir de um, exclua.
- **Situação.** Um objetivo planejado que recebe valor passa a em andamento.
- **Histórico.** Mudanças do mesmo dia aparecem juntas. O que voltou ao valor original no dia não aparece. Salvar sem mudança não cria versão.
- **Plano sem objetivos.** É aceito em uma atualização, para permitir excluir o último. A tela volta ao convite inicial.

## Validação executada

- Backend: 179 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Os testes novos estão em `PlanoEstrategicoTestes`.
- Front: tipos, lint e build sem erros.
- Navegador com API simulada: larguras de 320 a 1920 px, temas claro e escuro, sem plano, sem renda, prazo vencido, valor atingido, cancelado, textos e valores longos, erro ao carregar e ao salvar. Criar, editar, atualizar valor, concluir, reabrir, excluir e desfazer funcionaram, sem erros no console.

## Decisões e desvios

- As versões antigas não abrem mais inteiras na tela. "O que mudou" ocupa esse lugar, e as rotas antigas de consulta continuam na API.
- As observações antigas aparecem como "Outra anotação" só para quem já tinha escrito nelas.

## Lacunas

- Conferência com a API real e MySQL, a cargo do usuário na `develop`.
- Não há teste automatizado no front.
