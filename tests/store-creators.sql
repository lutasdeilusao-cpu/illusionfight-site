-- Creators da loja (migration 077). Rodar dentro de uma transação com rollback,
-- com o produto de teste do Tama e uma conta de teste que já comprou.
do $$
declare
 u uuid; cr uuid; j store_jogos%rowtype; e jsonb; p store_pedidos%rowtype; c int; liq int; parte int; af uuid;
begin
 select * into strict j from store_jogos where slug='ldi-tama';
 select user_id into strict u from store_pedidos where modo='teste' and user_id is not null limit 1;
 select id into strict cr from auth.users where id<>u and id is distinct from j.parceiro_id limit 1;
 assert not has_function_privilege('anon','public.store_creator_painel()','execute');
 assert not has_table_privilege('authenticated','public.store_afiliados','insert');
 insert into store_creators(user_id,nome) values(cr,'QA creator') on conflict (user_id) do nothing;
 insert into store_afiliados(jogo_slug,parceiro_id,creator_id,origem,codigo,status,percentual,aceito_em)
  values(j.slug,j.parceiro_id,cr,'link','abcdef0123','ativo',20,now()) returning id into af;
 e:=jsonb_build_object('id','qc1','eventType','checkout.completed','object',jsonb_build_object(
 'product',jsonb_build_object('id',j.creem_product_id),'metadata',jsonb_build_object('user_id',u,'slug',j.slug,'ref','abcdef0123'),
 'order',jsonb_build_object('id','qc1','amount_paid',509,'tax_amount',10,'status','paid','currency','USD')));
 assert store_processar(e)='ok';
 select * into strict p from store_pedidos where creem_order_id='qc1';
 select comissao_ldi into c from store_parceiros where user_id=j.parceiro_id;
 liq:=499-p.taxa_centavos;
 parte:=round(liq*(100-c)/100.0);
 -- 20% sai de cada parte: do estúdio e da LDI.
 assert p.afiliado_id=af and p.creator_id=cr and p.creator_percentual=20;
 assert p.parceiro_centavos=parte-floor(parte*0.2) and p.ldi_centavos=(liq-parte)-floor((liq-parte)*0.2);
 assert p.creator_centavos=floor(parte*0.2)+floor((liq-parte)*0.2);
 assert p.parceiro_centavos+p.ldi_centavos+p.creator_centavos=liq;
 -- Link de outro jogo ou comprando pelo próprio link: sem comissão.
 assert store_processar(jsonb_set(replace(e::text,'qc1','qc2')::jsonb,'{object,metadata,user_id}',to_jsonb(cr::text)))='ok';
 assert (select creator_centavos from store_pedidos where creem_order_id='qc2')=0;
 update store_afiliados set status='encerrado' where id=af;
 assert store_processar(replace(e::text,'qc1','qc3')::jsonb)='ok';
 assert (select afiliado_id from store_pedidos where creem_order_id='qc3') is null;
 -- Extrato do creator (079): só as vendas dele, sem dados do comprador.
 if to_regprocedure('public.store_creator_vendas(integer)') is not null then
   assert not has_function_privilege('anon','public.store_creator_vendas(integer)','execute');
   perform set_config('request.jwt.claims', jsonb_build_object('sub', cr, 'role', 'authenticated')::text, true);
   perform set_config('request.jwt.claim.sub', cr::text, true);
   assert (select count(*) from store_creator_vendas(30) v where v.jogo_slug = j.slug and v.creator_centavos = p.creator_centavos) = 1;
   perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated')::text, true);
   perform set_config('request.jwt.claim.sub', u::text, true);
   assert not exists(select from store_creator_vendas(30));
 end if;
 -- Reembolso tira a venda dos ganhos.
 assert store_processar('{"id":"rc1","eventType":"refund.created","object":{"order":"qc1"}}')='revogado';
 assert (select status from store_pedidos where creem_order_id='qc1')='reembolsado';
end $$;
