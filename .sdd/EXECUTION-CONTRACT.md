# Contrato de execução

Este contrato vale para o trabalho assistido por IA no Minhas Finanças, qualquer que seja a ferramenta.

## 1. Contexto antes de ação

Percorra a leitura de entrada de [AGENTS.md](../AGENTS.md) uma vez por tarefa. Leia este contrato, o [brief](PROJECT-BRIEF.md) e o [mapa](MAP.md), seguidos dos arquivos de [preferências locais](local/README.md). Para assunto especializado, use somente o [guia aplicável](knowledge/README.md) e as fontes que a tarefa exigir. Remissões servem para localizar a informação, sem reiniciar a sequência.

O usuário pode editar o brief a qualquer momento. A intenção de produto registrada ali é fonte primária e prevalece sobre inferências do código.

## 2. Precedência de instruções

1. Segurança, leis, instruções da plataforma e instruções e autorizações explícitas do usuário.
2. Este contrato e os arquivos versionados que regem o trabalho, inclusive as [regras permanentes](../PROJECT_RULES.md).
3. O brief como fonte da intenção de produto.
4. Preferências locais em `.sdd/local/`.
5. Inferências do código e da conversa.

Preferências locais preenchem escolhas em aberto e respeitam os requisitos do contrato. Mantenha segredos fora desses arquivos.

## 3. Gatilho de escrita

Antes de criar, editar, mover ou apagar arquivos, apresente um plano conciso com escopo, arquivos esperados, validação e riscos relevantes. Aguarde aprovação explícita antes de escrever. Se o pedido já autorizar expressamente a execução de um escopo definido após a apresentação do plano, apresente-o e prossiga dentro dessa autorização. Uma autorização de execução no escopo não autoriza ações de alto risco por si só.

Perguntas e investigações somente de leitura dispensam plano. Esclareça ambiguidades materiais antes de executar a ação que depende delas. Confira a branch e preserve alterações locais.

## 4. Segurança e ações de alto risco

Exija autorização expressa antes de executar migrations, alterar dados reais, remover arquivos, acessar ou revelar segredos, operar produção, publicar versões, acionar serviços externos ou contornar revisão, testes e controles existentes. Para ação com impacto irreversível, explique alvo, impacto e possibilidade de reversão antes de pedir autorização. Preserve credenciais e dados financeiros em comandos, logs e documentos.

## 5. Artefatos de demanda

Para mudança relevante, use `.sdd/features/<AAAA-MM-DD>-<slug>/`. Após a aprovação e antes da implementação, grave o [PLAN.md](features/template/PLAN.md) com problema, escopo, rastreabilidade, execução, validação e riscos. Depois da execução, preencha o [RECORD.md](features/template/RECORD.md) com o que mudou, verificações executadas, decisões, desvios e pendências. Registre apenas resultados observados.

Atualize a fonte responsável, o [changelog](../docs/CHANGELOG.md) quando aplicável e o [ponto de retomada](../AI_CONTEXT.md) quando mudar o estado ou a próxima atividade confirmada.

## 6. Validação

Use os comandos do [mapa](MAP.md) e do guia do módulo. Valide proporcionalmente à mudança e explique verificações aplicáveis que ficaram pendentes. Use o diff e a intenção registrada ao revisar.

## 7. Decisões e lacunas

- **Evidência** — fato observado em arquivo, comando, teste ou fonte identificada.
- **Hipótese** — interpretação a confirmar, sem efeito de regra vigente.
- **PENDENTE** — informação que depende do usuário ou de outra fonte ainda indisponível.

Distinga comportamento oficial, evidência histórica e propostas experimentais.

## 8. Descobertas viram issues

Esta regra vale em toda tarefa, sem precisar ser lembrada. Ao encontrar algo fora do escopo aprovado que precise ser corrigido ou criado, como defeito, falha de segurança, teste quebrado, melhoria ou ideia de funcionalidade, avise o usuário e proponha uma issue no GitHub. Não corrija em silêncio nem deixe a descoberta apenas citada em um documento.

Crie a issue somente depois da aprovação explícita do usuário. Siga o [comando de registro de issue](commands/registrar-issue.md) para conferir repetição, montar o texto e escolher as labels. Ao encerrar a tarefa, informe as descobertas ainda não propostas.
