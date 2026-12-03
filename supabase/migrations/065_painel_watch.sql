-- 065 — Audiência do Watch e a última reação de cada visitante por vídeo.
create index if not exists painel_eventos_watch_idx
  on public.painel_eventos (criado_em)
  where tipo = 'evento' and nome in ('watch_play', 'watch_time');

create or replace function public.painel_watch(p_inicio timestamptz, p_fim timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  resultado jsonb;
begin
  if public.eh_admin() is distinct from true then
    raise exception 'sem acesso' using errcode = '42501';
  end if;

  with reproducao as (
    select
      'watch-' || encode(convert_to(dados->>'video_id', 'UTF8'), 'hex') as chave,
      max(dados->>'video_title') as titulo,
      coalesce(sum(repeticoes) filter (where nome = 'watch_play'), 0) as reproducoes,
      count(distinct sessoes.sessao) as sessoes,
      sum(
        case
          when nome = 'watch_time' and (dados->>'seconds') ~ '^[0-9]{1,2}$'
            then least((dados->>'seconds')::integer, 30)::bigint * repeticoes
          else 0
        end
      ) as segundos
    from public.painel_eventos sessoes
    where tipo = 'evento'
      and nome in ('watch_play', 'watch_time')
      and rota ~ '^(/(pt|es))?/watch/?$'
      and criado_em >= p_inicio and criado_em < p_fim
      and (dados->>'video_id') ~ '^[A-Za-z0-9_-]{11}$'
    group by 1
  ), reacoes as (
    select titulo as chave,
      count(*) filter (where reacao = 'lixo') as lixo,
      count(*) filter (where reacao = 'aceitavel') as aceitavel,
      count(*) filter (where reacao = 'gostei') as gostei,
      count(*) filter (where reacao = 'parabens') as parabens
    from public.webshard_reacoes
    where capitulo = 'video' and titulo ~ '^watch-[0-9a-f]{22}$'
      and atualizado_em >= p_inicio and atualizado_em < p_fim
    group by titulo
  )
  select coalesce(jsonb_agg(to_jsonb(v) order by v.segundos desc, v.reproducoes desc, v.chave), '[]'::jsonb)
    into resultado
  from (
    select coalesce(p.chave, r.chave) as chave, p.titulo,
      coalesce(p.reproducoes, 0) as reproducoes,
      coalesce(p.sessoes, 0) as sessoes,
      coalesce(p.segundos, 0) as segundos,
      coalesce(r.lixo, 0) as lixo,
      coalesce(r.aceitavel, 0) as aceitavel,
      coalesce(r.gostei, 0) as gostei,
      coalesce(r.parabens, 0) as parabens
    from reproducao p full join reacoes r using (chave)
  ) v;

  return resultado;
end;
$$;

revoke all on function public.painel_watch(timestamptz, timestamptz) from public, anon;
grant execute on function public.painel_watch(timestamptz, timestamptz) to authenticated;
