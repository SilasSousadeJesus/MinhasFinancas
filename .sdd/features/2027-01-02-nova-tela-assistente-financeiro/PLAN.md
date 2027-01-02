# `nova-tela-assistente-financeiro` — plano

## Problema

A tela do Assistente financeiro começava por um resumo longo, repetido em Saúde financeira, e deixava a pergunta no fim. A resposta da IA aparecia inteira, sem destacar a conclusão. O usuário escolheu a versão A do [protótipo](https://claude.ai/artifact/FrdpvC23ECZhyyh5e6RTpw) em 02/01/2027.

## Escopo

- **Dentro** — pergunta, resposta, compromisso sugerido, perguntas anteriores e documentação.
- **Fora** — mudanças na API, no prompt e no banco; conversa contínua; pontuação no histórico.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Perguntar primeiro | `FormularioPergunta`, com sugestões que preenchem o campo. |
| Ver o que importa na resposta | `lerAnalise` separa conclusão, plano de ação, sugestão e detalhes. |
| Não perder a pergunta | O erro mantém o texto, e perguntas sem resposta podem ser refeitas. |
| Rever e excluir | Lista de perguntas anteriores, com confirmação. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `lib/analise-assistente.ts` | Separar a resposta da IA pelos títulos. | — |
| 2 | `components/assistente-financeiro` | Tela nova. | 1 |
| 3 | `CompromissoPainel` | Aceitar um texto inicial. | — |
| 4 | Documentação | Registrar a entrega. | 1 a 3 |

## Validação

Tipos, lint e build do front, leitura de respostas em vários formatos e conferência no navegador com API simulada. A API real, a OpenAI e o banco do usuário não são usados.

## Riscos

- A IA pode não seguir os títulos pedidos. Nesse caso, a tela mostra o texto inteiro.
