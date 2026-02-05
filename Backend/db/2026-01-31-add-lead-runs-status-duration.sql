alter table if exists lead_runs
  add column if not exists status text null,
  add column if not exists duration_ms int null;

update lead_runs
set status = coalesce(status, 'finished')
where status is null;
