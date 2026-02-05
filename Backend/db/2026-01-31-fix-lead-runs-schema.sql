-- =============================================================================
-- Correção única: schema de lead_runs e lead_run_places
-- Execute no SQL Editor do Supabase (uma vez só).
-- ATENÇÃO: Apaga todos os registros de execuções e vínculos.
--          places_catalog e app_settings NÃO são alterados.
-- =============================================================================

drop table if exists lead_run_places;
drop table if exists lead_runs;

create table lead_runs (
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

create index idx_lead_runs_created on lead_runs(created_at);
create index idx_lead_runs_expires on lead_runs(expires_at);

create table lead_run_places (
  run_id uuid not null references lead_runs(run_id) on delete cascade,
  place_id text not null references places_catalog(place_id) on delete restrict,
  is_new boolean not null default false,
  primary key (run_id, place_id)
);

create index idx_lead_run_places_run on lead_run_places(run_id);
create index idx_lead_run_places_place on lead_run_places(place_id);

-- Se o erro de FK continuar: no Supabase, em Table Editor -> lead_runs -> RLS,
-- desative "Enable RLS" ou crie uma policy que permita tudo (FOR ALL USING true WITH CHECK true).
