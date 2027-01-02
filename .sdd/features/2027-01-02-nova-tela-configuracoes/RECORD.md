# `nova-tela-configuracoes` — registro

## O que mudou

- Tela nova em `components/configuracoes`, com as abas Categorias e Sua conta.
- `GET Categoria/BuscarCategoriasComUso/{usuarioId}` devolve as categorias com a quantidade de lançamentos.
- As rotas de exclusão aceitam `destinoId`. Com lançamentos e sem destino, respondem 409 e explicam o motivo. Com destino, movem e excluem na mesma transação.
- O cadastro de categoria aceita as subcategorias no mesmo pedido.
- O tipo de uma categoria com lançamentos não pode mudar. A API responde 409.
- As categorias iniciais de contas novas têm acentos. "Participacao nos Lucros" virou "Participação (PLR)", porque passava do limite de 20 caracteres.
- `EditarUsuario` aceita só o nome e deixou de devolver a entidade completa, que incluía o hash da senha.
- Não há migration.

## Comportamento

- **Mover categoria.** O destino é outra categoria do mesmo tipo. A subcategoria do lançamento fica vazia, porque ela pertence à categoria excluída.
- **Mover subcategoria.** Os lançamentos vão para outra subcategoria da mesma categoria ou ficam só com a categoria.
- **Desfazer.** Vale para o que foi excluído sem lançamentos. Depois de mover não há volta, e o painel avisa antes.
- **Nome.** A tela guarda o nome novo na sessão. O token recebe esse nome no próximo login.
- **Nomes antigos.** A importação de planilhas e a base de simulação aceitam "Alimentacao" e "Alimentação" como o mesmo nome.

## Validação executada

- Backend: 164 testes aprovados e 1 falha, no benchmark do MF Score, já conhecida na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). As notas obtidas são iguais às do código anterior a esta mudança. Dos 165 testes, 11 são novos.
- Front: tipos, lint e build sem erros.
- Navegador com API simulada: larguras de 320 a 1920 px, temas claro e escuro, criar, editar, mover, excluir e desfazer, nomes vazios e repetidos, busca, lista vazia, espera, erros 409 e 500 e falta de resposta.

## Decisões e desvios

- O protótipo mostrava Desfazer também depois de mover. A API não guarda de onde cada lançamento veio, então a tela pede a confirmação antes.
- Enquanto há busca, os números ao lado dos tipos mostram os resultados de cada um.

## Lacunas

- Sem lacunas conhecidas. O usuário testou a tela na `develop` em 02/01/2027.
