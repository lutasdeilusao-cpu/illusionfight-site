begin;

create table public.tt_carteira (
  jogador uuid primary key references auth.users(id) on delete cascade,
  saldo bigint not null default 0 check (saldo >= 0),
  ganhos bigint not null default 0 check (ganhos >= 0),
  ultimo_deposito date,
  sequencia integer not null default 0 check (sequencia between 0 and 7),
  resgates_data date,
  resgates_hoje integer not null default 0 check (resgates_hoje between 0 and 2),
  packs_sem_evento integer not null default 0 check (packs_sem_evento between 0 and 9)
);

create table public.tt_extrato (
  jogador uuid not null references public.tt_carteira(jogador) on delete cascade,
  tipo text not null,
  operacao uuid not null,
  valor bigint not null,
  saldo_apos bigint not null check (saldo_apos >= 0),
  criado_em timestamptz not null default now(),
  primary key (jogador, tipo, operacao)
);
create index tt_extrato_recente on public.tt_extrato(jogador, criado_em desc);

create table public.tt_partidas_aposta (
  jogador uuid not null references public.tt_carteira(jogador) on delete cascade,
  id uuid not null,
  mesa text not null check (mesa in ('rua', 'clube')),
  aposta integer not null check (aposta between 25 and 500),
  pagamento integer check (pagamento >= 0),
  primary key (jogador, id)
);

create table public.tt_catalogo_cassino (
  id integer primary key,
  tier text not null check (tier in ('free', 'elite', 'evento'))
);

insert into public.tt_catalogo_cassino (id, tier) values
  (1, 'free'), (2, 'free'), (3, 'elite'), (4, 'elite'), (5, 'elite'),
  (6, 'free'), (7, 'free'), (8, 'elite'), (9, 'elite'), (10, 'elite'),
  (11, 'free'), (12, 'free'), (13, 'elite'), (14, 'elite'), (15, 'elite'),
  (16, 'free'), (17, 'free'), (18, 'evento'), (19, 'free'), (20, 'evento'),
  (21, 'elite'), (22, 'evento'), (23, 'free'), (24, 'free'), (25, 'free'),
  (26, 'free'), (27, 'free'), (28, 'free'), (29, 'evento'), (30, 'evento'),
  (31, 'evento'), (32, 'evento'), (33, 'evento'), (34, 'free'), (35, 'free'),
  (36, 'free'), (37, 'elite'), (38, 'free'), (39, 'free'), (40, 'free'),
  (41, 'elite'), (42, 'free'), (43, 'free'), (44, 'evento'), (45, 'evento'),
  (46, 'evento'), (47, 'evento'), (48, 'elite'), (49, 'elite'), (50, 'elite'),
  (51, 'free'), (52, 'elite'), (53, 'elite'), (54, 'free'), (55, 'elite'),
  (56, 'elite'), (57, 'free'), (58, 'elite'), (59, 'free'), (60, 'elite'),
  (61, 'evento'), (62, 'free'), (63, 'elite'), (64, 'elite'), (65, 'elite'),
  (66, 'free'), (67, 'elite'), (68, 'elite'), (69, 'elite'), (70, 'elite'),
  (71, 'elite'), (72, 'elite'), (73, 'free'), (74, 'free'), (75, 'free'),
  (76, 'elite'), (77, 'elite'), (78, 'free'), (79, 'evento'), (80, 'elite'),
  (81, 'elite'), (82, 'elite'), (83, 'elite'), (84, 'elite'), (85, 'elite'),
  (86, 'free'), (87, 'evento'), (88, 'evento'), (89, 'free'), (90, 'elite'),
  (91, 'elite'), (92, 'free'), (93, 'elite'), (94, 'elite'), (95, 'elite'),
  (96, 'free'), (97, 'elite'), (98, 'elite'), (99, 'elite'), (100, 'free'),
  (101, 'free'), (102, 'free'), (103, 'evento'), (104, 'evento'), (105, 'evento');

create table public.tt_colecao_cassino (
  jogador uuid not null references public.tt_carteira(jogador) on delete cascade,
  carta integer not null references public.tt_catalogo_cassino(id),
  primary key (jogador, carta)
);

create table public.tt_packs_abertos (
  jogador uuid not null references public.tt_carteira(jogador) on delete cascade,
  id uuid not null,
  pack text not null check (pack in ('rua', 'clube')),
  itens jsonb not null,
  primary key (jogador, id)
);

alter table public.tt_carteira enable row level security;
alter table public.tt_extrato enable row level security;
alter table public.tt_partidas_aposta enable row level security;
alter table public.tt_catalogo_cassino enable row level security;
alter table public.tt_colecao_cassino enable row level security;
alter table public.tt_packs_abertos enable row level security;
revoke all on public.tt_carteira, public.tt_extrato, public.tt_partidas_aposta,
  public.tt_catalogo_cassino, public.tt_colecao_cassino, public.tt_packs_abertos from public, anon, authenticated;

-- Inicializa a carteira. As operações de escrita travam a mesma linha por jogador.
create function public.tt_carteira()
returns public.tt_carteira
language plpgsql security definer set search_path = ''
as $$
declare
  v_jogador uuid := auth.uid();
  v_carteira public.tt_carteira;
begin
  if v_jogador is null then raise exception 'autenticacao_necessaria'; end if;
  insert into public.tt_carteira as c (jogador) values (v_jogador)
    on conflict (jogador) do nothing returning c.* into v_carteira;
  if found then
    insert into public.tt_colecao_cassino (jogador, carta)
    select v_jogador, id from public.tt_catalogo_cassino where id <= 30 and tier <> 'evento';
  else
    select * into strict v_carteira from public.tt_carteira where jogador = v_jogador;
  end if;
  return v_carteira;
end;
$$;

create function public.tt_extrato()
returns setof public.tt_extrato
language sql stable security definer set search_path = ''
as $$
  select * from public.tt_extrato where jogador = auth.uid()
  order by criado_em desc, operacao, tipo limit 20;
$$;

create function public.tt_colecao()
returns setof integer
language sql stable security definer set search_path = ''
as $$
  select carta from public.tt_colecao_cassino where jogador = auth.uid() order by carta;
$$;

create function public.tt_depositar_diario()
returns public.tt_carteira
language plpgsql security definer set search_path = ''
as $$
declare
  v_carteira public.tt_carteira;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_dia integer;
  v_valor integer;
begin
  perform public.tt_carteira();
  select * into strict v_carteira from public.tt_carteira where jogador = auth.uid() for update;
  if v_carteira.ultimo_deposito >= v_hoje then return v_carteira; end if;
  v_dia := case when v_carteira.ultimo_deposito = v_hoje - 1
    then least(7, v_carteira.sequencia + 1) else 1 end;
  v_valor := (array[300, 350, 400, 450, 500, 600, 800])[v_dia];
  update public.tt_carteira set saldo = saldo + v_valor, ganhos = ganhos + v_valor,
    ultimo_deposito = v_hoje, sequencia = v_dia
    where jogador = auth.uid() returning * into v_carteira;
  insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
    values (auth.uid(), 'deposito_diario', gen_random_uuid(), v_valor, v_carteira.saldo);
  return v_carteira;
end;
$$;

create function public.tt_resgate(p_operacao uuid)
returns public.tt_carteira
language plpgsql security definer set search_path = ''
as $$
declare
  v_carteira public.tt_carteira;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_usados integer;
begin
  if p_operacao is null then raise exception 'operacao_necessaria'; end if;
  perform public.tt_carteira();
  select * into strict v_carteira from public.tt_carteira where jogador = auth.uid() for update;
  if exists (select 1 from public.tt_extrato where jogador = auth.uid()
    and tipo = 'resgate' and operacao = p_operacao) then return v_carteira; end if;
  v_usados := case when v_carteira.resgates_data = v_hoje then v_carteira.resgates_hoje else 0 end;
  if v_carteira.saldo >= 25 or v_usados >= 2 then raise exception 'resgate_indisponivel'; end if;
  update public.tt_carteira set saldo = saldo + 100, resgates_data = v_hoje,
    resgates_hoje = v_usados + 1 where jogador = auth.uid() returning * into v_carteira;
  insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
    values (auth.uid(), 'resgate', p_operacao, 100, v_carteira.saldo);
  return v_carteira;
end;
$$;

create function public.tt_apostar_turno(p_operacao uuid, p_mesa text, p_valor integer)
returns public.tt_carteira
language plpgsql security definer set search_path = ''
as $$
declare
  v_carteira public.tt_carteira;
  v_aposta public.tt_partidas_aposta;
  v_min integer;
  v_max integer;
begin
  if p_operacao is null or p_valor is null or p_mesa is null or p_mesa not in ('rua', 'clube')
    then raise exception 'aposta_invalida'; end if;
  perform public.tt_carteira();
  select * into strict v_carteira from public.tt_carteira where jogador = auth.uid() for update;
  select * into v_aposta from public.tt_partidas_aposta where jogador = auth.uid() and id = p_operacao;
  if found then
    if v_aposta.mesa <> p_mesa or v_aposta.aposta <> p_valor then raise exception 'operacao_reutilizada'; end if;
    return v_carteira;
  end if;
  v_min := case when p_mesa = 'clube' then 50 else 25 end;
  v_max := case when p_mesa = 'clube' then 500 else 50 end;
  if p_mesa = 'clube' and v_carteira.ganhos < 1000 then raise exception 'mesa_travada'; end if;
  if p_valor < v_min or p_valor > least(v_max, v_carteira.saldo, greatest(v_min, v_carteira.saldo / 2))
    then raise exception 'aposta_fora_do_limite'; end if;
  update public.tt_carteira set saldo = saldo - p_valor
    where jogador = auth.uid() returning * into v_carteira;
  insert into public.tt_partidas_aposta (jogador, id, mesa, aposta)
    values (auth.uid(), p_operacao, p_mesa, p_valor);
  insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
    values (auth.uid(), 'aposta', p_operacao, -p_valor, v_carteira.saldo);
  return v_carteira;
end;
$$;

-- O resultado vem do futuro motor autoritativo. A RPC é exclusiva do service_role.
create function public.tt_fechar_turno(p_jogador uuid, p_operacao uuid, p_venceu boolean, p_limpo boolean, p_jackpot boolean)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_aposta public.tt_partidas_aposta;
  v_retorno integer;
  v_saldo bigint;
begin
  perform 1 from public.tt_carteira where jogador = p_jogador for update;
  select * into strict v_aposta from public.tt_partidas_aposta where jogador = p_jogador and id = p_operacao;
  if v_aposta.pagamento is not null then return v_aposta.pagamento; end if;
  v_retorno := case when p_venceu then 2 * v_aposta.aposta
    + case when p_limpo then round(v_aposta.aposta * 0.25)::integer else 0 end
    + case when p_jackpot then round(v_aposta.aposta * 0.50)::integer else 0 end
    else 0 end;
  update public.tt_partidas_aposta set pagamento = v_retorno where jogador = p_jogador and id = p_operacao;
  if v_retorno > 0 then
    update public.tt_carteira set saldo = saldo + v_retorno, ganhos = ganhos + v_retorno - v_aposta.aposta
      where jogador = p_jogador returning saldo into v_saldo;
    insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
      values (p_jogador, 'premio_turno', p_operacao, v_retorno, v_saldo);
  end if;
  return v_retorno;
end;
$$;

create function public.tt_comprar_pack(p_operacao uuid, p_pack text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_carteira public.tt_carteira;
  v_aberto public.tt_packs_abertos;
  v_preco integer;
  v_qtd integer;
  v_r double precision;
  v_evento boolean := false;
  v_tier text;
  v_carta integer;
  v_reembolso integer;
  v_total integer := 0;
  v_itens jsonb := '[]'::jsonb;
begin
  if p_operacao is null or p_pack is null or p_pack not in ('rua', 'clube')
    then raise exception 'pack_invalido'; end if;
  perform public.tt_carteira();
  select * into strict v_carteira from public.tt_carteira where jogador = auth.uid() for update;
  select * into v_aberto from public.tt_packs_abertos where jogador = auth.uid() and id = p_operacao;
  if found then
    if v_aberto.pack <> p_pack then raise exception 'operacao_reutilizada'; end if;
    return jsonb_build_object('itens', v_aberto.itens, 'saldo', v_carteira.saldo);
  end if;
  v_preco := case when p_pack = 'clube' then 1000 else 400 end;
  v_qtd := case when p_pack = 'clube' then 5 else 3 end;
  if v_carteira.saldo < v_preco then raise exception 'saldo_insuficiente'; end if;
  for i in 1..v_qtd loop
    v_r := random();
    v_tier := case
      when i = v_qtd and v_carteira.packs_sem_evento = 9 and not v_evento then 'evento'
      when i = v_qtd and p_pack = 'clube' then case when v_r < 0.85 then 'elite' else 'evento' end
      when v_r < 0.78 then 'free'
      when v_r < 0.97 then 'elite'
      else 'evento' end;
    v_evento := v_evento or v_tier = 'evento';
    select id into strict v_carta from public.tt_catalogo_cassino
      where tier = v_tier order by random() limit 1;
    insert into public.tt_colecao_cassino (jogador, carta) values (auth.uid(), v_carta) on conflict do nothing;
    v_reembolso := case when found then 0 when v_tier = 'evento' then 450 when v_tier = 'elite' then 180 else 60 end;
    v_total := v_total + v_reembolso;
    v_itens := v_itens || jsonb_build_array(jsonb_build_object(
      'carta', v_carta, 'tier', v_tier, 'repetida', v_reembolso > 0, 'fichasGanhas', v_reembolso));
  end loop;
  insert into public.tt_packs_abertos (jogador, id, pack, itens) values (auth.uid(), p_operacao, p_pack, v_itens);
  insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
    values (auth.uid(), 'compra_pack', p_operacao, -v_preco, v_carteira.saldo - v_preco);
  update public.tt_carteira set saldo = saldo - v_preco + v_total, ganhos = ganhos + v_total,
    packs_sem_evento = case when v_evento then 0 else packs_sem_evento + 1 end
    where jogador = auth.uid() returning * into v_carteira;
  if v_total > 0 then
    insert into public.tt_extrato (jogador, tipo, operacao, valor, saldo_apos)
      values (auth.uid(), 'carta_repetida', p_operacao, v_total, v_carteira.saldo);
  end if;
  return jsonb_build_object('itens', v_itens, 'saldo', v_carteira.saldo);
end;
$$;

revoke all on function public.tt_carteira(), public.tt_extrato(), public.tt_colecao(), public.tt_depositar_diario(),
  public.tt_resgate(uuid), public.tt_apostar_turno(uuid, text, integer), public.tt_comprar_pack(uuid, text),
  public.tt_fechar_turno(uuid, uuid, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.tt_carteira(), public.tt_extrato(), public.tt_colecao(), public.tt_depositar_diario(),
  public.tt_resgate(uuid), public.tt_apostar_turno(uuid, text, integer), public.tt_comprar_pack(uuid, text) to authenticated;
grant execute on function public.tt_fechar_turno(uuid, uuid, boolean, boolean, boolean) to service_role;

commit;
