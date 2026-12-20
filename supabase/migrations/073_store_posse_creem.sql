-- LDI Store: posse dos jogos comprados pelo Creem + vendas ao vivo no painel.
-- Plano em docs/agentes/LOJA_LDI.md. Só o webhook do Creem (service role) grava.

create table if not exists public.store_posse (
  user_id    uuid not null references auth.users(id) on delete cascade,
  jogo_slug  text not null,
  origem     text not null default 'compra',
  pedido_id  uuid references public.store_pedidos(id) on delete set null,
  status     text not null default 'ativa',
  criado_em  timestamptz not null default now(),
  primary key (user_id, jogo_slug),
  constraint store_posse_origem_ck check (origem in ('compra', 'assinatura', 'brinde')),
  constraint store_posse_status_ck check (status in ('ativa', 'reembolsada', 'estornada'))
);

alter table public.store_posse enable row level security;
drop policy if exists "posse do dono" on public.store_posse;
create policy "posse do dono" on public.store_posse for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());

-- Modo do pedido (teste do Creem ou real), para nunca misturar no relatório.
alter table public.store_pedidos add column if not exists modo text not null default 'real';
alter table public.store_pedidos drop constraint if exists store_pedidos_modo_ck;
alter table public.store_pedidos add constraint store_pedidos_modo_ck check (modo in ('teste', 'real'));
alter table public.store_pedidos add column if not exists creem_product_id text;

-- Vendas ao vivo: o painel do criador ouve store_pedidos (o RLS vale no Realtime).
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_pedidos') then
    alter publication supabase_realtime add table public.store_pedidos;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_posse') then
    alter publication supabase_realtime add table public.store_posse;
  end if;
end $$;
