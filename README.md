# SupremaLeeds

Plataforma completa de coleta inteligente de leads via **Google Places API** com armazenamento seguro em **Supabase**. Inclui dashboard em tempo real com métricas agregadas, streaming via **SSE** (Server-Sent Events), catálogo permanente de lugares, execuções temporárias com expiração automática e exportação de dados em CSV.

---

## 📋 Índice

- [Visão geral](#-visão-geral)
- [Características principais](#-características-principais)
- [Arquitetura](#-arquitetura)
- [Tecnologias utilizadas](#-tecnologias-utilizadas)
- [Pré-requisitos](#-pré-requisitos)
- [Instalação e configuração](#-instalação-e-configuração)
- [Estrutura do projeto](#-estrutura-do-projeto)
- [Banco de dados](#-banco-de-dados)
- [API (Backend)](#-api-backend)
- [Frontend](#-frontend)
- [Variáveis de ambiente](#-variáveis-de-ambiente)
- [Scripts disponíveis](#-scripts-disponíveis)
- [Segurança e LGPD](#-segurança-e-lgpd)
- [Documentação adicional](#-documentação-adicional)

---

## 🎯 Visão geral

**SupremaLeeds** é uma plataforma completa para geração e gerenciamento de leads de negócios locais utilizando a Google Places API. O sistema foi projetado com foco em segurança, conformidade com LGPD e eficiência na coleta de dados.

### Componentes principais:

- **Backend (Node.js + Express + TypeScript):** API RESTful que gerencia a geração de leads via Google Places (Nearby Search / Text Search), deduplicação por Place ID, armazenamento seguro em Supabase e emissão de eventos em tempo real via SSE.
- **Frontend (React + TypeScript + Vite):** Interface moderna com autenticação, dashboard interativo com KPIs e gráficos (Recharts), coletor de leads com filtros avançados, exportação CSV e monitoramento em tempo real via EventSource.
- **Banco de dados (Supabase/PostgreSQL):** Schema otimizado com catálogo permanente de lugares, execuções temporárias com expiração automática e configurações da aplicação.

---

## ✨ Características principais

### 🔍 Geração de Leads
- Busca por proximidade (Nearby Search) ou texto (Text Search)
- Suporte a múltiplos tipos de negócios (farmácias, contadores, restaurantes, etc.)
- Deduplicação automática por Place ID
- Filtro para buscar apenas novos Place IDs
- Controle de limites e custos estimados

### 📊 Dashboard em Tempo Real
- KPIs agregados (leads salvos, custos, buscas realizadas)
- Gráficos temporais de custos e leads
- Top profissões/tipos mais buscados
- Monitoramento de execuções em tempo real via SSE
- Filtros por período (24h, 7d, 30d)

### 🗄️ Catálogo e Execuções
- **Catálogo permanente:** Armazena apenas Place IDs e metadados (sem dados sensíveis)
- **Execuções temporárias:** Dados sensíveis (telefones, websites) são armazenados temporariamente
- **Expiração automática:** Limpeza automática após período de retenção configurável
- **Exportação:** Geração de CSV sob demanda para execuções não expiradas

### 🔐 Segurança e Conformidade
- Criptografia de chaves da API Google
- Armazenamento temporário de dados sensíveis
- Expiração automática de execuções
- Conformidade com LGPD (dados sensíveis não persistem permanentemente)

### ⚙️ Configurações
- Gerenciamento de chave da API Google (criptografada)
- Limites de leads por execução
- Período de retenção configurável (1, 3, 5, 7, 15 dias)

---

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      FRONTEND (Vite + React + TypeScript)                │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Login (Supabase Auth)                                            │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                              │                                            │
│                              ▼                                            │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Modules (Layout Principal)                                      │   │
│  │  ├─ Sidebar: Dashboard | Nova Busca | Base de Leads |          │   │
│  │  │          Resultados | Configurações | Sair                  │   │
│  │  ├─ Header: Status servidor | Range | Consultas ativas          │   │
│  │  └─ Content:                                                    │   │
│  │     ├─ Dashboard: KPIs, gráficos, monitoramento, top tipos      │   │
│  │     ├─ Nova Busca: Filtros, geração, tabela, exportação        │   │
│  │     ├─ Base de Leads: Catálogo permanente, filtros, exportação  │   │
│  │     ├─ Resultados: Execuções temporárias, exportação             │   │
│  │     └─ Configurações: API Key, limites, retenção                │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                              │                                            │
│  ┌───────────────────────────┴───────────────────────────────────────┐   │
│  │ SSE: EventSource → /api/dashboard/stream                         │   │
│  │      (run_started, run_progress, run_finished, dashboard_updated)  │   │
│  └───────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    HTTP (REST)     │     SSE (event-stream)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Express + TypeScript)                        │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Rotas:                                                          │   │
│  │  ├─ /api/leads/generate      → Geração de leads                │   │
│  │  ├─ /api/leads/runs/:id/export → Exportação de execução        │   │
│  │  ├─ /api/dashboard/*         → Métricas e agregações           │   │
│  │  ├─ /api/dashboard/stream    → SSE em tempo real                │   │
│  │  ├─ /api/catalog/*           → Catálogo permanente             │   │
│  │  └─ /api/settings/*         → Configurações                    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                              │                                            │
│  ┌───────────────────────────┴───────────────────────────────────────┐   │
│  │ Services:                                                         │   │
│  │  ├─ leadService          → Orquestração de geração               │   │
│  │  ├─ googlePlaces         → Integração com Places API             │   │
│  │  ├─ placesCatalogService → Gerenciamento do catálogo             │   │
│  │  ├─ dashboard.service    → Agregações e métricas                 │   │
│  │  ├─ exportService        → Geração de CSV                        │   │
│  │  ├─ settings.service     → Configurações                         │   │
│  │  ├─ cleanupService       → Limpeza de execuções expiradas        │   │
│  │  └─ sseHub               → Hub de eventos SSE                    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      SUPABASE (PostgreSQL)                               │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ places_catalog (Permanente)                                     │   │
│  │  └─ place_id, primary_type, first_seen_at, last_seen_at, ...    │   │
│  │                                                                  │   │
│  │ lead_runs (Temporário - expira)                                 │   │
│  │  └─ run_id, filters, results, cost, status, expires_at, ...     │   │
│  │                                                                  │   │
│  │ lead_run_places (Temporário - expira)                           │   │
│  │  └─ run_id, place_id, is_new                                   │   │
│  │                                                                  │   │
│  │ app_settings (Configurações)                                    │   │
│  │  └─ google_api_key_enc, max_leads_per_run, retention_days      │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Fluxo de dados:

1. **Geração de Leads:**
   - Frontend envia requisição → Backend valida → Google Places API → Processamento e deduplicação → Supabase (catálogo + execução temporária) → SSE notifica frontend

2. **Dashboard:**
   - Frontend consulta métricas → Backend agrega dados do Supabase → Retorna JSON → Frontend renderiza gráficos

3. **Tempo Real:**
   - Frontend conecta via SSE → Backend emite eventos durante execuções → Frontend atualiza UI automaticamente

---

## 🛠️ Tecnologias utilizadas

### Backend
- **Node.js 20.x** - Runtime JavaScript
- **Express 5.x** - Framework web
- **TypeScript** - Tipagem estática
- **Supabase Client** - Cliente PostgreSQL
- **Zod** - Validação de schemas
- **tsx** - Execução TypeScript em desenvolvimento

### Frontend
- **React 19.x** - Biblioteca UI
- **TypeScript** - Tipagem estática
- **Vite 7.x** - Build tool e dev server
- **Recharts** - Gráficos e visualizações
- **Tailwind CSS 4.x** - Estilização
- **SASS** - Pré-processador CSS
- **Supabase Client** - Autenticação e acesso ao banco

### Banco de Dados
- **PostgreSQL** (via Supabase)
- **pgcrypto** - Extensão para criptografia

---

## 📦 Pré-requisitos

- **Node.js 20.x** ou superior (recomendado usar `nvm use 20`)
- **npm** 10+ ou **yarn** / **pnpm**
- Conta **Google Cloud** com **Places API (New)** habilitada e billing ativo
- Projeto **Supabase** criado com:
  - URL do projeto
  - Chave **Service Role** (para o backend - nunca expor no frontend)
  - Chave **Anon/Public** (para o frontend, se usar autenticação direta)

---

## 🚀 Instalação e configuração

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd SupremaLeeds
```

### 2. Instale as dependências

```bash
# Instalar dependências do backend
cd Backend
npm install

# Instalar dependências do frontend
cd ../Frontend
npm install
```

### 3. Configure o banco de dados

1. Acesse o **SQL Editor** no painel do Supabase
2. Execute o arquivo `Backend/db/schema.sql` para criar todas as tabelas necessárias
3. (Opcional) Se você já tinha uma instalação anterior, execute `Backend/db/migrate-to-new-schema.sql` para migrar

### 4. Configure as variáveis de ambiente

#### Backend (`Backend/.env`)

Crie o arquivo `.env` na pasta `Backend/` com:

```env
# Servidor
PORT=4000

# Google Places API (opcional se configurar via interface)
GOOGLE_PLACES_API_KEY=sua-chave-aqui

# Criptografia (obrigatório - gere uma chave de 32 bytes em hex)
APP_ENCRYPTION_KEY=sua-chave-32-bytes-hex-aqui

# Supabase
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key-aqui

# Preços (opcionais - para cálculo de custos)
PLACES_PRICE_SEARCH_PER_1000=0
PLACES_PRICE_DETAILS_PER_1000=0

# Limites e configurações (opcionais)
DETAILS_CONCURRENCY=6
MAX_RESULTS_LIMIT=200
DEFAULT_RETENTION_DAYS=3
```

**Gerar chave de criptografia:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Frontend (`Frontend/.env`)

Crie o arquivo `.env` na pasta `Frontend/` com:

```env
# URL da API Backend
VITE_API_URL=http://localhost:4000

# Supabase (opcional - se usar autenticação direta)
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY=sua-chave-publica-aqui
```

### 5. Inicie os serviços

```bash
# Terminal 1 - Backend
cd Backend
npm run dev
# Servidor rodando em http://localhost:4000

# Terminal 2 - Frontend
cd Frontend
npm run dev
# Aplicação rodando em http://localhost:5173
```

### 6. Configure a chave da API Google (via interface)

1. Acesse a aplicação em `http://localhost:5173`
2. Faça login (se necessário)
3. Vá em **Configurações**
4. Informe sua chave da Google Places API
5. Configure limites e período de retenção
6. Salve as configurações

---

## 📁 Estrutura do projeto

```
SupremaLeeds/
├── Backend/                          # API Node.js + Express + TypeScript
│   ├── db/                           # Schema e migrações SQL
│   │   ├── schema.sql                # Schema principal (cria todas as tabelas)
│   │   ├── 2026-01-31-leads-catalog-runs-settings.sql
│   │   ├── 2026-01-31-add-lead-runs-status-duration.sql
│   │   └── migrate-to-new-schema.sql # Migração de schema antigo
│   ├── supabase/                     # Schema alternativo
│   │   └── schema.sql
│   ├── src/
│   │   ├── server.ts                 # Servidor Express principal
│   │   ├── config.ts                 # Configurações e variáveis de ambiente
│   │   ├── supabase.ts               # Cliente Supabase (service role)
│   │   ├── controllers/              # Controladores das rotas
│   │   │   ├── leadsController.ts    # Geração de leads
│   │   │   ├── catalogController.ts  # Catálogo permanente
│   │   │   ├── exportController.ts   # Exportação CSV
│   │   │   └── settingsController.ts # Configurações
│   │   ├── middlewares/              # Middlewares Express
│   │   │   └── rateLimit.ts          # Rate limiting
│   │   ├── routes/                   # Definição de rotas
│   │   │   ├── leadsRoutes.ts        # /api/leads/*
│   │   │   ├── dashboard.routes.ts   # /api/dashboard/*
│   │   │   ├── catalog.routes.ts     # /api/catalog/*
│   │   │   └── settings.routes.ts    # /api/settings/*
│   │   ├── services/                 # Lógica de negócio
│   │   │   ├── leadService.ts        # Orquestração de geração
│   │   │   ├── leadGenerationService.ts # Geração de leads
│   │   │   ├── googlePlaces.ts       # Integração Google Places API
│   │   │   ├── placesCatalogService.ts # Gerenciamento do catálogo
│   │   │   ├── dashboard.service.ts  # Agregações e métricas
│   │   │   ├── exportService.ts      # Geração de CSV
│   │   │   ├── settings.service.ts   # Configurações
│   │   │   ├── cleanupService.ts     # Limpeza de execuções expiradas
│   │   │   └── sseHub.ts             # Hub de eventos SSE
│   │   ├── types/                    # Tipos TypeScript
│   │   │   └── dashboard.ts          # Tipos do dashboard
│   │   └── utils/                    # Utilitários
│   │       ├── addressParser.ts      # Parser de endereços
│   │       ├── asyncHandler.ts       # Wrapper para rotas async
│   │       ├── concurrencyPool.ts    # Pool de concorrência
│   │       ├── cost.ts               # Cálculo de custos
│   │       ├── crypto.ts             # Criptografia
│   │       ├── logger.ts             # Logging
│   │       ├── normalize.ts          # Normalização de dados
│   │       └── timeRange.ts          # Utilitários de tempo
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
├── Frontend/                         # Aplicação React + TypeScript + Vite
│   ├── public/                       # Arquivos estáticos
│   │   └── vite.svg
│   ├── src/
│   │   ├── api/                      # Cliente API
│   │   │   ├── index.ts              # Configuração base da API
│   │   │   ├── leadsApi.ts           # Endpoints de leads
│   │   │   ├── dashboardApi.ts       # Endpoints do dashboard
│   │   │   ├── catalogApi.ts         # Endpoints do catálogo
│   │   │   └── settingsApi.ts         # Endpoints de configurações
│   │   ├── components/               # Componentes React
│   │   │   └── leads/
│   │   │       ├── FiltersForm.tsx   # Formulário de filtros
│   │   │       ├── CostSummary.tsx   # Resumo de custos
│   │   │       ├── LeadsTable.tsx    # Tabela de leads
│   │   │       └── ExportButtons.tsx  # Botões de exportação
│   │   ├── constants/                # Constantes
│   │   │   ├── placeTypes.ts         # Tipos de lugares
│   │   │   └── pricing.ts            # Preços e formatação
│   │   ├── hooks/                    # React Hooks customizados
│   │   │   ├── useDashboard.ts       # Hook do dashboard
│   │   │   └── useDashboardStream.ts # Hook do SSE
│   │   ├── pages/                    # Páginas principais
│   │   │   ├── Login.tsx             # Tela de login
│   │   │   ├── Login.scss
│   │   │   ├── Modules.tsx            # Layout principal
│   │   │   ├── Modules.scss
│   │   │   ├── LeadsCollector.tsx     # Coletor de leads
│   │   │   ├── LeadsCollector.scss
│   │   │   ├── LeadsBase.tsx          # Base de leads (catálogo)
│   │   │   ├── Results.tsx            # Resultados temporários
│   │   │   └── Settings.tsx           # Configurações
│   │   ├── types/                    # Tipos TypeScript
│   │   │   └── dashboard.ts          # Tipos do dashboard
│   │   ├── utils/                    # Utilitários
│   │   │   ├── supabase.ts           # Cliente Supabase
│   │   │   ├── exportCsv.ts          # Exportação CSV
│   │   │   └── download.ts            # Download de arquivos
│   │   ├── App.tsx                   # Componente raiz
│   │   ├── main.tsx                  # Entry point
│   │   ├── index.scss                # Estilos globais
│   │   └── index.html                # HTML template
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── README.md
├── docs/                              # Documentação adicional
│   ├── API.md                         # Referência completa da API
│   ├── DATABASE.md                    # Schema e migrações
│   └── TESTING.md                     # Guia de testes
├── package.json                       # Workspace root (opcional)
└── README.md                          # Este arquivo
```

---

## 🗄️ Banco de dados

O banco de dados utiliza PostgreSQL via Supabase e é organizado em duas camadas principais:

### Tabelas permanentes

#### `places_catalog`
Catálogo permanente de Place IDs (sem dados sensíveis - conformidade LGPD).

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `place_id` | text (PK) | ID único do Google Places |
| `primary_type` | text | Tipo principal do lugar (ex: pharmacy, accounting) |
| `first_seen_at` | timestamptz | Primeira vez que foi encontrado |
| `last_seen_at` | timestamptz | Última vez que foi encontrado |
| `seen_count` | int | Quantidade de vezes encontrado |
| `last_city` | text | Última cidade onde foi encontrado |
| `last_state` | text | Último estado onde foi encontrado |
| `status` | text | `active` \| `removed` \| `not_found` |

#### `app_settings`
Configurações globais da aplicação (singleton).

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | int (PK) | Sempre 1 (singleton) |
| `google_api_key_enc` | text | Chave da API Google criptografada |
| `google_api_key_mask` | text | Máscara da chave (ex: `AIza...xyz`) |
| `max_leads_per_run` | int | Limite máximo de leads por execução |
| `retention_days` | int | Período de retenção (1, 3, 5, 7, 15) |
| `created_at` | timestamptz | Data de criação |
| `updated_at` | timestamptz | Data de atualização |

### Tabelas temporárias (expiração automática)

#### `lead_runs`
Uma linha por execução de geração de leads. **Expira automaticamente** após `retention_days`.

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `run_id` | uuid (PK) | ID único da execução |
| `created_at` | timestamptz | Início da execução |
| `expires_at` | timestamptz | Data de expiração (created_at + retention_days) |
| `filters` | jsonb | Filtros usados: mode, city, radiusKm, type, query, maxResults, onlyNewPlaceIds |
| `requested_max` | int | Máximo solicitado |
| `effective_max` | int | Máximo efetivo após aplicar limites |
| `results_found` | int | Quantidade encontrada na busca |
| `results_after_dedupe` | int | Quantidade após deduplicação |
| `new_place_ids` | int | Novos Place IDs adicionados ao catálogo |
| `reused_place_ids` | int | Place IDs já existentes no catálogo |
| `estimated_cost_usd` | numeric | Custo estimado da execução |
| `status` | text | `running` \| `finished` \| `error` |

#### `lead_run_places`
Vincula Place IDs a uma execução. **Expira automaticamente** quando a execução expira.

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `run_id` | uuid (FK) | Referência para `lead_runs` |
| `place_id` | text (FK) | Referência para `places_catalog` |
| `is_new` | boolean | Se o Place ID era novo no catálogo |

### Índices

- `idx_places_catalog_type` - Busca por tipo
- `idx_places_catalog_first_seen` - Ordenação por primeira aparição
- `idx_places_catalog_last_seen` - Ordenação por última aparição
- `idx_lead_runs_created` - Busca por data de criação
- `idx_lead_runs_expires` - Limpeza de expirados
- `idx_lead_run_places_run` - Busca por execução
- `idx_lead_run_places_place` - Busca por Place ID

### Limpeza automática

O serviço `cleanupService` executa a cada hora e remove automaticamente:
- Execuções expiradas (`expires_at < now()`)
- Registros relacionados em `lead_run_places`

**Nota:** Dados sensíveis (telefones, websites) são armazenados apenas temporariamente e nunca no catálogo permanente, garantindo conformidade com LGPD.

Para mais detalhes sobre o schema e migrações, consulte [docs/DATABASE.md](docs/DATABASE.md).

---

## 🔌 API (Backend)

Base URL: `http://localhost:4000` (desenvolvimento)

### Saúde

#### `GET /health`
Verifica se o servidor está online.

**Resposta:** `200 OK`
```json
{ "ok": true }
```

### Leads

#### `POST /api/leads/generate`
Gera leads via Google Places API e salva no Supabase.

**Rate limit:** 20 requisições por minuto

**Body:**
```json
{
  "mode": "nearby" | "text",
  "city": "Curitiba, PR",
  "radiusKm": 10,
  "type": "pharmacy",
  "query": "opcional para modo text",
  "maxResults": 50,
  "onlyNewPlaceIds": false
}
```

**Resposta:** `200 OK`
```json
{
  "runId": "uuid",
  "counts": {
    "found": 120,
    "afterDedupe": 80,
    "saved": 80,
    "newPlaceIds": 15,
    "reusedPlaceIds": 65
  },
  "requests": { "search": 6, "details": 80 },
  "cost": {
    "estimated_pre_usd": 0.55,
    "estimated_post_usd": 0.52
  },
  "leads": [ /* array de leads */ ]
}
```

#### `GET /api/leads/runs/:runId/export`
Exporta uma execução específica em CSV.

**Resposta:** `200 OK` (CSV) ou `404` se expirada

### Dashboard (REST)

#### `GET /api/dashboard/summary`
Retorna KPIs agregados para o período.

**Query:** `range=24h|7d|30d` (default: `7d`)

**Resposta:** `200 OK`
```json
{
  "range": "7d",
  "kpis": {
    "totalRuns": 4,
    "totalLeadsSaved": 200,
    "totalCostUsd": 2.10,
    "avgCostPerLeadUsd": 0.0105,
    "avgRunCostUsd": 0.525,
    "avgDurationSec": 120,
    "fillRatePhone": 0.85,
    "fillRateWebsite": 0.72,
    "lastSearch": { /* ... */ },
    "topType": { "type": "pharmacy", "count": 2 },
    "topCity": { "city": "Curitiba, PR", "count": 3 }
  }
}
```

#### `GET /api/dashboard/timeseries`
Retorna séries temporais para gráficos.

**Query:** `range=7d|30d`, `bucket=day|hour`

**Resposta:** `200 OK`
```json
{
  "range": "7d",
  "bucket": "day",
  "series": [
    { "t": "2026-01-25", "costUsd": 0.52, "leadsSaved": 48, "runs": 1 }
  ]
}
```

#### `GET /api/dashboard/top-types`
Retorna os tipos mais buscados.

**Query:** `range=7d|30d`, `limit=10` (1-50)

#### `GET /api/dashboard/recent-runs`
Retorna as últimas execuções.

**Query:** `limit=10` (1-50)

#### `GET /api/dashboard/cost-by-run`
Retorna custo e leads por execução.

**Query:** `range=7d|30d`, `limit=30` (1-100)

### Dashboard (SSE)

#### `GET /api/dashboard/stream`
Conexão Server-Sent Events para atualizações em tempo real.

**Eventos:**
- `hello` - Enviado ao conectar
- `run_started` - Nova execução iniciada
- `run_progress` - Progresso da execução
- `run_finished` - Execução finalizada
- `dashboard_updated` - Resumo atualizado

**Exemplo (JavaScript):**
```javascript
const es = new EventSource('http://localhost:4000/api/dashboard/stream');
es.addEventListener('run_started', (e) => console.log(JSON.parse(e.data)));
es.addEventListener('run_finished', (e) => console.log(JSON.parse(e.data)));
```

### Catálogo

#### `GET /api/catalog/stats`
Estatísticas do catálogo permanente.

#### `GET /api/catalog/list`
Lista lugares do catálogo com filtros.

**Query:** `type?`, `city?`, `state?`, `range?`, `limit?`, `offset?`

#### `GET /api/catalog/export`
Exporta catálogo em CSV.

### Configurações

#### `GET /api/settings`
Retorna configurações atuais.

#### `PUT /api/settings`
Atualiza configurações.

**Body:**
```json
{
  "googleApiKey": "nova-chave",
  "maxLeadsPerRun": 200,
  "retentionDays": 3
}
```

Para referência completa com exemplos detalhados, consulte [docs/API.md](docs/API.md).

---

## Frontend

- **Login:** checagem de token no `localStorage`; após login, redirecionamento para o módulo principal.
- **Modules:** layout com sidebar fixa (Dashboard, Nova Busca, Resultados, Configurações, Sair) e header (status do servidor, range 24h/7d/30d, consultas ativas, usuário). O conteúdo principal troca conforme a view:
  - **Dashboard:** KPIs (leads hoje, custo hoje, buscas no mês, custo médio por lead), gráficos (custo/leads ao longo do tempo, profissões mais buscadas), monitoramento em tempo real (últimas execuções), top profissões.
  - **Nova Busca:** coletor de leads (filtros, geração, tabela, exportação CSV).
  - **Resultados / Configurações:** placeholders “Em breve”.
- **Tempo real:** conexão SSE em `/api/dashboard/stream`; eventos atualizam atividades e status do servidor (online/offline).

Detalhes da estrutura e hooks em [Frontend/README.md](Frontend/README.md).

---

## 🔧 Variáveis de ambiente

### Backend (`Backend/.env`)

| Variável | Obrigatório | Descrição | Exemplo |
|----------|-------------|-----------|---------|
| `PORT` | Não | Porta do servidor | `4000` |
| `GOOGLE_PLACES_API_KEY` | Não* | Chave da Google Places API (New) | `AIza...xyz` |
| `APP_ENCRYPTION_KEY` | Sim | Chave de 32 bytes (hex) para criptografia | `abc123...` |
| `SUPABASE_URL` | Sim | URL do projeto Supabase | `https://xxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave Service Role do Supabase | `eyJhbGc...` |
| `PLACES_PRICE_SEARCH_PER_1000` | Não | Preço por 1000 buscas (USD) | `0` |
| `PLACES_PRICE_DETAILS_PER_1000` | Não | Preço por 1000 detalhes (USD) | `0` |
| `DETAILS_CONCURRENCY` | Não | Concorrência ao buscar detalhes | `6` |
| `MAX_RESULTS_LIMIT` | Não | Limite máximo de resultados | `200` |
| `DEFAULT_RETENTION_DAYS` | Não | Retenção padrão (dias) | `3` |

\* Pode ser configurada via interface (recomendado)

### Frontend (`Frontend/.env`)

| Variável | Obrigatório | Descrição | Exemplo |
|----------|-------------|-----------|---------|
| `VITE_API_URL` | Sim | URL base da API Backend | `http://localhost:4000` |
| `VITE_SUPABASE_URL` | Não* | URL do Supabase | `https://xxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Não* | Chave pública do Supabase | `eyJhbGc...` |

\* Necessário apenas se usar autenticação direta do Supabase no frontend

---

## 📜 Scripts disponíveis

### Backend

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Inicia servidor em desenvolvimento com hot-reload (tsx) |
| `npm run build` | Compila TypeScript para JavaScript em `dist/` |
| `npm run start` | Executa o build de produção (`node dist/server.js`) |

### Frontend

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Inicia servidor de desenvolvimento Vite (http://localhost:5173) |
| `npm run build` | Gera build de produção otimizado em `dist/` |
| `npm run preview` | Serve o build de produção localmente para testes |
| `npm run lint` | Executa ESLint para verificar código |

---

## 🔒 Segurança e LGPD

### Conformidade LGPD

O sistema foi projetado para garantir conformidade com a LGPD (Lei Geral de Proteção de Dados):

1. **Separação de dados:**
   - **Catálogo permanente:** Armazena apenas Place IDs e metadados (sem dados sensíveis)
   - **Execuções temporárias:** Dados sensíveis (telefones, websites) são armazenados apenas temporariamente

2. **Expiração automática:**
   - Execuções expiram automaticamente após período configurável (1-15 dias)
   - Limpeza automática executada a cada hora
   - Dados sensíveis não persistem permanentemente no banco

3. **Exportação sob demanda:**
   - CSVs são gerados sob demanda e não são armazenados
   - Execuções expiradas não podem ser exportadas

4. **Criptografia:**
   - Chaves da API Google são criptografadas antes de salvar no banco
   - Uso de `pgcrypto` para criptografia segura

### Boas práticas de segurança

- **Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend**
- Use apenas chaves públicas/anônimas do Supabase no frontend
- Mantenha `APP_ENCRYPTION_KEY` segura e nunca a commite no repositório
- Configure rate limiting para prevenir abuso da API
- Use HTTPS em produção

---

## 📚 Documentação adicional

### Documentação principal

- **[Backend/README.md](Backend/README.md)** - Documentação completa do backend: API, schema, migrações, exemplos cURL, estrutura do código
- **[Frontend/README.md](Frontend/README.md)** - Documentação completa do frontend: estrutura, páginas, hooks, API client, fluxo de telas

### Documentação técnica

- **[docs/API.md](docs/API.md)** - Referência completa e detalhada de todos os endpoints da API com exemplos
- **[docs/DATABASE.md](docs/DATABASE.md)** - Schema completo do banco de dados, descrição de tabelas, índices e migrações
- **[docs/TESTING.md](docs/TESTING.md)** - Guia de testes para validar funcionalidades do sistema

---

## 🤝 Contribuindo

1. Faça fork do repositório
2. Crie uma branch para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

---

## 📝 Licença

Este projeto é privado e proprietário.

---

## 🆘 Suporte

Para dúvidas ou problemas:
1. Consulte a documentação adicional nos arquivos `README.md` de cada módulo
2. Verifique os logs do backend e frontend
3. Revise as variáveis de ambiente
4. Confirme que o banco de dados está configurado corretamente

---

**Desenvolvido com ❤️ para coleta inteligente de leads**
