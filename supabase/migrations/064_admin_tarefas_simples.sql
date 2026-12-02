-- Tarefas do /admin: só texto + prints, sem prioridade, prazo, responsável ou revisor na tela.
-- Fluxo: a fazer → em progresso → em teste → feito. Feito há mais de 7 dias sai do quadro sozinho (arquivo, invisível).
-- Prints ficam no bucket privado "tarefas", que só admin lê e escreve.

alter table public.admin_tarefas add column if not exists prints text[] not null default '{}';
alter table public.admin_tarefa_eventos add column if not exists prints text[] not null default '{}';

insert into storage.buckets (id, name, public) values ('tarefas', 'tarefas', false)
on conflict (id) do nothing;

drop policy if exists "tarefas admin le" on storage.objects;
drop policy if exists "tarefas admin escreve" on storage.objects;
drop policy if exists "tarefas admin apaga" on storage.objects;
create policy "tarefas admin le" on storage.objects for select to authenticated
  using (bucket_id = 'tarefas' and public.eh_admin());
create policy "tarefas admin escreve" on storage.objects for insert to authenticated
  with check (bucket_id = 'tarefas' and public.eh_admin());
create policy "tarefas admin apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'tarefas' and public.eh_admin());

-- O quadro só mostra o que está vivo: não arquivada e, se feita, há no máximo 7 dias.
create or replace function public.admin_tarefas_listar()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.eh_admin() then raise exception 'sem acesso'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t) || jsonb_build_object(
             'comentarios', (select count(*) from public.admin_tarefa_eventos e where e.tarefa_id = t.id and e.tipo = 'comentario'))
           order by t.atualizado_em desc)
    from public.admin_tarefas t
    where not t.arquivada and (t.status <> 'feito' or t.feito_em > now() - interval '7 days')), '[]'::jsonb);
end $$;

-- Cria (sem id) ou atualiza (com id): título vem da primeira linha do texto quando não vier.
create or replace function public.admin_tarefa_salvar(p jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare novo_id bigint; st text := coalesce(p->>'status', 'fazer'); antigo text;
  txt text := coalesce(p->>'descricao', '');
  tit text := coalesce(nullif(trim(p->>'titulo'), ''), left(split_part(trim(coalesce(p->>'descricao', '')), E'\n', 1), 160));
  ps text[] := coalesce((select array_agg(v) from jsonb_array_elements_text(coalesce(p->'prints', '[]'::jsonb)) v), '{}');
begin
  if not public.eh_admin() then raise exception 'sem acesso'; end if;
  if coalesce(trim(tit), '') = '' then tit := 'Print sem texto'; end if;
  if (p->>'id') is null then
    insert into public.admin_tarefas (titulo, descricao, pedido_por, status, prioridade, prints, feito_em)
    values (left(tit, 160), left(txt, 8000), auth.uid(), st, 'normal', ps, case when st = 'feito' then now() end)
    returning id into novo_id;
    insert into public.admin_tarefa_eventos (tarefa_id, autor, tipo, para) values (novo_id, auth.uid(), 'status', st);
  else
    select status into antigo from public.admin_tarefas where id = (p->>'id')::bigint;
    update public.admin_tarefas set titulo = left(tit, 160), descricao = left(txt, 8000), prints = ps, status = st,
      feito_em = case when st = 'feito' then coalesce(feito_em, now()) end, atualizado_em = now()
    where id = (p->>'id')::bigint returning id into novo_id;
    if antigo is distinct from st then
      insert into public.admin_tarefa_eventos (tarefa_id, autor, tipo, de, para) values (novo_id, auth.uid(), 'status', antigo, st);
    end if;
  end if;
  return novo_id;
end $$;

-- Mover com texto e prints opcionais (ex.: "não corrigiu" volta pra a fazer com o porquê e o print novo).
create or replace function public.admin_tarefa_mover2(p_id bigint, p_status text, p_texto text default null, p_prints text[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare antigo text;
begin
  if not public.eh_admin() then raise exception 'sem acesso'; end if;
  if p_status not in ('fazer', 'progresso', 'teste', 'feito') then raise exception 'status invalido'; end if;
  select status into antigo from public.admin_tarefas where id = p_id;
  update public.admin_tarefas set status = p_status, arquivada = false, atualizado_em = now(),
    feito_em = case when p_status = 'feito' then coalesce(feito_em, now()) end
  where id = p_id;
  if antigo is distinct from p_status or coalesce(trim(p_texto), '') <> '' or cardinality(coalesce(p_prints, '{}')) > 0 then
    insert into public.admin_tarefa_eventos (tarefa_id, autor, tipo, de, para, texto, prints)
    values (p_id, auth.uid(), case when antigo is distinct from p_status then 'status' else 'comentario' end,
            case when antigo is distinct from p_status then antigo end, case when antigo is distinct from p_status then p_status end,
            nullif(trim(coalesce(p_texto, '')), ''), coalesce(p_prints, '{}'));
  end if;
end $$;

revoke all on function public.admin_tarefa_mover2(bigint, text, text, text[]) from public, anon;
grant execute on function public.admin_tarefa_mover2(bigint, text, text, text[]) to authenticated;
grant execute on function public.admin_tarefas_listar() to authenticated;
grant execute on function public.admin_tarefa_salvar(jsonb) to authenticated;
