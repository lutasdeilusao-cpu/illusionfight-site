-- Eventos de uso dos apps nativos (hoje: LDI Tama). Sem dado pessoal: install_id é um UUID aleatório
-- gerado no 1º uso do app, sem ligação com conta, e-mail ou aparelho.
-- O app grava com a chave anon (só INSERT); só admin lê.

create table if not exists public.app_events (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  app          text not null,
  app_version  text not null,
  platform     text not null,
  install_id   uuid not null,
  session_id   uuid not null,
  event        text not null,
  params       jsonb not null default '{}'::jsonb,
  locale       text,
  constraint app_events_app_ck       check (app in ('tama')),
  constraint app_events_platform_ck  check (platform in ('android', 'ios')),
  constraint app_events_version_ck   check (char_length(app_version) between 1 and 20),
  constraint app_events_locale_ck    check (locale is null or locale in ('pt', 'en', 'es')),
  constraint app_events_event_ck     check (event in (
    'app_open', 'session_end', 'screen_view', 'tutorial_begin', 'tutorial_complete', 'pet_adopt',
    'care_action', 'minigame_start', 'minigame_end', 'level_up', 'daily_checkin',
    'spend_virtual_currency', 'language_change', 'notifications_permission')),
  constraint app_events_params_ck    check (jsonb_typeof(params) = 'object' and octet_length(params::text) <= 1024)
);

create index if not exists app_events_app_data_idx   on public.app_events (app, created_at desc);
create index if not exists app_events_install_idx    on public.app_events (install_id, created_at);
create index if not exists app_events_event_data_idx on public.app_events (app, event, created_at desc);

alter table public.app_events enable row level security;

drop policy if exists "app_events insere" on public.app_events;
create policy "app_events insere" on public.app_events for insert to anon, authenticated
  with check (app = 'tama');

drop policy if exists "app_events admin le" on public.app_events;
create policy "app_events admin le" on public.app_events for select to authenticated
  using (public.eh_admin());

-- Resumo para o painel: instalações, ativos por dia e contagem por evento.
create or replace function public.app_events_resumo(p_app text, p_dias int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 365)));
begin
  if not public.eh_admin() then raise exception 'sem acesso'; end if;
  return jsonb_build_object(
    'instalacoes', (select count(distinct install_id) from public.app_events where app = p_app and created_at >= desde),
    'ativos_por_dia', coalesce((select jsonb_agg(jsonb_build_object('dia', d, 'ativos', n) order by d)
      from (select (created_at at time zone 'America/Sao_Paulo')::date d, count(distinct install_id) n
            from public.app_events where app = p_app and created_at >= desde group by 1) x), '[]'::jsonb),
    'por_evento', coalesce((select jsonb_object_agg(event, n)
      from (select event, count(*) n from public.app_events where app = p_app and created_at >= desde group by 1) y), '{}'::jsonb));
end $$;
