-- Aplicar em transação após publicar a função store e cadastrar o webhook.
revoke execute on function public.store_criar_checkout(text), public.creem_webhook(json) from public,anon,authenticated;
drop policy if exists "eventos insere" on public.store_eventos;
drop policy if exists "submissoes insere" on public.store_submissoes;
revoke insert on public.store_eventos,public.store_submissoes from public,anon,authenticated;

create unique index store_produto_unico on public.store_jogos(creem_product_id) where creem_product_id is not null;
create table public.store_limites(chave text primary key, inicio timestamptz not null, n int not null);
create table public.store_notificacoes(
 evento text primary key, pedido text not null, tipo text not null, criado_em timestamptz default now()
);
create index store_notificacoes_pedido on public.store_notificacoes(pedido);
create table public.store_tarifas(
 moeda text primary key, percentual numeric check(percentual between 0 and 1) not null,
 fixo int not null check(fixo>=0), split numeric not null check(split between 0 and 1)
);
insert into public.store_tarifas values ('USD',0.039,40,0.02);
alter table public.store_tarifas enable row level security;
alter table public.store_notificacoes enable row level security;
alter table public.store_limites enable row level security;
revoke all on public.store_tarifas,public.store_notificacoes,public.store_limites from public,anon,authenticated;

create function public.store_limitar(k text, maximo int, segundos int) returns boolean
language sql security definer set search_path=public,pg_temp as $$
 insert into store_limites as l values(k,now(),1)
 on conflict(chave) do update set
 (inicio,n)= (select case when expirou then now() else l.inicio end,case when expirou then 1 else least(l.n+1,maximo+1) end
 from (select l.inicio<=now()-make_interval(secs=>segundos) expirou) t)
 returning n<=maximo
$$;

create function public.store_processar(ev jsonb) returns text
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 obj jsonb:=ev->'object'; tipo text:=ev->>'eventType'; ord jsonb:=obj->'order';
 pedido text:=coalesce(ord->>'id',obj#>>'{transaction,order,id}',obj#>>'{transaction,order}',obj->>'order');
 jogo store_jogos%rowtype; tarifa store_tarifas%rowtype; uid uuid; pid uuid;
 bruto int; imposto int; base int; taxa int; parte int:=0; comissao int;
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
 insert into store_pedidos(creem_order_id,creem_product_id,jogo_slug,parceiro_id,user_id,moeda,
 bruto_centavos,imposto_centavos,taxa_centavos,ldi_centavos,parceiro_centavos,status,pais,modo)
 values(pedido,jogo.creem_product_id,jogo.slug,jogo.parceiro_id,uid,jogo.moeda,
 bruto,imposto,taxa,greatest(0,base-taxa)-parte,parte,'pago',obj#>>'{customer,country}','teste')
 on conflict(creem_order_id) do nothing returning id into pid;
 if pid is null then return 'duplicado'; end if;
 insert into store_posse(user_id,jogo_slug,origem,pedido_id,status) values(uid,jogo.slug,'compra',pid,'ativa')
 on conflict(user_id,jogo_slug) do update set pedido_id=excluded.pedido_id,status='ativa',origem='compra',criado_em=now()
 where store_posse.status<>'ativa' or (store_posse.origem='compra' and exists(
 select from store_pedidos p where p.id=store_posse.pedido_id and p.modo='teste'));
 return 'ok';
end $$;
revoke all on function public.store_processar(jsonb),public.store_limitar(text,int,int) from public,anon,authenticated;
grant execute on function public.store_processar(jsonb),public.store_limitar(text,int,int) to service_role;
select cron.schedule('store-retencao','15 4 * * *',$$
 delete from public.store_limites where inicio<now()-interval '2 days';
 delete from public.store_eventos where criado_em<now()-interval '90 days';
 delete from public.store_submissoes where status='recusada' and criado_em<now()-interval '180 days';
$$);
