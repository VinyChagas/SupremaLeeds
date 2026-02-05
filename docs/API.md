# Referência da API – SupremaLeeds

Base URL (desenvolvimento): `http://localhost:4000`.

---

## Saúde

### GET /health

Retorna status do servidor.

**Resposta:** `200 OK`

```json
{ "ok": true }
```

---

## Leads

### POST /api/leads/generate

Gera leads via Google Places (Nearby ou Text Search) e salva/atualiza no Supabase.

**Headers:** `Content-Type: application/json`

**Body:**

| Campo        | Tipo   | Obrigatório | Descrição |
|-------------|--------|-------------|-----------|
| `mode`      | string | Sim         | `nearby` ou `text` |
| `city`      | string | Sim         | Ex.: "Curitiba, PR" |
| `radiusKm`  | number | Sim         | Raio em km (ex.: 10) |
| `type`      | string | Sim         | Tipo Google Places (ex.: "pharmacy", "accounting") |
| `query`     | string | Não         | Termo de busca (recomendado no modo `text`) |
| `maxResults`| number | Não         | Limite de resultados (respeita `MAX_RESULTS_LIMIT` do backend). **Nota:** a API Google Places (New) searchText retorna no máximo **60 resultados** por consulta (3 páginas × 20). |

**Resposta:** `200 OK`

```json
{
  "runId": "uuid",
  "counts": {
    "found": 120,
    "afterDedupe": 80,
    "saved": 80,
    "missingWebsite": 10,
    "missingPhone": 5
  },
  "requests": { "search": 6, "details": 80 },
  "cost": {
    "estimated_pre_usd": 0.55,
    "estimated_post_usd": 0.52
  },
  "leads": [ { "placeId", "name", "website", "phoneNational", ... } ]
}
```

**Exemplo cURL:**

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

**Rate limit:** 20 requisições por minuto (configurável no backend).

---

## Dashboard (REST)

Todos os endpoints aceitam CORS. Parâmetros de range: `24h`, `7d`, `30d`.

### GET /api/dashboard/summary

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
    "lastSearch": {
      "runId": "uuid",
      "at": "2026-01-31T12:00:00.000Z",
      "type": "pharmacy",
      "city": "Curitiba, PR",
      "radiusKm": 10,
      "maxResults": 50,
      "costUsd": 0.52,
      "leadsSaved": 48
    },
    "topType": { "type": "pharmacy", "count": 2 },
    "topCity": { "city": "Curitiba, PR", "count": 3 }
  }
}
```

### GET /api/dashboard/timeseries

Retorna séries temporais para gráficos (custo, leads, runs por bucket).

**Query:** `range=7d|30d`, `bucket=day|hour` (para 24h recomenda-se `bucket=hour`)

**Resposta:** `200 OK`

```json
{
  "range": "7d",
  "bucket": "day",
  "series": [
    { "t": "2026-01-25", "costUsd": 0.52, "leadsSaved": 48, "runs": 1 },
    { "t": "2026-01-26", "costUsd": 0.00, "leadsSaved": 0, "runs": 0 }
  ]
}
```

### GET /api/dashboard/top-types

Retorna os tipos (profissões) mais buscados no período.

**Query:** `range=7d|30d`, `limit=10` (1–50)

**Resposta:** `200 OK`

```json
{
  "items": [
    { "type": "pharmacy", "count": 3 },
    { "type": "accounting", "count": 2 }
  ]
}
```

### GET /api/dashboard/recent-runs

Retorna as últimas execuções (qualquer range).

**Query:** `limit=10` (1–50)

**Resposta:** `200 OK`

```json
{
  "items": [
    {
      "runId": "uuid",
      "at": "2026-01-31T12:00:00.000Z",
      "type": "pharmacy",
      "city": "Curitiba, PR",
      "status": "finished",
      "leadsSaved": 48,
      "costUsd": 0.52,
      "durationSec": 120
    }
  ]
}
```

### GET /api/dashboard/cost-by-run

Retorna custo e leads por execução no período.

**Query:** `range=7d|30d`, `limit=30` (1–100)

**Resposta:** `200 OK`

```json
{
  "items": [
    { "runId": "uuid", "at": "2026-01-31T12:00:00.000Z", "costUsd": 0.52, "leadsSaved": 48 }
  ]
}
```

---

## Dashboard (SSE)

### GET /api/dashboard/stream

Conexão **Server-Sent Events** para atualizações em tempo real. Mantém a conexão aberta; o cliente deve usar `EventSource`.

**Headers da resposta:**  
`Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`

**Eventos enviados:**

| Evento             | Descrição |
|--------------------|-----------|
| `hello`            | Enviado ao conectar; payload: `{ "at": "ISO8601" }` |
| `run_started`      | Nova execução iniciada; payload: `runId`, `filters`, `startedAt` |
| `run_progress`     | Progresso da execução; payload: `runId`, `stage` (search/details/saving), `progressPct`, opcionalmente `found`, `detailsDone`, `detailsTotal` |
| `run_finished`     | Execução finalizada; payload: `runId`, `finishedAt`, `status` (finished/error), `costUsd`, `leadsSaved`, `durationSec` |
| `dashboard_updated`| Resumo atualizado (opcional); payload: `range`, `summary` |

**Exemplo (JavaScript):**

```js
const es = new EventSource('http://localhost:4000/api/dashboard/stream');
es.addEventListener('run_started', (e) => console.log(JSON.parse(e.data)));
es.addEventListener('run_finished', (e) => console.log(JSON.parse(e.data)));
```

**Heartbeat:** o servidor envia um comentário SSE (linha começando com `:`) a cada 20 segundos para manter a conexão viva.

**Reconexão:** o cliente pode usar o header `retry: 10000` enviado pelo servidor para reconectar após 10 s em caso de queda.
