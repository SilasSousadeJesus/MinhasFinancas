# Instruções para agentes

O Minhas Finanças usa [a estrutura SDD](.sdd/MAP.md) para trabalho assistido por IA. Considere também os `AGENTS.md` aplicáveis ao caminho da tarefa.

## Leitura obrigatória

Antes de responder ou agir, leia uma vez por tarefa, nesta ordem.

1. [Contrato de execução](.sdd/EXECUTION-CONTRACT.md).
2. [Brief do projeto](.sdd/PROJECT-BRIEF.md).
3. [Mapa operacional](.sdd/MAP.md). Consulte o resumo de retomada do [contexto técnico](AI_CONTEXT.md) conforme o mapa.
4. [Preferências locais](.sdd/local/README.md) e todos os arquivos de preferências existentes em `.sdd/local/`, por último na leitura de entrada.

Para assunto especializado, siga apenas o [guia pertinente](.sdd/knowledge/README.md) e as seções aplicáveis das [regras do projeto](PROJECT_RULES.md).

## Classificação do pedido

- **Pergunta ou análise** — use o mapa e as fontes aplicáveis. Investigue código e testes quando os documentos forem insuficientes.
- **Mudança** — apresente plano conciso e aguarde aprovação explícita antes da escrita, conforme o contrato. Para mudança relevante, prepare [PLAN.md](.sdd/features/template/PLAN.md) e [RECORD.md](.sdd/features/template/RECORD.md) em `.sdd/features/<AAAA-MM-DD>-<slug>/`.
- **Revisão** — confronte o diff com a intenção e o plano, siga os caminhos afetados e priorize defeitos, riscos e lacunas de validação.

## Descobertas durante o trabalho

Encontrou defeito, falha de segurança, melhoria ou ideia de funcionalidade fora do escopo? Avise o usuário e proponha uma issue, sem esperar que ele peça. Crie somente após a aprovação, pelo [comando de registro de issue](.sdd/commands/registrar-issue.md).

## Bootstrap do contexto

Siga o [comando de bootstrap](.sdd/commands/bootstrap-project-context.md) ao inicializar, mapear ou conhecer o projeto pela primeira vez, ou se o mapa estiver materialmente desatualizado.

Preserve alterações locais e os limites do pedido. Use português brasileiro e UTF-8. Mantenha os cálculos financeiros na camada responsável. Cite evidências e informe o que foi verificado e o que ficou pendente.
