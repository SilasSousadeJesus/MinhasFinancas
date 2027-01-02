# `erro-interno-nas-respostas` — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| Serviços | A exceção vai para o log e a resposta leva só um código. | [FalhaInterna](../../../minhas-financas-back-end/MinhasFinancas.Application/Services/FalhaInterna.cs) e os serviços da Application |
| API | Exceções sem tratamento recebem resposta padrão, também em desenvolvimento. | [FalhaInternaExtensions](../../../minhas-financas-back-end/minhas-financas-back-end/Extensions/FalhaInternaExtensions.cs) |
| Front | A tela mostra `mensagemUsuario` ou um texto genérico. | [http.ts](../../../minhas-financas-front-end/src/services/api/http.ts) |

## Comportamento

`MensagemSistema` passou a ser "Falha interna. Código: 1A2B3C4D.". O mesmo código aparece no log da API, no terminal, com a exceção completa, o serviço e a operação.

## Validação executada

- **Testes do backend** — 100 aprovados e 1 falha, de 101. A falha é a do benchmark do MF Score, da [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Um teste lê os serviços e controladores e falha se alguém voltar a colocar a exceção na resposta.
- **Front** — checagem de tipos e lint sem erro.
- **Não executado** — a API real e o banco do usuário.

## Decisões e desvios

- Foi usado um método comum, e não a remoção dos `try/catch`, para manter a mensagem própria de cada operação.
- Foram trocados 80 pontos: os 78 da issue, o tempo limite da IA e a falha por usuário na geração do histórico do MF Score.
- Os avisos de planilha ausente ou em formato errado eram texto puro. Passaram a usar `RetornoGenerico`, para continuarem visíveis na tela.
- As mensagens de validação que usam `ex.Message` foram mantidas, porque são escritas para a pessoa.

## Descobertas fora do escopo

Nenhuma.

## Lacunas ou próximos passos confirmados

Nenhum.
