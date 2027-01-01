# Frontend

Leia para alterações em rotas, formulários, autenticação web, apresentação de indicadores ou integração com a API.

## Invariantes

Use as [regras de frontend, organização e padronização](../../PROJECT_RULES.md) e o [guia de módulos](../../docs/MODULE_GUIDE.md) para o fluxo de cada tela. Siga o [design system](../../docs/DESIGN_SYSTEM.md) para cores, fontes, peças e estados da tela. Apresente dados analíticos fornecidos pela API e mantenha validações críticas no backend. Consulte a [visão do produto](../../docs/PRODUCT_VISION.md) e o [roadmap](../../docs/ROADMAP.md) quando a mudança envolver finalidade ou prioridade.

## Onde trabalhar e como validar

- As rotas e o [layout raiz](../../minhas-financas-front-end/src/app/layout.tsx) ficam em [src/app](../../minhas-financas-front-end/src/app/). Os componentes estão em [src/components](../../minhas-financas-front-end/src/components/). O menu vem do [layout autenticado](<../../minhas-financas-front-end/src/app/(authenticated)/layout.tsx>). Não o inclua na tela.
- Confira o [exemplo de ambiente](../../minhas-financas-front-end/.env.example) e o [cliente de API](../../minhas-financas-front-end/src/services/api/) antes de investigar requisições. `NEXT_PUBLIC_API_BASE_URL` configura a URL usada pelo cliente.
- Com Node.js e as dependências do [manifesto](../../minhas-financas-front-end/package.json) disponíveis, use `npm run dev`, `npm run lint` e `npm run build` em `minhas-financas-front-end`. O manifesto não declara script de testes web. Confira manualmente o fluxo alterado, inclusive carregamento, erro e autenticação quando couber.

## Armadilhas

Verifique a origem da API, o perfil HTTP local e o encaminhamento de sessão quando a interface não carregar dados autenticados. No lançamento por texto, preserve a revisão antes da confirmação e consulte o [guia de IA](integracoes-ia.md).
