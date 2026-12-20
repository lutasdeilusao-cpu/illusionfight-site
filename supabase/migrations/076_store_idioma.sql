-- Guarda a escolha do remetente para a resposta da curadoria.
alter table public.store_submissoes
  add column if not exists idioma text not null default 'en'
  check (idioma in ('en', 'pt', 'es', 'fr', 'ja', 'ko', 'zh-Hans', 'zh-Hant'));
