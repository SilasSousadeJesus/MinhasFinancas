# `novo-dashboard` — plano

## Problema

O Dashboard mostra totais do período, sem dizer quanto dinheiro sobra no fim do mês. A API não entrega o saldo previsto de cada dia, e marcar uma conta como paga altera só o status do lançamento, sem alterar o saldo da conta. A interface usa o tema padrão do shadcn/ui, com cores escritas à mão em várias telas.

O usuário aprovou em 01/01/2027 o design system, a versão A do protótipo e a implementação dos quatro passos abaixo, com o pagamento passando a baixar o saldo da conta.

## Escopo

- **Dentro** — saldo da conta ao pagar, receber, desfazer, editar e excluir; visão do mês na camada analítica; identidade visual e menu lateral compartilhado; tela do Dashboard com carregando, vazio e erro; documentação.
- **Fora** — conteúdo das outras telas, cálculo do MF Score, valor de "Dinheiro em conta" no Patrimônio, recálculo de pagamentos anteriores, execução de migration, operação de ambientes e publicação.

## Rastreabilidade

| Requisito | Entrega |
| --- | --- |
| Pagar baixa e receber soma no saldo da conta | `LancamentoAppService`, `LancamentoRepository` e campos de rastreio em `Lancamento`. |
| Nada do passado é recalculado | Só o lançamento que registrou a conta e o valor aplicados tem o saldo devolvido. |
| Perguntar a conta quando o lançamento não tiver uma | Validação na API e diálogo compartilhado entre Dashboard e Lançamentos. |
| Saldo de cada dia do mês, com atrasadas e compras do cartão por vencimento | `VisaoMensalService`, na camada `AnaliseFinanceira`. |
| Nova identidade em todas as telas pelo menu e pelas cores | Variáveis de tema, fontes e menu lateral. |
| Dashboard conforme a versão A | Componentes em `components/dashboard`. |
| Documentar no padrão do projeto | `docs/DESIGN_SYSTEM.md`, guia do frontend, guia de módulos, glossário, changelog, contexto técnico e este par de artefatos. |

## Execução

| # | Arquivo ou módulo | O que será feito | Depende de |
| --- | --- | --- | --- |
| 1 | `Lancamento`, repositório e migration | Registrar conta e valor aplicados ao saldo. Gravar lançamento e conta na mesma transação. | — |
| 2 | `LancamentoAppService` e controller | Efetivar e desfazer em lote, com escolha da conta. Ajustar edição e exclusão. | 1 |
| 3 | `AnaliseFinanceira/VisaoMensalService` e `DashboardAppService` | Calcular a visão do mês e entregar no Dashboard. | 1 |
| 4 | Testes | Cobrir saldo, desfazer, concorrência, titularidade e projeção. | 2 e 3 |
| 5 | `globals.css`, `tailwind.config.ts`, layout e menu | Aplicar o design system. | — |
| 6 | `components/dashboard` e `LancamentosManager` | Montar a tela e o diálogo de pagamento. | 2, 3 e 5 |
| 7 | Documentação e `RECORD.md` | Registrar o que foi observado. | 1 a 6 |

## Validação

Build da solução, testes do projeto de testes, lint e build web. Conferência visual no computador, no celular e nos dois temas com respostas sintéticas da API. A conferência com MySQL e dados do usuário fica para homologação.

## Riscos

- A API aplica migrations ao iniciar. A primeira execução desta branch altera a estrutura do banco configurado.
- O novo tema muda a aparência de telas que ainda não foram redesenhadas.
- Quem corrige o saldo à mão depois de pagar precisa parar, ou o valor será descontado duas vezes.
- Os dias passados do gráfico são reconstituídos pela data de efetivação e são aproximados.
