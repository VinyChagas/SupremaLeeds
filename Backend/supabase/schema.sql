-- Schema para SupremaLeeds - execute no SQL Editor do Supabase
-- https://supabase.com/dashboard/project/_/sql

-- Tabela de execuções de busca
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  uf text not null,
  max_results int not null default 50,
  status text not null default 'running' check (status in ('running', 'done', 'error')),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

-- Tabela de leads encontrados
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs(id) on delete cascade,
  place_id text,
  nome text,
  categoria text,
  endereco text,
  cidade text,
  estado text,
  telefone text,
  website text,
  rating numeric,
  total_reviews int,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas
create index if not exists idx_leads_run_id on public.leads(run_id);
create index if not exists idx_runs_status on public.runs(status);

-- O backend usa SUPABASE_SERVICE_ROLE, que ignora RLS automaticamente.
