-- LDI Store: creators de conteúdo com link de divulgação por jogo (Isaias, 20/12/2026).
--
-- Como funciona (sistema de afiliados, separado da área Creators do portal):
--   • Cada jogo tem a porcentagem do creator, que o estúdio decide no painel
--     (padrão 10%, de 0 a 50%), e pode estar aberto ou fechado para creators.
--   • Com o jogo aberto, qualquer creator com conta gera o próprio link do jogo
--     na área de creator da loja (?ref=codigo).
--   • O estúdio também pode convidar um creator específico (por exemplo, junto
--     com a chave do jogo), com porcentagem própria, mandando o link de convite.
--   • Quem compra por um link ativo gera comissão para o creator do link.
--   • A comissão sai das duas partes na mesma proporção: com 20%, sai 20% da
--     parte do estúdio e 20% da parte da LDI. Exemplo com US$ 10 líquidos e a
--     LDI com 10%: estúdio 9,00 → 7,20; LDI 1,00 → 0,80; creator 2,00.
--   • A porcentagem vale para as vendas a partir da mudança: cada pedido guarda
--     a sua. Reembolso e estorno tiram a venda dos ganhos (só conta pedido pago).
--   • Ninguém ganha comissão comprando pelo próprio link, e o estúdio não pode
--     ser creator do próprio jogo.
--
-- Aplicar depois da 076. Depois de aplicar, publicar de novo a Edge Function
-- `store` (ela passa o código do link para o checkout).

create table if not exists public.store_creators (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  nome      text not null check (char_length(trim(nome)) between 1 and 80),
  canal     text check (canal is null or (canal ~ '^https://\S{3,}$' and char_length(canal) <= 300)),
  criado_em timestamptz not null default now()
);

-- Regra de creators por jogo. Sem linha = aberto com 10%.
create table if not exists public.store_creator_config (
  jogo_slug  text primary key references public.store_jogos(slug) on update cascade on delete cascade,
  percentual int not null default 10 check (percentual between 0 and 50),
  aberto     boolean not null default true,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.store_afiliados (
  id          uuid primary key default gen_random_uuid(),
  jogo_slug   text not null references public.store_jogos(slug) on update cascade on delete cascade,
  parceiro_id uuid references public.store_parceiros(user_id) on delete cascade,  -- nulo = jogo da LDI
  creator_id  uuid references public.store_creators(user_id) on delete set null,
  origem      text not null default 'convite' check (origem in ('convite', 'link')),
  email       text check (email is null or (email ~ '^\S+@\S+\.\S+$' and char_length(email) <= 200)),
  nome        text check (nome is null or char_length(nome) <= 80),
  codigo      text not null unique check (codigo ~ '^[a-z0-9]{10}$'),
  convite     text unique check (convite is null or convite ~ '^[a-f0-9]{32}$'),
  percentual  int  check (percentual is null or percentual between 0 and 50),  -- nulo = segue a regra do jogo
  status      text not null default 'convidado' check (status in ('convidado', 'ativo', 'encerrado')),
  criado_em   timestamptz not null default now(),
  aceito_em   timestamptz,
  constraint store_afiliados_creator_jogo unique (jogo_slug, creator_id)
);
create index if not exists store_afiliados_parceiro_idx on public.store_afiliados (parceiro_id);
create index if not exists store_afiliados_creator_idx on public.store_afiliados (creator_id);

alter table public.store_pedidos add column if not exists afiliado_id uuid references public.store_afiliados(id) on delete set null;
alter table public.store_pedidos add column if not exists creator_id uuid references public.store_creators(user_id) on delete set null;
alter table public.store_pedidos add column if not exists creator_centavos int not null default 0;
alter table public.store_pedidos add column if not exists creator_percentual int;
create index if not exists store_pedidos_creator_idx on public.store_pedidos (creator_id, criado_em desc);

alter table public.store_creators enable row level security;
alter table public.store_afiliados enable row level security;
alter table public.store_creator_config enable row level security;
revoke all on public.store_creators, public.store_afiliados, public.store_creator_config from public, anon, authenticated;
grant select on public.store_creators, public.store_afiliados to authenticated;
grant select on public.store_creator_config to anon, authenticated;

drop policy if exists "creator config le" on public.store_creator_config;
create policy "creator config le" on public.store_creator_config for select to anon, authenticated using (true);

drop policy if exists "creators le" on public.store_creators;
create policy "creators le" on public.store_creators for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());

drop policy if exists "afiliados le" on public.store_afiliados;
create policy "afiliados le" on public.store_afiliados for select to authenticated
  using (public.eh_admin() or (parceiro_id = auth.uid() and public.store_eh_parceiro()));

-- Quem pode ligar creators ao jogo: o estúdio dono (parceiro ativo) ou o admin.
create or replace function public.store_dono_do_jogo(p_jogo text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.eh_admin() or exists (
    select 1 from store_jogos j where j.slug = p_jogo and j.parceiro_id = auth.uid() and public.store_eh_parceiro())
$$;

-- Porcentagem do jogo, dita pelo estúdio: vale para os links abertos e para
-- convites sem porcentagem própria. Mudança vale para as próximas vendas.
create or replace function public.store_creator_regra(p_jogo text, p_percentual int, p_aberto boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.store_dono_do_jogo(p_jogo) then raise exception 'sem acesso'; end if;
  insert into store_creator_config (jogo_slug, percentual, aberto) values (p_jogo, p_percentual, p_aberto)
  on conflict (jogo_slug) do update set percentual = excluded.percentual, aberto = excluded.aberto, atualizado_em = now();
end $$;

-- Perfil público mínimo do creator (nome e canal), criado por ele mesmo.
create or replace function public.store_creator_perfil(p_nome text, p_canal text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  insert into store_creators (user_id, nome, canal) values (auth.uid(), trim(p_nome), nullif(trim(coalesce(p_canal, '')), ''))
  on conflict (user_id) do update set nome = excluded.nome, canal = excluded.canal;
end $$;

-- O creator gera o próprio link de um jogo aberto para creators.
create or replace function public.store_creator_gerar_link(p_jogo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); j store_jogos%rowtype; a store_afiliados%rowtype;
begin
  if uid is null then raise exception 'sem login'; end if;
  if not exists (select 1 from store_creators where user_id = uid) then raise exception 'perfil de creator primeiro'; end if;
  if not public.store_limitar('creator-link:' || uid, 30, 3600) then raise exception 'muitas tentativas'; end if;
  select * into j from store_jogos where slug = p_jogo and status = 'publicado';
  if j.id is null then raise exception 'jogo indisponível'; end if;
  if j.parceiro_id = uid then raise exception 'o estúdio não pode divulgar o próprio jogo'; end if;
  select * into a from store_afiliados where jogo_slug = p_jogo and creator_id = uid;
  if a.id is not null then
    if a.status = 'encerrado' then raise exception 'link encerrado pelo estúdio'; end if;
    return jsonb_build_object('jogo_slug', a.jogo_slug, 'codigo', a.codigo);
  end if;
  if not coalesce((select aberto from store_creator_config where jogo_slug = p_jogo), true) then
    raise exception 'jogo fechado para creators';
  end if;
  insert into store_afiliados (jogo_slug, parceiro_id, creator_id, origem, codigo, status, aceito_em)
  values (p_jogo, j.parceiro_id, uid, 'link', substr(md5(gen_random_uuid()::text), 1, 10), 'ativo', now())
  returning * into a;
  return jsonb_build_object('jogo_slug', a.jogo_slug, 'codigo', a.codigo);
end $$;

create or replace function public.store_afiliado_convidar(p_jogo text, p_email text, p_percentual int default null, p_nome text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare j store_jogos%rowtype; a store_afiliados%rowtype;
begin
  if auth.uid() is null or not public.store_dono_do_jogo(p_jogo) then raise exception 'sem acesso'; end if;
  select * into strict j from store_jogos where slug = p_jogo;
  if (select count(*) from store_afiliados where jogo_slug = p_jogo) >= 200 then raise exception 'limite de creators'; end if;
  insert into store_afiliados (jogo_slug, parceiro_id, email, nome, codigo, convite, percentual)
  values (p_jogo, j.parceiro_id, lower(trim(p_email)), nullif(trim(coalesce(p_nome, '')), ''),
          substr(md5(gen_random_uuid()::text), 1, 10), md5(gen_random_uuid()::text), p_percentual)
  returning * into a;
  return jsonb_build_object('id', a.id, 'codigo', a.codigo, 'convite', a.convite);
end $$;

create or replace function public.store_afiliado_atualizar(p_id uuid, p_percentual int default null, p_status text default null, p_seguir_jogo boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare a store_afiliados%rowtype;
begin
  select * into a from store_afiliados where id = p_id;
  if a.id is null or not public.store_dono_do_jogo(a.jogo_slug) then raise exception 'sem acesso'; end if;
  if p_status is not null and p_status not in ('ativo', 'encerrado') then raise exception 'status inválido'; end if;
  if p_status = 'ativo' and a.creator_id is null then raise exception 'convite ainda não aceito'; end if;
  update store_afiliados set
    percentual = case when p_seguir_jogo then null else coalesce(p_percentual, percentual) end,
    status = coalesce(p_status, status),
    convite = case when coalesce(p_status, status) = 'encerrado' then null else convite end
  where id = p_id;
end $$;

-- O creator aceita o convite com a própria conta.
create or replace function public.store_creator_aceitar(p_convite text, p_nome text, p_canal text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a store_afiliados%rowtype; atual store_afiliados%rowtype; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sem login'; end if;
  if not public.store_limitar('creator:' || uid, 10, 3600) then raise exception 'muitas tentativas'; end if;
  select * into a from store_afiliados where convite = p_convite and status = 'convidado' for update;
  if a.id is null then raise exception 'convite inválido'; end if;
  if a.parceiro_id = uid then raise exception 'o estúdio não pode divulgar o próprio jogo'; end if;
  insert into store_creators (user_id, nome, canal) values (uid, trim(p_nome), nullif(trim(coalesce(p_canal, '')), ''))
  on conflict (user_id) do update set nome = excluded.nome, canal = coalesce(excluded.canal, store_creators.canal);
  -- Quem já tinha gerado o link do jogo mantém o mesmo link, agora com a regra do convite.
  select * into atual from store_afiliados where jogo_slug = a.jogo_slug and creator_id = uid for update;
  if atual.id is not null then
    if atual.status = 'encerrado' then raise exception 'link encerrado pelo estúdio'; end if;
    update store_afiliados set percentual = coalesce(a.percentual, atual.percentual), origem = 'convite',
      email = a.email, nome = coalesce(a.nome, atual.nome) where id = atual.id;
    delete from store_afiliados where id = a.id;
    return jsonb_build_object('jogo_slug', atual.jogo_slug, 'codigo', atual.codigo);
  end if;
  update store_afiliados set creator_id = uid, status = 'ativo', convite = null, aceito_em = now() where id = a.id;
  return jsonb_build_object('jogo_slug', a.jogo_slug, 'codigo', a.codigo);
end $$;

-- Painel do creator: os jogos que divulga, o link, vendas e ganhos.
create or replace function public.store_creator_painel()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'creator', (select to_jsonb(c) - 'user_id' from store_creators c where c.user_id = auth.uid()),
    'jogos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'jogo_slug', a.jogo_slug, 'nome', coalesce(j.dados->>'nome', a.jogo_slug), 'codigo', a.codigo,
        'percentual', coalesce(a.percentual, cfg.percentual, 10), 'status', a.status, 'desde', a.aceito_em, 'moeda', j.moeda,
        'preco', j.preco_centavos, 'origem', a.origem,
        'vendas', coalesce(v.vendas, 0), 'reembolsos', coalesce(v.reembolsos, 0), 'ganhos', coalesce(v.ganhos, 0)
      ) order by a.aceito_em desc)
      from store_afiliados a
      join store_jogos j on j.slug = a.jogo_slug
      left join store_creator_config cfg on cfg.jogo_slug = a.jogo_slug
      left join lateral (
        select count(*) filter (where p.status = 'pago') vendas,
               count(*) filter (where p.status <> 'pago') reembolsos,
               sum(p.creator_centavos) filter (where p.status = 'pago') ganhos
        from store_pedidos p where p.afiliado_id = a.id
      ) v on true
      where a.creator_id = auth.uid()), '[]'::jsonb),
    'disponiveis', coalesce((
      select jsonb_agg(jsonb_build_object('jogo_slug', j.slug, 'nome', coalesce(j.dados->>'nome', j.slug),
        'percentual', coalesce(cfg.percentual, 10), 'moeda', j.moeda, 'preco', j.preco_centavos) order by j.publicado_em desc)
      from store_jogos j left join store_creator_config cfg on cfg.jogo_slug = j.slug
      where j.status = 'publicado' and coalesce(cfg.aberto, true) and j.parceiro_id is distinct from auth.uid()
        and not exists (select 1 from store_afiliados a where a.jogo_slug = j.slug and a.creator_id = auth.uid())), '[]'::jsonb)
  )
$$;

-- Painel do estúdio: os creators ligados aos jogos, com vendas e comissão.
-- Admin pode passar p_parceiro (nulo = jogos da LDI).
create or replace function public.store_dev_afiliados(p_parceiro uuid default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'jogo_slug', a.jogo_slug, 'email', a.email, 'nome', coalesce(c.nome, a.nome), 'canal', c.canal,
    'codigo', a.codigo, 'convite', a.convite, 'percentual', coalesce(a.percentual, cfg.percentual, 10),
    'proprio', a.percentual is not null, 'origem', a.origem, 'status', a.status,
    'criado_em', a.criado_em, 'aceito_em', a.aceito_em, 'moeda', j.moeda,
    'vendas', coalesce(v.vendas, 0), 'comissao', coalesce(v.comissao, 0)
  ) order by a.criado_em desc), '[]'::jsonb)
  from store_afiliados a
  join store_jogos j on j.slug = a.jogo_slug
  left join store_creator_config cfg on cfg.jogo_slug = a.jogo_slug
  left join store_creators c on c.user_id = a.creator_id
  left join lateral (
    select count(*) filter (where p.status = 'pago') vendas, sum(p.creator_centavos) filter (where p.status = 'pago') comissao
    from store_pedidos p where p.afiliado_id = a.id
  ) v on true
  where case
    when public.eh_admin() then a.parceiro_id is not distinct from coalesce(p_parceiro, case when public.store_eh_parceiro() then auth.uid() end)
    else a.parceiro_id = auth.uid() and public.store_eh_parceiro()
  end
$$;

revoke all on function public.store_dono_do_jogo(text), public.store_creator_regra(text, int, boolean),
  public.store_creator_perfil(text, text), public.store_creator_gerar_link(text), public.store_afiliado_convidar(text, text, int, text),
  public.store_afiliado_atualizar(uuid, int, text, boolean), public.store_creator_aceitar(text, text, text),
  public.store_creator_painel(), public.store_dev_afiliados(uuid) from public, anon;
grant execute on function public.store_creator_regra(text, int, boolean), public.store_creator_perfil(text, text),
  public.store_creator_gerar_link(text), public.store_afiliado_convidar(text, text, int, text),
  public.store_afiliado_atualizar(uuid, int, text, boolean), public.store_creator_aceitar(text, text, text),
  public.store_creator_painel(), public.store_dev_afiliados(uuid) to authenticated;

-- Checkout: a mesma regra da 075, agora com a comissão do creator quando a
-- compra veio de um link ativo do mesmo jogo.
create or replace function public.store_processar(ev jsonb) returns text
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 obj jsonb:=ev->'object'; tipo text:=ev->>'eventType'; ord jsonb:=obj->'order';
 pedido text:=coalesce(ord->>'id',obj#>>'{transaction,order,id}',obj#>>'{transaction,order}',obj->>'order');
 jogo store_jogos%rowtype; tarifa store_tarifas%rowtype; af store_afiliados%rowtype; uid uuid; pid uuid;
 bruto int; imposto int; base int; taxa int; parte int:=0; comissao int; liquido int; c_dev int:=0; c_ldi int:=0; pct int;
begin
 if tipo not in ('checkout.completed','refund.created','dispute.created') then return 'ignorado'; end if;
 if nullif(ev->>'id','') is null or nullif(pedido,'') is null or pedido like '{%' then raise exception 'evento inválido'; end if;
 perform pg_advisory_xact_lock(hashtextextended(pedido,0));
 insert into store_notificacoes(evento,pedido,tipo) values(ev->>'id',pedido,tipo) on conflict do nothing;
 if not found then return 'duplicado'; end if;
 if tipo <> 'checkout.completed' then
   update store_pedidos set status=case when tipo='refund.created' then 'reembolsado' else 'estornado' end
    where creem_order_id=pedido and modo='teste' and status='pago' returning id into pid;
   update store_posse set status=case when tipo='refund.created' then 'reembolsada' else 'estornada' end
    where pedido_id=pid and origem='compra';
   return 'revogado';
 end if;
 if exists(select from store_notificacoes where store_notificacoes.pedido=ord->>'id' and store_notificacoes.tipo<>'checkout.completed') then return 'revogado'; end if;
 select * into jogo from store_jogos where creem_product_id=obj#>>'{product,id}' and status='publicado';
 uid:=(obj#>>'{metadata,user_id}')::uuid;
 bruto:=(ord->>'amount_paid')::int;
 imposto:=coalesce((ord->>'tax_amount')::int,0);
 base:=bruto-imposto;
 if jogo.id is null or uid is null or jogo.slug is distinct from obj#>>'{metadata,slug}'
   or ord->>'status' is distinct from 'paid' or coalesce(ord->>'product',jogo.creem_product_id)<>jogo.creem_product_id
   or upper(ord->>'currency') is distinct from jogo.moeda or base is distinct from jogo.preco_centavos
   or imposto<0 or base<=0 then raise exception 'pagamento divergente'; end if;
 select * into strict tarifa from store_tarifas where moeda=jogo.moeda;
 taxa:=ceil(base*tarifa.percentual)+tarifa.fixo;
 if jogo.parceiro_id is not null then
   select comissao_ldi into strict comissao from store_parceiros where user_id=jogo.parceiro_id;
   taxa:=taxa+round(base*tarifa.split);
   parte:=round(greatest(0,base-taxa)*(100-comissao)/100.0);
 end if;
 liquido:=greatest(0,base-taxa);
 -- Link de creator: só conta se for do mesmo jogo, estiver ativo e não for o próprio comprador.
 if nullif(obj#>>'{metadata,ref}','') is not null then
   select * into af from store_afiliados where codigo=obj#>>'{metadata,ref}' and jogo_slug=jogo.slug
     and status='ativo' and creator_id is not null and creator_id<>uid;
   if af.id is not null then
     pct:=coalesce(af.percentual,(select percentual from store_creator_config where jogo_slug=jogo.slug),10);
     c_dev:=floor(parte*pct/100.0);
     c_ldi:=floor((liquido-parte)*pct/100.0);
   end if;
 end if;
 insert into store_pedidos(creem_order_id,creem_product_id,jogo_slug,parceiro_id,user_id,moeda,
 bruto_centavos,imposto_centavos,taxa_centavos,ldi_centavos,parceiro_centavos,status,pais,modo,
 afiliado_id,creator_id,creator_centavos,creator_percentual)
 values(pedido,jogo.creem_product_id,jogo.slug,jogo.parceiro_id,uid,jogo.moeda,
 bruto,imposto,taxa,liquido-parte-c_ldi,parte-c_dev,'pago',obj#>>'{customer,country}','teste',
 af.id,af.creator_id,c_dev+c_ldi,pct)
 on conflict(creem_order_id) do nothing returning id into pid;
 if pid is null then return 'duplicado'; end if;
 insert into store_posse(user_id,jogo_slug,origem,pedido_id,status) values(uid,jogo.slug,'compra',pid,'ativa')
 on conflict(user_id,jogo_slug) do update set pedido_id=excluded.pedido_id,status='ativa',origem='compra',criado_em=now()
 where store_posse.status<>'ativa' or (store_posse.origem='compra' and exists(
 select from store_pedidos p where p.id=store_posse.pedido_id and p.modo='teste'));
 return 'ok';
end $$;
revoke all on function public.store_processar(jsonb) from public,anon,authenticated;
grant execute on function public.store_processar(jsonb) to service_role;
