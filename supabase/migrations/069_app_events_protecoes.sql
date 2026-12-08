-- Proteções do app_events: retenção de 12 meses (política de privacidade) e limite anti-spam por install_id.
-- Aditiva: só mexe em app_events e nas funções/job novos abaixo.

-- 1) Retenção: pg_cron apaga diariamente (03:15 UTC) o que passou de 12 meses.
create extension if not exists pg_cron;

create or replace function public.app_events_limpar_antigos()
returns bigint language plpgsql security definer set search_path = public as $$
declare apagados bigint;
begin
  delete from public.app_events where created_at < now() - interval '12 months';
  get diagnostics apagados = row_count;
  return apagados;
end $$;
revoke all on function public.app_events_limpar_antigos() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('app_events_retencao_12m') where exists (select 1 from cron.job where jobname = 'app_events_retencao_12m');
  perform cron.schedule('app_events_retencao_12m', '15 3 * * *', 'select public.app_events_limpar_antigos()');
end $$;

-- 2) Anti-spam: recusa insert se o mesmo install_id já tem mais de max_por_hora linhas na última hora.
create index if not exists app_events_install_idx on public.app_events (install_id, created_at);

create or replace function public.app_events_limite()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  max_por_hora constant int := 600;  -- o app envia em lote a cada 30 s; uso normal fica bem abaixo
begin
  if (select count(*) from public.app_events
      where install_id = new.install_id and created_at > now() - interval '1 hour') >= max_por_hora then
    raise exception 'limite de eventos por hora excedido' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.app_events_limite() from public, anon, authenticated;

drop trigger if exists app_events_limite_tg on public.app_events;
create trigger app_events_limite_tg before insert on public.app_events
  for each row execute function public.app_events_limite();
