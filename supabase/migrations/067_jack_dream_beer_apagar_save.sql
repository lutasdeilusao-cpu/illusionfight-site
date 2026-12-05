-- Jack Dream Beer: o jogador pode apagar o próprio save (começar do zero num slot)
drop policy if exists jack_dream_beer_delete_own on public.jack_dream_beer_saves;
create policy jack_dream_beer_delete_own on public.jack_dream_beer_saves
  for delete to authenticated using ((select auth.uid()) = user_id);

grant delete on public.jack_dream_beer_saves to authenticated;
notify pgrst, 'reload schema';
