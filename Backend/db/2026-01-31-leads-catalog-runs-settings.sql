create extension if not exists "pgcrypto";

create table if not exists places_catalog (
  place_id text primary key,
  primary_type text null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  seen_count int not null default 1,
  last_city text null,
  last_state text null,
  status text not null default 'active'
);

create index if not exists idx_places_catalog_type on places_catalog(primary_type);
create index if not exists idx_places_catalog_first_seen on places_catalog(first_seen_at);
create index if not exists idx_places_catalog_last_seen on places_catalog(last_seen_at);

create table if not exists lead_runs (
  run_id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  filters jsonb not null,
  requested_max int not null,
  effective_max int not null,
  results_found int not null,
  results_after_dedupe int not null,
  new_place_ids int not null,
  reused_place_ids int not null,
  estimated_cost_usd numeric not null,
  status text not null default 'running'
);

alter table if exists lead_runs
  add column if not exists expires_at timestamptz null,
  add column if not exists filters jsonb null,
  add column if not exists requested_max int null,
  add column if not exists effective_max int null,
  add column if not exists results_found int null,
  add column if not exists results_after_dedupe int null,
  add column if not exists new_place_ids int null,
  add column if not exists reused_place_ids int null,
  add column if not exists estimated_cost_usd numeric null,
  add column if not exists status text null;

update lead_runs
set
  expires_at = coalesce(expires_at, now() + interval '3 days'),
  filters = coalesce(filters, '{}'::jsonb),
  requested_max = coalesce(requested_max, 0),
  effective_max = coalesce(effective_max, 0),
  results_found = coalesce(results_found, 0),
  results_after_dedupe = coalesce(results_after_dedupe, 0),
  new_place_ids = coalesce(new_place_ids, 0),
  reused_place_ids = coalesce(reused_place_ids, 0),
  estimated_cost_usd = coalesce(estimated_cost_usd, 0),
  status = coalesce(status, 'finished');

alter table if exists lead_runs
  alter column expires_at set not null,
  alter column filters set not null,
  alter column requested_max set not null,
  alter column effective_max set not null,
  alter column results_found set not null,
  alter column results_after_dedupe set not null,
  alter column new_place_ids set not null,
  alter column reused_place_ids set not null,
  alter column estimated_cost_usd set not null,
  alter column status set not null;

create index if not exists idx_lead_runs_created on lead_runs(created_at);
create index if not exists idx_lead_runs_expires on lead_runs(expires_at);

create table if not exists lead_run_places (
  run_id uuid not null references lead_runs(run_id) on delete cascade,
  place_id text not null references places_catalog(place_id) on delete restrict,
  is_new boolean not null default false,
  primary key (run_id, place_id)
);

create index if not exists idx_lead_run_places_run on lead_run_places(run_id);
create index if not exists idx_lead_run_places_place on lead_run_places(place_id);

create table if not exists app_settings (
  id int primary key default 1,
  google_api_key_enc text null,
  google_api_key_mask text null,
  max_leads_per_run int not null default 200,
  retention_days int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
