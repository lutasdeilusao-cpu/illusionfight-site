-- Migration 063: faltava policy de UPDATE em gangues_tutoriais_vistos.
-- O app grava com upsert (onConflict user_id,save_id,tutorial_id); quando a
-- linha já existe o Postgres faz UPDATE, e sem policy o RLS recusava
-- (42501 / 403 "row-level security policy (USING expression)").
-- Achado pelo bot de QA da Pista em 2026-11-27.

DROP POLICY IF EXISTS "Users can update own gangues tutoriais vistos" ON gangues_tutoriais_vistos;
CREATE POLICY "Users can update own gangues tutoriais vistos" ON gangues_tutoriais_vistos
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
