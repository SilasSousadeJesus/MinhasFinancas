# `nova-tela-assistente-financeiro` — registro

## O que mudou

- Tela nova em `components/assistente-financeiro`, dividida em formulário, análise aberta e texto da IA.
- `lib/analise-assistente.ts` separa a resposta pelos títulos pedidos no prompt, com ou sem acento e numeração.
- O resumo executivo saiu da tela. A nota e a classificação continuam, com link para Saúde financeira.
- O compromisso sugerido abre o mesmo painel da tela de Compromissos, já preenchido.
- A API não mudou e não há migration.

## Comportamento

- **Ordem da resposta.** Conclusão, plano de ação e compromisso sugerido aparecem primeiro. O restante fica em "Ler a análise completa".
- **Resposta fora do formato.** Sem conclusão e sem plano de ação, a tela mostra o texto inteiro.
- **Falha da IA.** A pergunta continua no campo. A API guarda a tentativa, que aparece na lista como "sem resposta" e pode ser refeita.
- **Exclusão.** Pede confirmação e não tem desfazer, porque a API não restaura análises.
- **Imagens.** Imagens no texto da IA não são carregadas, para a tela não buscar nada em outro site.

## Validação executada

- Tipos, lint e build sem erros.
- Leitura da resposta: títulos com `###`, títulos em negrito, sem títulos, resposta cortada e plano dividido em grupos.
- Navegador com API simulada: larguras de 320 a 1920 px, temas claro e escuro, pergunta vazia, espera, resposta, falha da IA, perguntar de novo, criar compromisso, copiar, excluir, ver mais, lista vazia, textos longos, erros 500 e perguntar enquanto outra análise abre.

## Decisões e desvios

- A linha da nota não cita o mês, porque o cálculo é o de hoje.
- A lista não mostra a pontuação de cada análise, porque registros antigos podem usar outra escala.
- Sem pergunta, a tela pede um texto. Antes, ela enviava uma pergunta padrão.

## Lacunas

- Conferência com a API real, a OpenAI e MySQL, a cargo do usuário na `develop`.
- Não há teste automatizado no front. A leitura da resposta foi conferida por script fora do repositório.
- Ficaram sem uso e aguardam autorização para remoção: `CompromissoFinanceiroModal.tsx`, `lib/assistente-financeiro-textos.ts`, `lib/conclusao-financeira-builder.ts` e `services/api/resumo-financeiro-ia.ts`.
