# `nova-tela-configuracoes` — plano

## Problema

A tela de Configurações mostrava textos técnicos e escondia as subcategorias. Excluir uma categoria com lançamentos falhava sem dizer o motivo. O usuário escolheu a versão A do protótipo em 02/01/2027, com as mudanças na API.

## Escopo

- **Dentro** — categorias e subcategorias; aba Sua conta com nome e tema; quantidade de lançamentos; mover e excluir; acentos das categorias iniciais; testes e documentação.
- **Fora** — troca de e-mail (issue 36), proteção das rotas por usuário (issue 6), renomear categorias de contas existentes e mudança no banco.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Tudo à vista | `LinhaCategoria`, com as subcategorias e a quantidade. |
| Excluir sem perder lançamentos | Parâmetro `destinoId` nas rotas de exclusão. |
| Quantidade por categoria | Rota `BuscarCategoriasComUso`. |
| Acentos em contas novas | `categorias-iniciais.json`. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `CategoriaRepository`, `CategoriaAppService` e controller | Contar, mover e excluir na mesma transação. | — |
| 2 | `categorias-iniciais.json` e `Nomes` | Acentos e comparação que aceita os nomes antigos. | — |
| 3 | `components/configuracoes` | As duas abas e o painel lateral. | 1 |
| 4 | Testes e documentação | Cobrir as regras e registrar a entrega. | 1 a 3 |

## Validação

Testes do backend com SQLite em memória, tipos, lint e build do front, e conferência no navegador com API simulada. A API real e o banco do usuário não são usados.

## Riscos

- Mover lançamentos não tem volta. O destino precisa ser da mesma pessoa e do mesmo tipo.
- Códigos que procuram categorias pelo nome precisam aceitar os nomes com e sem acento.
