-- LDI Store 079: extrato do creator, venda a venda.
-- A área do creator (store.illusionfight.com/creator) passa a mostrar cada venda
-- que veio dos links dele: quando, jogo, país, quanto o cliente pagou, imposto,
-- taxa e a comissão. Nada do comprador sai daqui (sem user_id, e-mail ou pedido
-- do Creem). Estúdio e admin já leem store_pedidos pela RLS da 072.
create or replace function public.store_creator_vendas(p_dias int default 180)
returns table (id uuid, criado_em timestamptz, jogo_slug text, nome text, moeda text, status text, pais text, modo text,
  bruto_centavos int, imposto_centavos int, taxa_centavos int, creator_centavos int, creator_percentual int)
language sql stable security definer set search_path = public as $$
  select p.id, p.criado_em, p.jogo_slug, coalesce(j.dados->>'nome', p.jogo_slug), p.moeda, p.status, p.pais, p.modo,
         p.bruto_centavos, p.imposto_centavos, p.taxa_centavos, p.creator_centavos, p.creator_percentual
  from store_pedidos p
  left join store_jogos j on j.slug = p.jogo_slug
  where auth.uid() is not null and p.creator_id = auth.uid()
    and p.criado_em >= now() - make_interval(days => least(greatest(coalesce(p_dias, 180), 1), 400))
  order by p.criado_em desc
  limit 5000
$$;
revoke all on function public.store_creator_vendas(int) from public, anon;
grant execute on function public.store_creator_vendas(int) to authenticated;
