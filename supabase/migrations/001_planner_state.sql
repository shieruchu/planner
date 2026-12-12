-- Planner v3: one JSONB document per user, protected by RLS.
-- Run once in Supabase SQL Editor (or `supabase db push`).

create table if not exists public.planner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tasks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint planner_state_tasks_array check (jsonb_typeof(tasks) = 'array')
);

alter table public.planner_state enable row level security;

drop policy if exists "planner_state_own_row" on public.planner_state;
create policy "planner_state_own_row" on public.planner_state
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.touch_planner_state() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists planner_state_touch on public.planner_state;
create trigger planner_state_touch
  before update on public.planner_state
  for each row execute function public.touch_planner_state();

-- Realtime UPDATE payloads include the full row.
alter table public.planner_state replica identity full;

-- Enable Postgres changes for this table exactly once.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'planner_state'
  ) then
    alter publication supabase_realtime add table public.planner_state;
  end if;
end $$;

comment on table public.planner_state is
  'Planner tasks document per Supabase auth user; RLS restricts every row to its owner.';
