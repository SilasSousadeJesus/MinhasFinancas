# `nova-tela-saude-financeira` — registro

## O que mudou

| Área | Mudança | Arquivos principais |
| --- | --- | --- |
| Cálculo | Leitura da nota com histórico por mês, próximos passos, números de cada área e descontos. | [ConstrutorLeituraSaudeFinanceira](../../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/ConstrutorLeituraSaudeFinanceira.cs), [LeituraSaudeFinanceira](../../../minhas-financas-back-end/MinhasFinancas.Domain/Services/AnaliseFinanceira/Modelos/LeituraSaudeFinanceira.cs) |
| API | O painel de Saúde financeira devolve `leitura`. Os campos anteriores continuam. | [MfScoreCalculoAppService](../../../minhas-financas-back-end/MinhasFinancas.Application/Services/MfScoreCalculoAppService.cs) |
| Tela | Nota, próximos passos e áreas que abrem com um clique. | [SaudeFinanceiraManager](../../../minhas-financas-front-end/src/components/saude-financeira/SaudeFinanceiraManager.tsx), [PainelNota](../../../minhas-financas-front-end/src/components/saude-financeira/PainelNota.tsx), [AreasDaNota](../../../minhas-financas-front-end/src/components/saude-financeira/AreasDaNota.tsx) |
| Lançamentos | O endereço aceita `situacao`. | [lancamentos/page.tsx](../../../minhas-financas-front-end/src/app/(authenticated)/lancamentos/page.tsx) |

Não há migration. Fórmulas, pesos e penalizações do MF Score não mudaram.

## Comportamento

As regras estão no [guia de módulos](../../../docs/MODULE_GUIDE.md).

## Validação executada

- **Testes do backend** — 96 aprovados e 1 falha, de 97. A falha é a do benchmark do MF Score, que já ocorria antes e está na [issue 7](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/7). Em uma cópia temporária com a data de corte ajustada para 31/12/2027, o benchmark passou com esta mudança. Os testes novos usam dados sintéticos.
- **Lint e build web** — concluídos sem erro.
- **Navegador** — Chrome com API simulada, que devolveu painéis gerados pelo motor real com dados fictícios. Houve conferência em 390, 768, 1024 e 1280 px, nos dois temas, com nota alta, nota baixa, atraso, sem renda, sem histórico, sem dados, carregando e erro. Não houve rolagem horizontal. O link de contas atrasadas abriu Lançamentos com o filtro correto.
- **Não executado** — a API real e o banco do usuário.

## Decisões e desvios

- Os textos são montados na API, para a interface não calcular metas nem diferenças.
- O protótipo tinha "Ver metas". Como a tela de Metas ainda está vazia, o passo leva ao Patrimônio.
- O protótipo prometia pontos ao criar um plano. O plano é opcional no modelo e não altera a nota, então o texto foi retirado.
- O índice de dívidas do motor é ponderado por tipo. A tela o chama de "Peso das dívidas sobre os bens" e explica a diferença.
- A tela não chama mais o resumo usado pelo Assistente.
- Os nomes das faixas da régua aparecem em telas largas. Nas menores, fica o nome da faixa atual.

## Descobertas fora do escopo

| Descoberta | Situação | Issue |
| --- | --- | --- |
| A API devolve o erro interno completo em `MensagemSistema`, em 16 pontos de 11 serviços. | Criada | [13](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/13) |
| Metas e Orçamento estão no menu, mas as telas só têm o título. | Criada | [14](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/14) |
| O limite de renda do perfil não muda a classificação de `ComprometimentoRenda`, que usa faixas fixas de 55%, 75% e 95%. As faixas fixas são decisão oficial, e o documento de calibração ainda descreve a regra antiga, pelo limite. | Criada | [15](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/15) |
| O GitHub aponta 96 vulnerabilidades em dependências da branch padrão, 6 críticas, em `next`, `next-auth` e `cross-spawn`. | Criada | [12](https://github.com/SilasSousadeJesus/MinhasFinancas/issues/12) |

## Lacunas ou próximos passos confirmados

- O usuário aprovou a tela e a criação das issues em 02/01/2027.
- Redesenhar o conteúdo das demais telas, uma por vez.
