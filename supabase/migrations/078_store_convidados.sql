-- LDI Store fechada (beta privado, 20/12/2026).
-- Quem pode ver a loja: admin do site OU convidado da loja. Convidado NÃO vira
-- admin do portal: eh_admin() dá poder sobre o banco inteiro (submissões, central,
-- pedidos de todos), e quem só precisa olhar a loja não deve ter isso.
-- Convidado vê a loja, mas não compra: a compra de teste continua só para admin.
-- Para convidar: insert into public.store_convidados (user_id, nota) values ('<uuid da conta>', 'quem é');

create table if not exists public.store_convidados (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nota       text check (nota is null or char_length(nota) <= 200),
  criado_em  timestamptz not null default now(),
  criado_por uuid default auth.uid()
);
alter table public.store_convidados enable row level security;

drop policy if exists "convidados le o proprio" on public.store_convidados;
create policy "convidados le o proprio" on public.store_convidados for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "convidados admin" on public.store_convidados;
create policy "convidados admin" on public.store_convidados for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- 'admin', 'convidado' ou null. O front da loja chama isto para abrir o portão.
create or replace function public.store_acesso()
returns text language sql stable security definer set search_path = public as $$
  select case
    when public.eh_admin() then 'admin'
    when exists (select 1 from public.store_convidados where user_id = auth.uid()) then 'convidado'
    else null
  end
$$;
revoke all on function public.store_acesso() from public, anon;
grant execute on function public.store_acesso() to authenticated;
