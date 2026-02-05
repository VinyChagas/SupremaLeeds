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
