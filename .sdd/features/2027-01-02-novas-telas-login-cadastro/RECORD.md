# `novas-telas-login-cadastro` — registro

## O que mudou

- Login e Cadastro novos, com a mesma estrutura em `components/acesso`.
- A API bloqueia a conta por 5 minutos depois de 5 senhas erradas seguidas e responde 429. A senha certa também é recusada durante a espera. Entrar zera a contagem.
- O cadastro deixou de desligar o bloqueio. Contas antigas passam a tê-lo na primeira tentativa de login, quando a API grava `LockoutEnabled` como verdadeiro.
- O login passou a usar o usuário encontrado pelo e-mail. Antes, quem mudasse o e-mail não conseguia mais entrar, porque o nome de usuário interno continuava com o e-mail antigo.
- Não há migration.

## Comportamento

- **Erros do login.** E-mail sem conta e senha errada mostram o mesmo texto. Muitas tentativas e falta de resposta têm textos próprios.
- **Volta.** Quem tentou abrir uma página sem entrar vê o nome dela e volta para lá. Para o Dashboard, que é o destino padrão, o aviso não aparece.
- **Cadastro.** A tela repete os limites de 20 caracteres da API para nome e senha. Depois de criar, o login abre com o e-mail preenchido. O e-mail passa pelo `sessionStorage`, e não pelo endereço.
- **Conta que já existe.** A API não diz o motivo da recusa. A tela sugere entrar com a conta existente.

## Validação executada

- Backend: 153 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Dos 154 testes, 6 são novos, em `AutenticacaoTestes`.
- Front: tipos, lint e build sem erros.
- Navegador com API simulada: larguras de 320 a 1920 px, temas claro e escuro, campos vazios e inválidos, respostas 400, 401, 404, 429 e 500, espera, volta à página pedida e passagem do cadastro para o login.

## Decisões e desvios

- Saíram os botões de GitHub e Google, que não tinham função.
- Login e cadastro não usam mais a espera global. O próprio botão mostra o andamento.

## Descobertas fora do escopo

- [Issue 31](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/31): o link de login aceita outro site e código.
- [Issue 32](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/32): a API revela quais e-mails têm conta.
- [Issue 33](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/33): a API aceita senhas fracas e recusa senhas longas.
- [Issue 34](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/34): uma falha no meio do cadastro deixa a conta incompleta.
- Editar o usuário aceita um e-mail que já é de outra conta. Depois disso, nenhuma das duas consegue entrar. Proposta ao usuário, sem issue.
- `fundoCinza.jpg` e `logo02.webp` ficaram sem uso e foram removidos em 02/01/2027, com autorização do usuário.

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
