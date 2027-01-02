# `novas-telas-login-cadastro` — plano

## Problema

As telas de entrada mostram uma foto cinza, botões de GitHub e Google sem função e erros pouco claros. O cadastro também desligava o bloqueio por tentativas, o que permitia testar senhas sem limite. O usuário escolheu a versão A do protótipo de Login em 02/01/2027 e pediu o Cadastro no mesmo modelo.

## Escopo

- **Dentro** — telas de Login e Cadastro; bloqueio por tentativas na API; testes e documentação.
- **Fora** — destino do link de login (issue 31), resposta que revela o e-mail (issue 32), força da senha (issue 33), cadastro pela metade (issue 34), recuperação de senha e mudança no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Identidade ao lado do formulário | `PaginaAcesso`, usada pelas duas telas. |
| Aviso de muitas tentativas | Bloqueio na API, com resposta 429. |
| Cadastro com texto e desenho próprios | Barras que começam em hoje e frase de início. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `AuthenticationSetup`, `AutenticacaoAppService`, `UsuarioAppService` e controller | Bloqueio de 5 minutos depois de 5 senhas erradas, também para contas antigas. | — |
| 2 | `components/acesso` e `components/formularios` | Estrutura, campos, avisos e os dois formulários. | 1 |
| 3 | Testes e documentação | Cobrir o bloqueio e registrar a entrega. | 1 e 2 |

## Validação

Testes do backend com SQLite em memória e a configuração real de autenticação, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- O bloqueio pode ser usado para travar a conta de outra pessoa por 5 minutos.
- Contas antigas têm o bloqueio desligado no banco. A correção precisa alcançá-las sem migration.
