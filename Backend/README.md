# Backend – SupremaLeeds

API Node.js + Express + TypeScript para geração de leads via **Google Places API** e armazenamento em **Supabase**. Inclui dashboard com métricas agregadas e streaming em tempo real via **SSE**.

---

## Índice

- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Schema e migrações](#schema-e-migrações)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts](#scripts)
- [Endpoints](#endpoints)
- [Estrutura do código](#estrutura-do-código)
- [Documentação adicional](#documentação-adicional)

---

## Pré-requisitos

- **Node.js 20.x** (recomendado: `nvm use 20`)
- **npm** 10+
- Conta **Google Cloud** com **Places API (New)** habilitada
- Projeto **Supabase** (URL + chave **Service Role**)

---

## Instalação

```bash
cd Backend
npm install
```

---

## Schema e migrações

1. **Criar tabelas:** execute `db/schema.sql` no **SQL Editor** do painel Supabase.  
   Cria as tabelas `leads` e `lead_runs`.

2. **Colunas opcionais em `lead_runs`:** se a tabela já existir sem `status`/`duration_ms`, execute:
   ```bash
   # Conteúdo em db/2026-01-31-add-lead-runs-status-duration.sql
   ```
   no SQL Editor. O backend funciona mesmo sem essas colunas (usa fallback nas queries do dashboard).

Detalhes em [../docs/DATABASE.md](../docs/DATABASE.md).

---

## Variáveis de ambiente

Crie um arquivo `.env` na pasta `Backend/` com:

| Variável | Obrigatório | Descrição |
|----------|-------------|-----------|
| `PORT` | Não | Porta do servidor (default: 4000) |
| `GOOGLE_PLACES_API_KEY` | Não | Chave da Google Places API (fallback se nao houver chave salva nas configuracoes) |
| `APP_ENCRYPTION_KEY` | Sim | Chave 32 bytes (hex/base64) para criptografar a API Key no banco |
| `SUPABASE_URL` | Sim | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave **Service Role** do Supabase |
| `PLACES_PRICE_SEARCH_PER_1000` | Não | Preço por 1000 requisições de busca (default: 0) |
| `PLACES_PRICE_DETAILS_PER_1000` | Não | Preço por 1000 requisições de detalhes (default: 0) |
| `DETAILS_CONCURRENCY` | Não | Concorrência ao buscar detalhes (default: 6) |
| `MAX_RESULTS_LIMIT` | Não | Limite máximo de resultados por execução (default: 200) |
| `DEFAULT_RETENTION_DAYS` | Não | Retencao padrao (default: 3) |

> **Segurança:** nunca exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend. Use apenas no backend.

---

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Inicia o servidor em desenvolvimento (tsx) em `http://localhost:4000` |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm run start` | Roda `node dist/server.js` (produção) |

---

## Endpoints

### Saúde

- **GET /health** — Retorna `{ "ok": true }`.

### Leads

- **POST /api/leads/generate** — Gera leads via Google Places e salva no Supabase.  
  Body: `mode`, `city`, `radiusKm`, `type`, `query?`, `maxResults?`.  
  Rate limit: 20 req/min.

### Dashboard (REST)

- **GET /api/dashboard/summary?range=24h\|7d\|30d** — KPIs agregados.
- **GET /api/dashboard/timeseries?range=7d\|30d&bucket=day\|hour** — Séries para gráficos.
- **GET /api/dashboard/top-types?range=7d\|30d&limit=10** — Top tipos (profissões).
- **GET /api/dashboard/recent-runs?limit=10** — Últimas execuções.
- **GET /api/dashboard/cost-by-run?range=7d\|30d&limit=30** — Custo por run.

### Dashboard (SSE)

- **GET /api/dashboard/stream** — Conexão Server-Sent Events. Eventos: `hello`, `run_started`, `run_progress`, `run_finished`, `dashboard_updated`.

Referência completa em [../docs/API.md](../docs/API.md).

---

## Exemplo cURL – Gerar leads

```bash
curl -X POST http://localhost:4000/api/leads/generate \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "nearby",
    "city": "Curitiba, PR",
    "radiusKm": 10,
    "type": "pharmacy",
    "maxResults": 50
  }'
```

---

## Estrutura do código

```
Backend/src/
├── server.ts              # Express app, rotas, middleware de erro
├── config.ts               # Variáveis de ambiente (Google, Supabase, limites)
├── supabase.ts             # Cliente Supabase (service role)
├── controllers/
│   └── leadsController.ts  # POST /api/leads/generate (validação Zod, chamada ao service)
├── middlewares/
│   └── rateLimit.ts        # Rate limit por janela de tempo
├── routes/
│   ├── leadsRoutes.ts      # POST /generate
│   └── dashboard.routes.ts # GET /summary, /timeseries, /top-types, /recent-runs, /cost-by-run, /stream
├── services/
│   ├── leadService.ts      # Geração de leads (Google Places, dedupe, upsert, lead_runs, SSE)
│   ├── googlePlaces.ts     # resolveCityCenter, searchPlaces, getPlaceDetails
│   ├── dashboard.service.ts# Agregações (summary, timeseries, topTypes, recentRuns, costByRun)
│   └── sseHub.ts           # Hub SSE: addClient, removeClient, publish, heartbeat
├── types/
│   └── dashboard.ts        # TimeRangeKey, DashboardSummary, etc.
└── utils/
    ├── addressParser.ts    # Parse de address_components
    ├── asyncHandler.ts     # Wrapper para rotas async
    ├── concurrencyPool.ts  # runWithConcurrency
    ├── cost.ts             # estimateCostUsd
    ├── logger.ts           # logInfo, logError
    ├── normalize.ts        # normalizePhone, normalizeWebsite, scoreLead
    └── timeRange.ts        # parseRange, getRangeWindow, buildBuckets, etc.
```

---

## Documentação adicional

- [../README.md](../README.md) — Visão geral do projeto
- [../docs/API.md](../docs/API.md) — Referência completa da API
- [../docs/DATABASE.md](../docs/DATABASE.md) — Schema e migrações do banco
