# Registrar uma descoberta como issue

Use este comando quando o trabalho revelar algo que precisa ser corrigido ou criado e que está fora do escopo aprovado. Exemplos: defeito, falha de segurança, teste quebrado, dívida técnica, documentação errada, melhoria de tela ou ideia de funcionalidade.

O aviso é automático. A criação da issue depende da aprovação do usuário.

## Passo a passo

1. **Confirme a descoberta.** Reúna a evidência no código, em teste ou em documento. Separe fato de hipótese, conforme o [contrato](../EXECUTION-CONTRACT.md).
2. **Procure repetição.** Consulte as issues abertas e fechadas antes de propor.
   ```powershell
   gh issue list --state all --search "<termos do assunto>"
   ```
3. **Avise e proponha.** Diga em poucas linhas o que foi encontrado, qual o efeito para quem usa, o título sugerido e as labels. Junte várias descobertas em uma única proposta. Avise na hora quando houver risco para dados, dinheiro ou acesso, ou quando a descoberta impedir o trabalho atual. Nos demais casos, avise na entrega.
4. **Aguarde a aprovação.** Sem ela, não crie a issue e não corrija fora do escopo. A aprovação vale para as issues propostas naquele pedido.
5. **Crie a issue** com o modelo e as labels abaixo e informe o link.
6. **Registre** o link na seção de descobertas do `RECORD.md` da demanda. Registre também o que foi proposto e recusado, para não propor de novo sem fato novo.

Um defeito causado pela própria mudança, ou dentro do escopo aprovado, é corrigido na demanda e não vira issue.

## Modelo

O texto precisa bastar para entender e retomar o assunto meses depois, sem a conversa original.

```md
## Resumo

O problema ou a oportunidade e o efeito para quem usa, em uma ou duas frases.

## Contexto

De onde veio e por que importa. Inclua links de PR, issue ou documento.

## Como reproduzir

Passos, resultado esperado e resultado observado. Em funcionalidade nova, troque por "Como funcionaria".

## Análise

A causa, com a evidência. Marque o que ainda é hipótese.

## Proposta de solução

O que fazer, por camada ou em etapas, e as alternativas relevantes.

## Onde mexer

Arquivos do back, do front e dos documentos.

## Pronto quando

Condições que podem ser conferidas.
```

Falhas de segurança podem ser detalhadas por inteiro, conforme autorização do usuário em 02/01/2027. Ela vale enquanto o projeto for pessoal e a API rodar só no computador do usuário. Confirme de novo se isso mudar. Nunca inclua credenciais, tokens, dados pessoais ou dados financeiros reais.

## Labels

Use uma label de urgência, uma ou mais de tipo e uma ou mais de área.

| Grupo | Label | Quando usar |
| --- | --- | --- |
| Urgência | `urgência: máxima` | Toda falha de segurança. É a primeira da fila quando as issues forem resolvidas. |
| Urgência | `urgência: alta` | Risco para dados ou dinheiro sem ser falha de segurança. |
| Urgência | `urgência: média` | Resolver nas próximas entregas. |
| Urgência | `urgência: baixa` | Resolver quando houver espaço. |
| Tipo | `bug` | Algo funciona errado. |
| Tipo | `enhancement` | Melhoria ou funcionalidade nova. |
| Tipo | `documentation` | Documentação ausente, errada ou desatualizada. |
| Tipo | `segurança` | Falha de segurança ou proteção de acesso e de dados. Sempre com `urgência: máxima`. |
| Tipo | `tipo: teste` | Testes automatizados. |
| Tipo | `tipo: design` | Telas e adoção do design system. |
| Área | `área: back` | API, banco ou cálculos. |
| Área | `área: front` | Telas. |
| Área | `área: docs` | Documentação. |

Se nenhuma label servir, proponha a nova junto com a issue.

## Quando resolver

Por decisão do usuário em 02/01/2027, a prioridade é construir e integrar as telas. Issues abertas ficam na fila.

- Resolva uma issue durante uma tela somente quando ela for imprescindível para construir ou integrar essa tela. Explique o motivo no plano.
- Quando o usuário pedir para resolver issues, comece pelas que têm a label `segurança`.

## Criação

Escreva o corpo em um arquivo temporário UTF-8 fora do repositório, para preservar os acentos.

```powershell
gh issue create --title "<título>" --body-file "<arquivo>" --label "urgência: média" --label "bug" --label "área: back"
```
