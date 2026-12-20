-- LDI Store: checkout e webhook do Creem dentro do banco (sem edge function).
-- Por quê: publicar edge function exige token de conta do Supabase; o banco já
-- tem a extensão http. As chaves ficam no Vault (nomes abaixo), nunca no git:
--   creem_api_key, creem_webhook_secret, creem_api_base (https://test-api.creem.io no teste)
-- Webhook do Creem: POST https://<projeto>.supabase.co/rest/v1/rpc/creem_webhook?apikey=<anon>
-- O parâmetro único `json` (não jsonb) preserva o corpo cru, então o HMAC confere.

create extension if not exists http with schema extensions;

create or replace function public.store_segredo(p_nome text)
returns text language sql stable security definer set search_path = public as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_nome limit 1
$$;
revoke all on function public.store_segredo(text) from public, anon, authenticated;

-- ── Checkout ────────────────────────────────────────────────────
create or replace function public.store_criar_checkout(p_slug text)
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  email text;
  produto text;
  resp extensions.http_response;
  corpo jsonb;
begin
  if uid is null then raise exception 'login'; end if;
  if p_slug !~ '^[a-z0-9][a-z0-9-]{1,60}$' then raise exception 'jogo inválido'; end if;
  select creem_product_id into produto from store_jogos where slug = p_slug and status = 'publicado';
  if produto is null then raise exception 'jogo sem checkout'; end if;
  if exists (select 1 from store_posse where user_id = uid and jogo_slug = p_slug and status = 'ativa') then
    raise exception 'ja_tem';
  end if;
  select u.email into email from auth.users u where u.id = uid;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '15');
  resp := extensions.http((
    'POST',
    coalesce(store_segredo('creem_api_base'), 'https://test-api.creem.io') || '/v1/checkouts',
    array[extensions.http_header('x-api-key', store_segredo('creem_api_key'))],
    'application/json',
    jsonb_build_object(
      'product_id', produto,
      'request_id', uid::text || ':' || p_slug || ':' || extract(epoch from clock_timestamp())::bigint,
      'success_url', 'https://illusionfight.com/ldi-store/conta?compra=' || p_slug,
      'customer', jsonb_build_object('email', email),
      'metadata', jsonb_build_object('user_id', uid, 'slug', p_slug)
    )::text
  )::extensions.http_request);
  if resp.status not between 200 and 299 then
    raise warning '[store_criar_checkout] creem % %', resp.status, left(resp.content, 300);
    raise exception 'creem';
  end if;
  corpo := resp.content::jsonb;
  return corpo->>'checkout_url';
end $$;
revoke all on function public.store_criar_checkout(text) from public, anon;
grant execute on function public.store_criar_checkout(text) to authenticated;

-- ── Webhook ─────────────────────────────────────────────────────
-- Taxas (LOJA_LDI.md): 3,9% + 40¢, mais 2% quando há split; parceiro fica com (100 - comissao_ldi)% do líquido.
create or replace function public.creem_webhook(json)
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  cru text := $1::text;
  ev jsonb := $1::jsonb;
  obj jsonb := ev->'object';
  assinatura text := coalesce(current_setting('request.headers', true), '{}')::json->>'creem-signature';
  esperado text;
  modo text := case when coalesce(store_segredo('creem_api_base'), 'https://test-api.creem.io') like '%test-api%' then 'teste' else 'real' end;
  v_slug text; v_user uuid; v_parceiro uuid; v_comissao int := 100;
  bruto int; imposto int; base int; taxa int; liquido int; parte int;
  v_pedido uuid; v_order text;
begin
  esperado := encode(hmac(convert_to(cru, 'UTF8'), convert_to(store_segredo('creem_webhook_secret'), 'UTF8'), 'sha256'), 'hex');
  if assinatura is null or assinatura <> esperado then
    raise exception 'assinatura';
  end if;

  if ev->>'eventType' = 'checkout.completed' then
    v_slug := obj->'metadata'->>'slug';
    v_user := nullif(obj->'metadata'->>'user_id', '')::uuid;
    v_order := obj->'order'->>'id';
    if v_order is null or v_slug is null then return 'ignorado'; end if;
    select parceiro_id into v_parceiro from store_jogos where slug = v_slug;
    if v_parceiro is not null then
      select coalesce(comissao_ldi, 10) into v_comissao from store_parceiros where user_id = v_parceiro;
    end if;
    bruto   := coalesce((obj->'order'->>'amount_paid')::int, (obj->'order'->>'amount')::int, 0);
    imposto := coalesce((obj->'order'->>'tax_amount')::int, 0);
    base    := bruto - imposto;
    taxa    := ceil(base * 0.039)::int + 40 + case when v_parceiro is not null then round(base * 0.02)::int else 0 end;
    liquido := greatest(0, base - taxa);
    parte   := case when v_parceiro is not null then round(liquido * (100 - v_comissao) / 100.0)::int else 0 end;

    insert into store_pedidos (creem_order_id, creem_product_id, jogo_slug, parceiro_id, user_id, moeda,
      bruto_centavos, imposto_centavos, taxa_centavos, ldi_centavos, parceiro_centavos, status, pais, modo)
    values (v_order, obj->'product'->>'id', v_slug, v_parceiro, v_user, upper(coalesce(obj->'order'->>'currency', 'USD')),
      bruto, imposto, taxa, liquido - parte, parte, 'pago', obj->'customer'->>'country', modo)
    on conflict (creem_order_id) do update set status = 'pago'
    returning id into v_pedido;

    if v_user is not null then
      insert into store_posse (user_id, jogo_slug, origem, pedido_id, status)
      values (v_user, v_slug, 'compra', v_pedido, 'ativa')
      on conflict (user_id, jogo_slug) do update set status = 'ativa', pedido_id = excluded.pedido_id;
    end if;
    return 'ok';
  elsif ev->>'eventType' in ('refund.created', 'dispute.created') then
    v_order := coalesce(obj->'order'->>'id', obj->'transaction'->>'order', obj->>'order');
    update store_pedidos set status = case when ev->>'eventType' = 'refund.created' then 'reembolsado' else 'estornado' end
      where creem_order_id = v_order returning user_id, jogo_slug into v_user, v_slug;
    if v_user is not null then
      update store_posse set status = case when ev->>'eventType' = 'refund.created' then 'reembolsada' else 'estornada' end
        where user_id = v_user and jogo_slug = v_slug;
    end if;
    return 'ok';
  end if;
  return 'ignorado';
end $$;
revoke all on function public.creem_webhook(json) from public;
grant execute on function public.creem_webhook(json) to anon, authenticated;
