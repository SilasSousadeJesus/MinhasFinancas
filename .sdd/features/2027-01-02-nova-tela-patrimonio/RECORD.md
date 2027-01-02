# `nova-tela-patrimonio` — registro

## O que mudou

- `DinheiroNasContas` calcula o dinheiro em conta pelos saldos. `PatrimonioService` monta a leitura da tela.
- `BuscarVisaoGeral` devolve também `leitura`. Os campos anteriores continuam e usam o mesmo total.
- Novas rotas autenticadas, com o usuário obtido do token: `PUT /api/Patrimonio/Valores`, `DELETE /api/Patrimonio/Itens/{id}` e `POST /api/Patrimonio/Itens/{id}/Restaurar`.
- Tela nova em `components/patrimonio`, com painel, listas e dois painéis laterais.
- Não há migration.

## Comportamento

- **Dinheiro em conta.** Com contas cadastradas, é a soma dos saldos e não pode ser editado. Sem contas, vale o valor informado pela pessoa.
- **MF Score, Saúde financeira e snapshots** usam o mesmo valor. Para uma data passada, o saldo atual é recalculado sem os movimentos posteriores.
- **Depósito e saque** mudam só a conta. Antes, eram ignorados quando a pessoa não tinha os itens de dinheiro e de investimento no Patrimônio.
- **Evolução.** Até 12 meses, calculados pelos valores registrados em cada data, sem depender de snapshot manual.
- **Valor parado.** Há 3 meses ou mais sem conferência. A rotina anual, que repete o último valor em 1º de janeiro, não conta como conferência. Salvar sem mudar o valor conta.
- **Cadastro.** O valor de um item novo passou a ser registrado na data de hoje. Antes, usava a data de compra e o item já nascia parado.
- **Remoção.** Grava valor zero na data, para o histórico mostrar o item até ela. Desfazer apaga esse zero. Itens removidos antes desta entrega não têm a data e ficam fora da evolução.

## Validação executada

- Backend: 109 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 110 testes, 9 são novos, em `PatrimonioTestes`.
- Benchmark comparado com a versão anterior no mesmo dia. Entre as cinco primeiras notas, que são as exibidas na falha, as de dois cenários mudaram: de 580 para 640, igual à nota esperada, e de 150 para 160, mais perto de 170. As outras três não mudaram. As sete restantes não foram comparadas.
- Front: tipos e build sem erros, lint da pasta de Patrimônio sem avisos.
- Navegador com API simulada: 390, 768, 1024 e 1280 px, temas claro e escuro, carregando, vazio, erro, falha ao salvar, patrimônio negativo, meta alcançada e valores acima de um milhão. Editar, adicionar, atualizar valores, remover e desfazer enviaram os dados esperados.

## Decisões e desvios

- O gráfico e a variação comparam com o fim do mês anterior, e o texto diz isso.
- O aviso diz "há 3 meses ou mais", que é a regra exata.
- Salvar em Atualizar valores marca todos os itens como conferidos hoje, e o painel avisa antes.
- O botão de gerar snapshot saiu da tela. Os snapshots guardados e a rota continuam.
- `AtivoPatrimonialModal`, `PassivoPatrimonialModal` e `SnapshotPatrimonialModal` ficaram sem uso e foram removidos depois, com autorização do usuário em 02/01/2027. As funções do front usadas só por eles também saíram.

## Descobertas fora do escopo

- O item "Investimento em Conta" também guarda valor próprio e pode divergir do valor investido das contas. Registrado na [issue 19](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/19).
- Depósitos, saques e movimentos de investimento mudam o saldo ao serem cadastrados, mesmo pendentes, e a exclusão não devolve o valor. Hoje esses tipos entram só pela planilha ou pela API. Registrado na [issue 20](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/20).

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
