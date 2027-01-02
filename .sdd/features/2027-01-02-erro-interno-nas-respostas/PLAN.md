# `erro-interno-nas-respostas` — plano

## Problema

Quando algo falha, a API devolve a exceção completa em `MensagemSistema`, com nomes de classes e caminhos de arquivos. O erro também não fica registrado em log. Consulte a [issue 13](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/13), cuja correção o usuário pediu em 02/01/2027.

## Escopo

- **Dentro** — respostas de erro dos serviços, exceções sem tratamento, registro em log e texto de erro exibido no front.
- **Fora** — mensagens de validação feitas para a pessoa, proteção das rotas e dependências, que têm issues próprias.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Resposta sem pilha de chamadas ou caminho | `FalhaInterna.Registrar` no lugar da exceção, com código curto. |
| Erro completo no log | O mesmo código aparece no registro. |
| A tela não mostra texto técnico | `http.ts` usa só `mensagemUsuario`. |
| Um teste provoca a exceção | `FalhaInternaTestes`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `FalhaInterna` | Registrar a exceção e devolver o texto com o código. | — |
| 2 | Serviços da Application | Trocar os textos que levavam a exceção. | 1 |
| 3 | `UseFalhaInterna` e `Program.cs` | Responder às exceções que nenhum serviço tratou. | 1 |
| 4 | `http.ts` | Parar de mostrar `mensagemSistema` e o corpo bruto. | — |
| 5 | Testes e documentação | Cobrir os dois caminhos e impedir a volta do padrão antigo. | 1 a 4 |

## Validação

Testes do backend, checagem de tipos e lint do front. A API real não é usada.

## Riscos

- Um erro que só trazia `mensagemSistema` passaria a mostrar o texto genérico. Os retornos de erro foram conferidos, e todos preenchem `mensagemUsuario`.
