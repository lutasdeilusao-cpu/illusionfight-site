-- LDI Store (/ldi-store): parceiros convidados, catálogo, lista de desejos,
-- eventos (visitas e cliques) e pedidos. Plano em docs/agentes/LOJA_LDI.md.
--
-- Quem pode o quê (garantido aqui, no banco; a rota escondida do painel não protege nada):
--   • visitante:  lê jogos publicados; grava eventos anônimos.
--   • conta:      grava a própria lista de desejos; grava eventos com o próprio user_id.
--   • parceiro:   conta com linha ativa em store_parceiros (só o admin cria = convite VIP).
--                 Lê e edita só os próprios jogos (rascunho ou em revisão), lê só os próprios
--                 pedidos e o resumo dos próprios jogos. Nunca publica sozinho.
--   • admin:      public.eh_admin() (profiles.is_admin). Vê e controla tudo.
-- Pedidos só entram pelo webhook do Creem (service role), nunca pelo navegador.

-- ── Parceiros (estúdios convidados) ─────────────────────────────
create table if not exists public.store_parceiros (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  estudio          text not null,
  slug             text not null unique,
  contato          text,
  pais             text,
  creem_store_id   text,                       -- loja Creem do dev (recebe o split)
  comissao_ldi     int  not null default 10,   -- % da LDI depois das taxas (regra 90/10)
  status           text not null default 'ativo',
  convidado_em     timestamptz not null default now(),
  convidado_por    uuid references auth.users(id),
  constraint store_parceiros_status_ck   check (status in ('ativo', 'suspenso')),
  constraint store_parceiros_comissao_ck check (comissao_ldi between 0 and 50),
  constraint store_parceiros_slug_ck     check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$')
);

-- ── Jogos ───────────────────────────────────────────────────────
-- Os jogos da LDI ficam no catálogo do front (src/pages/store/catalogo.js) e
-- podem ganhar linha aqui depois; os dos parceiros nascem aqui.
create table if not exists public.store_jogos (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  parceiro_id     uuid references public.store_parceiros(user_id) on delete restrict,
  status          text not null default 'rascunho',
  destaque        boolean not null default false,
  preco_centavos  int  not null default 0,
  moeda           text not null default 'BRL',
  desconto_pct    int  not null default 0,
  creem_product_id text,
  dados           jsonb not null default '{}'::jsonb,  -- nome, textos por idioma, youtube, mídia, gêneros, plataformas…
  nota_curadoria  text,                                 -- motivo de recusa / pedido de ajuste (escrito pelo admin)
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  publicado_em    timestamptz,
  constraint store_jogos_status_ck   check (status in ('rascunho', 'em_revisao', 'publicado', 'pausado', 'recusado')),
  constraint store_jogos_slug_ck     check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  constraint store_jogos_preco_ck    check (preco_centavos between 0 and 100000),
  constraint store_jogos_desconto_ck check (desconto_pct between 0 and 90),
  constraint store_jogos_moeda_ck    check (moeda in ('BRL', 'USD')),
  constraint store_jogos_dados_ck    check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 65536)
);
create index if not exists store_jogos_status_idx on public.store_jogos (status, publicado_em desc);
create index if not exists store_jogos_parceiro_idx on public.store_jogos (parceiro_id);

create or replace function public.store_eh_parceiro()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.store_parceiros where user_id = auth.uid() and status = 'ativo')
$$;

-- Parceiro não publica, não destaca, não mexe na nota da curadoria nem no produto do Creem.
create or replace function public.store_jogos_guarda()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if public.eh_admin() then
    if new.status = 'publicado' and (tg_op = 'INSERT' or old.status is distinct from 'publicado') then
      new.publicado_em := now();
    end if;
    return new;
  end if;
  if new.parceiro_id is distinct from auth.uid() then raise exception 'sem acesso'; end if;
  if new.status not in ('rascunho', 'em_revisao') then raise exception 'só a curadoria publica'; end if;
  if tg_op = 'UPDATE' then
    if old.status not in ('rascunho', 'em_revisao', 'recusado') then raise exception 'jogo travado pela curadoria'; end if;
    new.destaque := old.destaque;
    new.nota_curadoria := old.nota_curadoria;
    new.creem_product_id := old.creem_product_id;
    new.publicado_em := old.publicado_em;
  else
    new.destaque := false;
    new.nota_curadoria := null;
    new.creem_product_id := null;
    new.publicado_em := null;
  end if;
  return new;
end $$;

drop trigger if exists store_jogos_guarda on public.store_jogos;
create trigger store_jogos_guarda before insert or update on public.store_jogos
  for each row execute function public.store_jogos_guarda();

-- ── Lista de desejos ────────────────────────────────────────────
create table if not exists public.store_desejos (
  user_id    uuid not null references auth.users(id) on delete cascade,
  jogo_slug  text not null,
  criado_em  timestamptz not null default now(),
  primary key (user_id, jogo_slug),
  constraint store_desejos_slug_ck check (jogo_slug ~ '^[a-z0-9][a-z0-9-]{1,60}$')
);

-- ── Eventos (visitas e cliques) ─────────────────────────────────
-- Leve e sem dado pessoal: visitante é um UUID aleatório do navegador.
create table if not exists public.store_eventos (
  id         bigint generated always as identity primary key,
  criado_em  timestamptz not null default now(),
  visitante  uuid not null,
  user_id    uuid,
  jogo_slug  text,
  evento     text not null,
  origem     text,
  idioma     text,
  dispositivo text,
  params     jsonb not null default '{}'::jsonb,
  constraint store_eventos_evento_ck check (evento in (
    'vitrine', 'visita', 'trailer', 'midia', 'desejo_add', 'desejo_remove',
    'comprar', 'jogar', 'busca', 'filtro', 'compartilhar', 'carrinho_add', 'checkout', 'submissao')),
  constraint store_eventos_slug_ck   check (jogo_slug is null or jogo_slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  constraint store_eventos_idioma_ck check (idioma is null or idioma in ('pt', 'en', 'es')),
  constraint store_eventos_disp_ck   check (dispositivo is null or dispositivo in ('celular', 'tablet', 'desktop')),
  constraint store_eventos_origem_ck check (origem is null or char_length(origem) <= 60),
  constraint store_eventos_params_ck check (jsonb_typeof(params) = 'object' and octet_length(params::text) <= 512)
);
create index if not exists store_eventos_jogo_idx on public.store_eventos (jogo_slug, criado_em desc);
create index if not exists store_eventos_data_idx on public.store_eventos (criado_em desc);

-- ── Pedidos (só o webhook do Creem grava) ───────────────────────
create table if not exists public.store_pedidos (
  id               uuid primary key default gen_random_uuid(),
  criado_em        timestamptz not null default now(),
  creem_order_id   text not null unique,
  jogo_slug        text not null,
  parceiro_id      uuid references public.store_parceiros(user_id),
  user_id          uuid references auth.users(id),
  moeda            text not null,
  bruto_centavos   int not null,
  imposto_centavos int not null default 0,
  taxa_centavos    int not null default 0,
  ldi_centavos     int not null default 0,
  parceiro_centavos int not null default 0,
  status           text not null default 'pago',
  pais             text,
  constraint store_pedidos_status_ck check (status in ('pago', 'reembolsado', 'estornado'))
);
create index if not exists store_pedidos_jogo_idx on public.store_pedidos (jogo_slug, criado_em desc);
create index if not exists store_pedidos_parceiro_idx on public.store_pedidos (parceiro_id, criado_em desc);

-- ── Submissões ("Envie seu jogo indie") ─────────────────────────
-- Porta pública dos estúdios: sem conta. Qualquer um grava; só o admin lê.
-- Conta de parceiro nasce depois, pela central (store_convidar_parceiro).
create table if not exists public.store_submissoes (
  id            uuid primary key default gen_random_uuid(),
  criado_em     timestamptz not null default now(),
  estudio       text not null,
  contato_nome  text not null,
  email         text not null,
  jogo          text not null,
  video         text not null,
  clipe         text not null,  -- vídeo de 15 s que toca no banner da entrada (obrigatório, 20/12)
  build         text not null,  -- link da demo jogável: obrigatória para entrar na boutique (20/12)
  site          text,
  generos       text[] not null default '{}',
  plataformas   text[] not null default '{}',
  estagio       text not null default 'demo',
  mensagem      text,
  quer_porte    boolean not null default false,  -- pediu avaliação para porte com a LDI como publisher
  porte_plataformas text[] not null default '{}',
  aceite_termos_versao text not null,
  status        text not null default 'nova',
  nota_interna  text,
  retorno       text,  -- retorno completo ao estúdio (obrigatório na recusa, ver a central)
  constraint store_sub_status_ck  check (status in ('nova', 'em_analise', 'aceita', 'recusada')),
  constraint store_sub_estagio_ck check (estagio in ('producao', 'demo', 'pronto', 'lancado')),
  constraint store_sub_tam_ck check (
    char_length(estudio) between 1 and 80 and char_length(contato_nome) between 1 and 80 and char_length(jogo) between 1 and 80
    and char_length(email) between 5 and 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and char_length(video) between 10 and 400 and video ~ '^https://'
    and char_length(clipe) between 10 and 400 and clipe ~ '^https://'
    and char_length(build) between 10 and 400 and build ~ '^https://'
    and (site is null or (char_length(site) <= 400 and site ~ '^https://'))
    and (mensagem is null or char_length(mensagem) <= 2000)
    and (retorno is null or char_length(retorno) <= 4000)
    and (status <> 'recusada' or char_length(coalesce(retorno, '')) >= 20)
    and coalesce(array_length(generos, 1), 0) <= 13 and coalesce(array_length(plataformas, 1), 0) <= 7
    and porte_plataformas <@ array['switch', 'switch2', 'xbox', 'playstation']::text[])
);
create index if not exists store_submissoes_data_idx on public.store_submissoes (status, criado_em desc);

-- ── RLS ─────────────────────────────────────────────────────────
alter table public.store_parceiros enable row level security;
alter table public.store_jogos     enable row level security;
alter table public.store_desejos   enable row level security;
alter table public.store_eventos   enable row level security;
alter table public.store_pedidos   enable row level security;
alter table public.store_submissoes enable row level security;

drop policy if exists "submissoes insere" on public.store_submissoes;
create policy "submissoes insere" on public.store_submissoes for insert to anon, authenticated
  with check (status = 'nova' and nota_interna is null);
drop policy if exists "submissoes admin" on public.store_submissoes;
create policy "submissoes admin" on public.store_submissoes for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "parceiros le" on public.store_parceiros;
create policy "parceiros le" on public.store_parceiros for select to authenticated
  using (user_id = auth.uid() or public.eh_admin());
drop policy if exists "parceiros admin" on public.store_parceiros;
create policy "parceiros admin" on public.store_parceiros for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
-- O parceiro só atualiza o próprio store ID do Creem e o contato (o resto o admin trava).
drop policy if exists "parceiros atualiza o proprio" on public.store_parceiros;
create policy "parceiros atualiza o proprio" on public.store_parceiros for update to authenticated
  using (user_id = auth.uid() and status = 'ativo') with check (user_id = auth.uid() and status = 'ativo');

create or replace function public.store_parceiros_guarda()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.eh_admin() then return new; end if;
  new.estudio := old.estudio; new.slug := old.slug; new.comissao_ldi := old.comissao_ldi;
  new.status := old.status; new.convidado_em := old.convidado_em; new.convidado_por := old.convidado_por;
  return new;
end $$;
drop trigger if exists store_parceiros_guarda on public.store_parceiros;
create trigger store_parceiros_guarda before update on public.store_parceiros
  for each row execute function public.store_parceiros_guarda();

drop policy if exists "jogos publico" on public.store_jogos;
create policy "jogos publico" on public.store_jogos for select to anon, authenticated
  using (status = 'publicado' or parceiro_id = auth.uid() or public.eh_admin());
drop policy if exists "jogos parceiro cria" on public.store_jogos;
create policy "jogos parceiro cria" on public.store_jogos for insert to authenticated
  with check ((parceiro_id = auth.uid() and public.store_eh_parceiro()) or public.eh_admin());
drop policy if exists "jogos parceiro edita" on public.store_jogos;
create policy "jogos parceiro edita" on public.store_jogos for update to authenticated
  using ((parceiro_id = auth.uid() and public.store_eh_parceiro()) or public.eh_admin())
  with check ((parceiro_id = auth.uid() and public.store_eh_parceiro()) or public.eh_admin());
drop policy if exists "jogos admin apaga" on public.store_jogos;
create policy "jogos admin apaga" on public.store_jogos for delete to authenticated
  using (public.eh_admin());

drop policy if exists "desejos do dono" on public.store_desejos;
create policy "desejos do dono" on public.store_desejos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "eventos insere" on public.store_eventos;
create policy "eventos insere" on public.store_eventos for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
drop policy if exists "eventos admin le" on public.store_eventos;
create policy "eventos admin le" on public.store_eventos for select to authenticated
  using (public.eh_admin());

drop policy if exists "pedidos le" on public.store_pedidos;
create policy "pedidos le" on public.store_pedidos for select to authenticated
  using (public.eh_admin() or (parceiro_id = auth.uid() and public.store_eh_parceiro()) or user_id = auth.uid());

-- ── Resumo para os painéis ──────────────────────────────────────
-- p_parceiro nulo = loja inteira (só admin). Com parceiro: admin ou o próprio parceiro.
create or replace function public.store_resumo(p_parceiro uuid default null, p_dias int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 365)));
  slugs text[];
begin
  if p_parceiro is null then
    if not public.eh_admin() then raise exception 'sem acesso'; end if;
  elsif not (public.eh_admin() or (p_parceiro = auth.uid() and public.store_eh_parceiro())) then
    raise exception 'sem acesso';
  end if;

  if p_parceiro is not null then
    select coalesce(array_agg(slug), '{}') into slugs from public.store_jogos where parceiro_id = p_parceiro;
  end if;

  return jsonb_build_object(
    'por_jogo', coalesce((
      select jsonb_agg(x order by x->>'jogo_slug') from (
        select jsonb_build_object(
          'jogo_slug', e.jogo_slug,
          'visitas',   count(*) filter (where e.evento = 'visita'),
          'visitantes', count(distinct e.visitante) filter (where e.evento = 'visita'),
          'trailer',   count(*) filter (where e.evento = 'trailer'),
          'desejos',   count(*) filter (where e.evento = 'desejo_add'),
          'comprar',   count(*) filter (where e.evento = 'comprar'),
          'jogar',     count(*) filter (where e.evento = 'jogar')
        ) x
        from public.store_eventos e
        where e.criado_em >= desde and e.jogo_slug is not null
          and (p_parceiro is null or e.jogo_slug = any(slugs))
        group by e.jogo_slug) t), '[]'::jsonb),
    'por_dia', coalesce((
      select jsonb_agg(jsonb_build_object('dia', d, 'visitas', v, 'cliques', c) order by d) from (
        select (criado_em at time zone 'America/Sao_Paulo')::date d,
               count(*) filter (where evento in ('visita', 'vitrine')) v,
               count(*) filter (where evento in ('comprar', 'jogar', 'trailer', 'desejo_add')) c
        from public.store_eventos
        where criado_em >= desde and (p_parceiro is null or jogo_slug = any(slugs))
        group by 1) y), '[]'::jsonb),
    'vendas', coalesce((
      select jsonb_build_object(
        'pedidos', count(*) filter (where status = 'pago'),
        'reembolsos', count(*) filter (where status <> 'pago'),
        'bruto', coalesce(sum(bruto_centavos) filter (where status = 'pago'), 0),
        'ldi', coalesce(sum(ldi_centavos) filter (where status = 'pago'), 0),
        'parceiro', coalesce(sum(parceiro_centavos) filter (where status = 'pago'), 0))
      from public.store_pedidos
      where criado_em >= desde and (p_parceiro is null or parceiro_id = p_parceiro)), '{}'::jsonb)
  );
end $$;

-- Convite VIP: o admin transforma uma conta existente (pelo e-mail) em parceira.
create or replace function public.store_convidar_parceiro(p_email text, p_estudio text, p_slug text, p_comissao int default 10)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.eh_admin() then raise exception 'sem acesso'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then raise exception 'conta não encontrada: a pessoa precisa se cadastrar no site antes'; end if;
  insert into public.store_parceiros (user_id, estudio, slug, contato, comissao_ldi, convidado_por)
  values (uid, trim(p_estudio), p_slug, trim(p_email), coalesce(p_comissao, 10), auth.uid())
  on conflict (user_id) do update set status = 'ativo', estudio = excluded.estudio, slug = excluded.slug,
    comissao_ldi = excluded.comissao_ldi;
  return uid;
end $$;

revoke all on function public.store_resumo(uuid, int) from public, anon;
grant execute on function public.store_resumo(uuid, int) to authenticated;
revoke all on function public.store_convidar_parceiro(text, text, text, int) from public, anon;
grant execute on function public.store_convidar_parceiro(text, text, text, int) to authenticated;
grant execute on function public.store_eh_parceiro() to anon, authenticated;
