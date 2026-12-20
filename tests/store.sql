-- Rodar dentro de uma transação com rollback, com produto e conta de teste existentes.
do $$
declare
 u uuid; j store_jogos%rowtype; e jsonb; r jsonb; p store_pedidos%rowtype; c int;
begin
 select * into strict j from store_jogos where slug='ldi-tama';
 select user_id into strict u from store_pedidos where modo='teste' and user_id is not null limit 1;
 assert not has_function_privilege('anon','public.store_processar(jsonb)','execute');
 assert not has_table_privilege('authenticated','public.store_submissoes','insert');
 assert store_limitar('qa',1,60) and not store_limitar('qa',1,60);
 e:=jsonb_build_object('id','qa1','eventType','checkout.completed','object',jsonb_build_object(
 'product',jsonb_build_object('id',j.creem_product_id),'metadata',jsonb_build_object('user_id',u,'slug',j.slug),
 'order',jsonb_build_object('id','qa1','amount_paid',509,'tax_amount',10,'status','paid','currency','USD')));
 begin
 perform store_processar(jsonb_set(e,'{object,product,id}','"outro"'));
 raise exception 'produto indevido';
 exception when raise_exception then assert sqlerrm='pagamento divergente'; end;
 assert store_processar(e)='ok';
 assert store_processar(e)='duplicado';
 select * into strict p from store_pedidos where creem_order_id='qa1';
 select comissao_ldi into c from store_parceiros where user_id=j.parceiro_id;
 assert p.taxa_centavos=70 and p.parceiro_centavos=round(429*(100-c)/100.0) and p.ldi_centavos+p.parceiro_centavos=429;
 r:='{"id":"r1","eventType":"refund.created","object":{"order":"qa1"}}';
 assert store_processar(r)='revogado';
 assert exists(select from store_posse where pedido_id=p.id and status='reembolsada');
 assert store_processar(replace(e::text,'qa1','qa2')::jsonb)='ok';
 assert store_processar(r)='duplicado';
 assert store_processar(jsonb_set(r,'{id}','"r2"'))='revogado';
 assert exists(select from store_posse a join store_pedidos b on b.id=a.pedido_id where b.creem_order_id='qa2' and a.status='ativa');
 assert store_processar('{"id":"r3","eventType":"dispute.created","object":{"order":"qa3"}}')='revogado';
 assert store_processar(replace(e::text,'qa1','qa3')::jsonb)='revogado';
end $$;
set local role authenticated;
do $$ begin
 assert not exists(select from store_pedidos);
 assert not exists(select from store_posse);
 assert not exists(select from store_parceiros);
end $$;
reset role;
