# Frontend – SupremaLeeds

Aplicação **React + TypeScript + Vite** para login, dashboard em tempo real e coletor de leads. Consome a API do backend (REST + SSE) e exibe métricas, gráficos (Recharts) e monitoramento de execuções.

---

## Índice

- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts](#scripts)
- [Fluxo e telas](#fluxo-e-telas)
- [Estrutura do código](#estrutura-do-código)
- [API client e hooks](#api-client-e-hooks)
- [Documentação adicional](#documentação-adicional)

---

## Pré-requisitos

- **Node.js 20.x** (recomendado: `nvm use 20`)
- **npm** 10+
- Backend rodando (ex.: `http://localhost:4000`) para geração de leads e dashboard

---

## Instalação

```bash
cd Frontend
npm install
```

---

## Variáveis de ambiente

Crie ou ajuste o arquivo `.env` na pasta `Frontend/`:

| Variável | Descrição |
|----------|-----------|
| `VITE_API_URL` | URL base da API (ex.: `http://localhost:4000`) |
| `VITE_SUPABASE_URL` | (Opcional) URL do Supabase, se o front acessar direto |
| `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | (Opcional) Chave pública do Supabase |

O dashboard e o coletor de leads usam `VITE_API_URL` para chamar o backend. O login e listagem de todos usam o cliente Supabase quando configurado.

> **Observação:** use apenas chaves **públicas** do Supabase no frontend.

---

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Vite em desenvolvimento; acesse `http://localhost:5173` |
| `npm run build` | Build de produção (`dist/`) |
| `npm run preview` | Servir o build localmente para testar |
| `npm run lint` | ESLint |

---

## Fluxo e telas

1. **Login** — Checagem de token no `localStorage`; se não houver token, exibe tela de login. Após login, recarrega e entra no módulo principal.

2. **Modules (layout fixo)** — Sidebar sempre visível com:
   - **Dashboard** — KPIs (leads hoje, custo hoje, buscas no mês, custo médio por lead), gráficos (custo/leads ao longo do tempo, profissões mais buscadas), monitoramento em tempo real (últimas execuções), top profissões. Range 24h/7d/30d no header. Status do servidor (online/offline) via SSE.

   - **Nova Busca** — Coletor de leads: filtros (modo, cidade, raio, tipo, query, maxResults), geração via `POST /api/leads/generate`, tabela de resultados e exportação CSV.

   - **Resultados / Configurações** — Placeholders “Em breve”.

   - **Sair** — Remove token e recarrega a página.

3. **Tempo real** — Conexão SSE em `/api/dashboard/stream`. Eventos `run_started`, `run_progress`, `run_finished`, `dashboard_updated` atualizam a lista de atividades e o status online/offline no header.

---

## Estrutura do código

```
Frontend/src/
├── main.tsx, index.html, index.scss
├── App.tsx                    # Estado de view (dashboard|leads|results|settings), renderiza Modules
├── api/
│   ├── index.ts               # API_URL, authHeaders, postJson
│   ├── leadsApi.ts            # generateLeads, tipos GenerateLeadsRequest/Response
│   └── dashboardApi.ts        # fetchDashboardSummary, fetchDashboardTimeseries, fetchDashboardTopTypes, fetchDashboardRecentRuns
├── components/
│   └── leads/
│       ├── FiltersForm.tsx    # Formulário de filtros (modo, cidade, raio, tipo, query, maxResults)
│       ├── CostSummary.tsx     # Resumo de custo e progresso
│       ├── LeadsTable.tsx      # Tabela de leads
│       └── ExportButtons.tsx  # Botões de exportação CSV
├── constants/
│   ├── placeTypes.ts          # Lista de tipos (value/label) para UI
│   └── pricing.ts             # estimateCostLocal, formatUsd
├── hooks/
│   ├── useDashboard.ts        # summary, timeseries, topTypes, recentRuns, loading, error, refetch, applySummaryUpdate, setRecentRuns
│   └── useDashboardStream.ts  # EventSource em /api/dashboard/stream, status online/offline, callbacks (onRunStarted, onRunProgress, onRunFinished, onDashboardUpdated)
├── pages/
│   ├── Login.tsx, Login.scss
│   ├── Modules.tsx, Modules.scss   # Layout (sidebar + header + conteúdo por view), dashboard, Nova Busca, placeholders
│   └── LeadsCollector.tsx, LeadsCollector.scss
├── types/
│   └── dashboard.ts           # TimeRangeKey, DashboardSummary, DashboardTimeseries, RecentRunItem, TopTypeItem, eventos SSE
└── utils/
    ├── supabase.ts            # Cliente Supabase (anon)
    └── exportCsv.ts           # exportLeadsCsv (all/phone/website)
```

---

## API client e hooks

- **api/index.ts** — `API_URL` (VITE_API_URL), `authHeaders()`, `postJson()`. Usado por leadsApi e dashboardApi.

- **api/leadsApi.ts** — `generateLeads(body)` → `POST /api/leads/generate`. Tipos: `GenerateLeadsRequest`, `GenerateLeadsResponse`, `ApiError`.

- **api/dashboardApi.ts** — `fetchDashboardSummary(range)`, `fetchDashboardTimeseries(range, bucket)`, `fetchDashboardTopTypes(range, limit)`, `fetchDashboardRecentRuns(limit)`. Base: `GET` em `API_URL` + path.

- **useDashboard(range)** — Busca summary (24h/7d/30d), timeseries, topTypes, recentRuns. Expõe `summaries`, `timeseries`, `topTypes`, `recentRuns`, `loading`, `error`, `refetch`, `refetchSummaries`, `refreshRecentRuns`, `applySummaryUpdate`, `setRecentRuns`.

- **useDashboardStream(handlers)** — Abre `EventSource(API_URL + '/api/dashboard/stream')`. Handlers: `onRunStarted`, `onRunProgress`, `onRunFinished`, `onDashboardUpdated`. Retorna `status` (online/offline). Reconexão automática e detecção de offline após 10 s.

Referência completa da API em [../docs/API.md](../docs/API.md).

---

## Documentação adicional

- [../README.md](../README.md) — Visão geral do projeto
- [../docs/API.md](../docs/API.md) — Referência da API do backend
- [../docs/DATABASE.md](../docs/DATABASE.md) — Schema e migrações do banco
- [../Backend/README.md](../Backend/README.md) — Backend (API, schema, env)
