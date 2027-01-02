# Adoção do SDD no Minhas Finanças

O fluxo SDD mantém a intenção da demanda, a aprovação e as evidências de entrega acessíveis no repositório. O [resumo em PDF](ai-config-model-report.pdf) apresenta o percurso em uma página.

| Componente do modelo | Aplicação no Minhas Finanças |
| --- | --- |
| Entrada e orientação de uso | [AGENTS.md](../AGENTS.md) classifica pedidos e aponta a sequência de leitura. O [README principal](../README.md) explica o uso cotidiano. |
| Contrato | [EXECUTION-CONTRACT.md](../.sdd/EXECUTION-CONTRACT.md) define precedência, aprovação, escrita, validação e limites operacionais. |
| Intenção de produto | [PROJECT-BRIEF.md](../.sdd/PROJECT-BRIEF.md) registra o propósito, os limites e as perguntas em aberto. |
| Mapa e bootstrap | [MAP.md](../.sdd/MAP.md) reúne evidências, módulos, fluxos, comandos e fontes. O [prompt de bootstrap](../.sdd/commands/bootstrap-project-context.md) permite atualizar o levantamento. |
| Guias por assunto | [knowledge/](../.sdd/knowledge/README.md) direciona a leitura para decisões recorrentes de backend, frontend, IA e Motor Financeiro. |
| Descobertas viram issues | O [comando de registro de issue](../.sdd/commands/registrar-issue.md) define aviso, aprovação, modelo e labels. O contrato torna a regra automática em toda tarefa. |
| Plano e registro | [PLAN.md](../.sdd/features/template/PLAN.md) e [RECORD.md](../.sdd/features/template/RECORD.md) acompanham as demandas relevantes. |
| Preferências e versionamento | [local/README.md](../.sdd/local/README.md) orienta o uso e o [.gitignore](../.gitignore) preserva a privacidade dos arquivos locais. |
| Relatório em Markdown e PDF | Este guia registra a adaptação e aponta para a [demanda de implantação](../.sdd/features/2026-12-31-implantacao-sdd/RECORD.md). |

## Da solicitação à entrega

1. Descreva problema, resultado esperado e limites. A sessão lê contrato, brief, mapa e preferências locais, e abre os guias acionados pelo assunto.
2. Revise o plano apresentado. Após a aprovação explícita conforme o contrato, a sessão copia o template de plano para `.sdd/features/<AAAA-MM-DD>-<slug>/PLAN.md` e implementa o escopo aprovado.
3. Confira o diff contra a intenção, execute a validação aplicável e preencha `RECORD.md` com evidências, decisões e pendências. Use uma sessão independente quando a demanda previr revisão por outra sessão. Atualize as fontes responsáveis e o changelog conforme a demanda.

## Manutenção do contexto

O [AI_CONTEXT.md](../AI_CONTEXT.md) mantém a retomada. O mapa indica quem responde por cada assunto. O [índice de docs](README.md) permite navegar para as fontes de produto, domínio e histórico. Para mudanças financeiras, confirme a versão do motor, a data das evidências e o estado de adoção de cada proposta nas fontes indicadas pelo mapa.

O relatório original descreve referências históricas a comandos e integrações ausentes da árvore operacional do template. A orientação acima segue os componentes efetivamente versionados no modelo.
