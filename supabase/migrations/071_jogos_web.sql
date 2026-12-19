-- Versão web (Unity WebGL) dos jogos LDI no portal: compras e saves na nuvem.
-- Contrato: docs/agentes/JOGOS_WEB.md.
--
-- jogo_compras: uma linha por compra paga (Stripe do portal; Play/App Store na
--   fase 2). Quem grava é o servidor (service role: stripe-webhook,
--   jogo-play-verificar). O dono só lê. O jogo pede as pendentes por
--   jogo_entregas() e marca por jogo_confirmar_entrega() depois de creditar
--   e gravar o save.
-- jogo_saves: os saves que o jogo grava pelo window.LDIPortal, separados por
--   jogo e variante (gratis = versão de celular; premium = versão do Switch).

create extension if not exists pgcrypto;

-- ── Compras ───────────────────────────────────────────────────────
create table if not exists public.jogo_compras (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  jogo           text not null check (jogo ~ '^[a-z0-9_-]{1,32}$'),
  variante       text not null default 'gratis' check (variante in ('gratis', 'premium')),
  produto        text not null check (char_length(produto) between 1 and 100),
  quantidade     integer not null default 1 check (quantidade > 0),
  origem         text not null check (origem in ('stripe', 'play', 'appstore')),
  referencia     text not null unique,   -- Stripe: id da Checkout Session; Play: 'play:' || orderId
  valor_centavos integer,
  moeda          text,
  criado_em      timestamptz not null default now(),
  entregue_em    timestamptz
);

create index if not exists jogo_compras_pendentes
  on public.jogo_compras (user_id, jogo, variante, criado_em)
  where entregue_em is null;
create index if not exists jogo_compras_usuario on public.jogo_compras (user_id, jogo, produto);

alter table public.jogo_compras enable row level security;

drop policy if exists jogo_compras_le_as_suas on public.jogo_compras;
create policy jogo_compras_le_as_suas on public.jogo_compras
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.jogo_compras from anon, authenticated;
grant select on public.jogo_compras to authenticated;

-- Compras pagas ainda não entregues nesta variante, da conta logada.
create or replace function public.jogo_entregas(p_jogo text, p_variante text)
returns table (id uuid, produto text, quantidade integer)
language sql stable security definer set search_path = public as $$
  select c.id, c.produto, c.quantidade
    from public.jogo_compras c
   where c.user_id = auth.uid()
     and c.jogo = p_jogo
     and c.variante = p_variante
     and c.entregue_em is null
   order by c.criado_em;
$$;

-- Marca a compra como entregue. Idempotente: confirmar de novo uma compra já
-- entregue da mesma conta devolve ok. Compra de outra conta (ou inexistente):
-- ok false, sem dizer qual dos dois.
create or replace function public.jogo_confirmar_entrega(p_id uuid)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_achou boolean;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'motivo', 'sem_login');
  end if;

  update public.jogo_compras
     set entregue_em = now()
   where id = p_id and user_id = v_uid and entregue_em is null;
  if found then
    return jsonb_build_object('ok', true);
  end if;

  select exists (select 1 from public.jogo_compras where id = p_id and user_id = v_uid) into v_achou;
  return jsonb_build_object('ok', v_achou);
end;
$$;

revoke all on function public.jogo_entregas(text, text) from public, anon;
revoke all on function public.jogo_confirmar_entrega(uuid) from public, anon;
grant execute on function public.jogo_entregas(text, text) to authenticated;
grant execute on function public.jogo_confirmar_entrega(uuid) to authenticated;

-- ── Saves ─────────────────────────────────────────────────────────
create table if not exists public.jogo_saves (
  user_id       uuid not null references auth.users(id) on delete cascade,
  jogo          text not null check (jogo ~ '^[a-z0-9_-]{1,32}$'),
  variante      text not null check (variante in ('gratis', 'premium')),
  chave         text not null check (char_length(chave) between 1 and 200),
  texto         text not null check (octet_length(texto) <= 1048576),   -- 1 MB por chave
  atualizado_em timestamptz not null default now(),
  primary key (user_id, jogo, variante, chave)
);

alter table public.jogo_saves enable row level security;

drop policy if exists jogo_saves_le_os_seus on public.jogo_saves;
create policy jogo_saves_le_os_seus on public.jogo_saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists jogo_saves_cria_os_seus on public.jogo_saves;
create policy jogo_saves_cria_os_seus on public.jogo_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists jogo_saves_atualiza_os_seus on public.jogo_saves;
create policy jogo_saves_atualiza_os_seus on public.jogo_saves
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists jogo_saves_apaga_os_seus on public.jogo_saves;
create policy jogo_saves_apaga_os_seus on public.jogo_saves
  for delete to authenticated using ((select auth.uid()) = user_id);

-- A hora da gravação é a do servidor, não a que o navegador mandou.
create or replace function public.jogo_saves_carimbar()
returns trigger language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists jogo_saves_carimbar on public.jogo_saves;
create trigger jogo_saves_carimbar
  before insert or update on public.jogo_saves
  for each row execute function public.jogo_saves_carimbar();

revoke all on public.jogo_saves from anon, authenticated;
grant select, insert, update, delete on public.jogo_saves to authenticated;

notify pgrst, 'reload schema';
