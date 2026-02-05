# Banco de dados – SupremaLeeds

Este documento descreve o schema e as migrações do banco Supabase/PostgreSQL usado pelo backend.

---

## Schema principal

O arquivo `Backend/db/schema.sql` cria as tabelas abaixo.

### Tabela `places_catalog`

Catálogo permanente de Place IDs (sem dados sensíveis).

| Coluna          | Tipo        | Descrição |
|-----------------|-------------|-----------|
| `place_id`      | text        | PK, ID do Google Places |
| `primary_type`  | text null   | Tipo principal (ex.: pharmacy) |
| `first_seen_at` | timestamptz | Primeira aparição |
| `last_seen_at`  | timestamptz | Última aparição |
| `seen_count`    | int         | Número de aparições |
| `last_city`     | text null   | Última cidade |
| `last_state`    | text null   | Último estado |
| `status`        | text        | `active` \| `removed` \| `not_found` |

### Tabela `lead_runs`

Uma linha por execução de geração de leads (dados temporários).

| Coluna                 | Tipo        | Descrição |
|------------------------|-------------|-----------|
| `run_id`               | uuid        | PK |
| `created_at`           | timestamptz | Início da execução |
| `expires_at`           | timestamptz | Data de expiração |
| `filters`              | jsonb       | Filtros: mode, city, radiusKm, type, query, maxResults, onlyNewPlaceIds |
| `requested_max`        | int         | Máximo solicitado |
| `effective_max`        | int         | Máximo efetivo após filtros |
| `results_found`        | int         | Quantidade encontrada na busca |
| `results_after_dedupe` | int         | Quantidade após dedupe por Place ID |
| `new_place_ids`        | int         | Novos Place IDs no catálogo |
| `reused_place_ids`     | int         | Place IDs já existentes |
| `estimated_cost_usd`   | numeric     | Custo estimado da execução |
| `status`               | text        | `running` \| `finished` \| `error` |

### Tabela `lead_run_places`

Vincula Place IDs a uma execução.

| Coluna     | Tipo  | Descrição |
|------------|-------|-----------|
| `run_id`   | uuid  | FK para `lead_runs` |
| `place_id` | text  | FK para `places_catalog` |
| `is_new`   | boolean | Se o Place ID era novo |

### Tabela `app_settings`

Configurações globais da aplicação.

| Coluna                | Tipo        | Descrição |
|-----------------------|-------------|-----------|
| `id`                  | int         | PK (singleton) |
| `google_api_key_enc`  | text null   | Chave criptografada |
| `google_api_key_mask` | text null   | Máscara da chave |
| `max_leads_per_run`   | int         | Limite por execução |
| `retention_days`      | int         | Retenção (1/3/5/7/15) |
| `created_at`          | timestamptz | Criação |
| `updated_at`          | timestamptz | Atualização |

---

## Migrações

### 2026-01-31-leads-catalog-runs-settings.sql

Cria as tabelas `places_catalog`, `lead_runs`, `lead_run_places` e `app_settings`.

---

## Ordem de execução

1. Executar `Backend/db/schema.sql` para criar as tabelas.
2. Em ambientes antigos, usar `Backend/db/migrate-to-new-schema.sql` para remover tabelas legadas.

Outros arquivos em `Backend/db/` são migrações pontuais; use conforme a evolução do seu ambiente.
