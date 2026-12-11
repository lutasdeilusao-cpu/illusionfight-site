create table public.tama2_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  revision integer not null check (revision > 0),
  schema_version smallint not null check (schema_version > 0),
  updated_at timestamptz not null default now(),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  request_id uuid not null,
  primary key (user_id, slot)
);

alter table public.tama2_saves enable row level security;
create policy tama2_saves_read_own on public.tama2_saves
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.tama2_saves from public, anon, authenticated;
grant select (user_id, slot, revision, schema_version, updated_at, state)
  on public.tama2_saves to authenticated;

-- Revisão 0 cria um slot vazio. Uma revisão existente só pode avançar se
-- o cliente ainda estiver na mesma revisão. Repetir a última gravação com
-- o mesmo identificador confirma a operação sem incrementar de novo.
create function public.salvar_tama2(
  p_user_id uuid,
  p_slot smallint,
  p_revision integer,
  p_schema_version smallint,
  p_state jsonb,
  p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_save public.tama2_saves;
  v_status text;
begin
  if auth.uid() is null or auth.uid() is distinct from p_user_id then
    raise exception 'Conta inválida para gravar o save' using errcode = '42501';
  end if;

  if p_slot is null or p_slot not between 1 and 3
    or p_revision is null or p_revision < 0
    or p_schema_version is null or p_schema_version < 1
    or jsonb_typeof(p_state) is distinct from 'object'
    or p_request_id is null then
    raise exception 'Save inválido' using errcode = '22023';
  end if;

  if p_revision = 0 then
    insert into public.tama2_saves (user_id, slot, revision, schema_version, state, request_id)
      values (p_user_id, p_slot, 1, p_schema_version, p_state, p_request_id)
      on conflict (user_id, slot) do nothing
      returning * into v_save;
  else
    update public.tama2_saves
      set revision = revision + 1,
          schema_version = p_schema_version,
          updated_at = clock_timestamp(),
          state = p_state,
          request_id = p_request_id
      where user_id = p_user_id
        and slot = p_slot
        and revision = p_revision
        and schema_version <= p_schema_version
        and request_id <> p_request_id
      returning * into v_save;
  end if;

  if found then
    v_status := 'salvo';
  else
    select * into v_save
      from public.tama2_saves
      where user_id = p_user_id and slot = p_slot;
    if found and v_save.request_id = p_request_id
      and v_save.revision = p_revision + 1
      and v_save.schema_version = p_schema_version
      and v_save.state = p_state then
      v_status := 'salvo';
    else
      v_status := 'conflito';
    end if;
  end if;

  return jsonb_build_object(
    'status', v_status,
    'save', case when v_save.user_id is not null then to_jsonb(v_save) - 'request_id' - 'user_id' end
  );
end;
$$;

revoke all on function public.salvar_tama2(uuid, smallint, integer, smallint, jsonb, uuid)
  from public, anon, authenticated;
grant execute on function public.salvar_tama2(uuid, smallint, integer, smallint, jsonb, uuid)
  to authenticated;
notify pgrst, 'reload schema';
