create table if not exists public.jack_dream_beer_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 4),
  revision integer not null check (revision > 0),
  schema_version smallint not null check (schema_version > 0),
  clock_at timestamptz not null,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  primary key (user_id, slot)
);

alter table public.jack_dream_beer_saves enable row level security;

drop policy if exists jack_dream_beer_read_own on public.jack_dream_beer_saves;
create policy jack_dream_beer_read_own on public.jack_dream_beer_saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists jack_dream_beer_insert_own on public.jack_dream_beer_saves;
create policy jack_dream_beer_insert_own on public.jack_dream_beer_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists jack_dream_beer_update_own on public.jack_dream_beer_saves;
create policy jack_dream_beer_update_own on public.jack_dream_beer_saves
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.jack_dream_beer_saves from anon, authenticated;
grant select, insert, update on public.jack_dream_beer_saves to authenticated;
notify pgrst, 'reload schema';
