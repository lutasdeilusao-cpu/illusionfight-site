# Marketing, SEO, redes sociais e LinkedIn

> Quando ler: após deploy (IndexNow), ao mexer no filtro anti-robô, ao postar em redes ou escrever qualquer coisa pública profissional (LinkedIn).
> Atualizado: 2026-12-07

## SEO e analytics
- **IndexNow:** chave `SiteLDI/public/ldi9f4e2a7c8b1d6053e8a4f2c9d7b1e604.txt` + `SiteLDI/scripts/indexnow-ping.cjs`. Rodar após deploy para pingar Bing/DuckDuckGo/Yandex.
- **Anti-robô:** `SiteLDI/src/lib/painelColeta.js` bloqueia bytespider, petalbot, gptbot, claudebot, baiduspider, sogou, 360spider, yisouspider etc. (não inflar o painel com bots).
- Concluído: títulos/descrições PT/ES/EN otimizados, Enforce HTTPS, 11 Shorts comentados com UTM, 199 legendas futuras de TikTok limpas.
- SEO do capítulo no HTML estático: `trechoLivre()` em `scripts/prerender-routes.js` (ver AGENTS.md).

## Redes sociais
- Foco: **YouTube Shorts e TikTok**. Instagram desativado/suspenso: não agendar nem gastar tempo.
- Comentador idempotente/verificável: `PRODUCAO_CONTEUDO/scripts/postagem/comentar_links_webtoon.py` (inventaria YouTube, TikTok e LinkedIn Page+Pessoal; comenta + fixa + recarrega conferindo; estado `~/.cache/ldi_comentarios.json`; `--seco` gera `agenda/COMENTARIOS_INVENTARIO.md`; anti-spam 1/3 min global e 1/10 min por rede).
- Agenda e regras de alternância: `SHORTS_E_VOZ.md`. Plano de marketing: `docs/Business/Marketing-MAP.md`.

## LinkedIn (regra inviolável, Isaias 07/12/2026)
- **NUNCA citar entregas, trabalho na rua, bike, delivery ou `mob_autor.png`** em post profissional. Por quê: o Isaias trabalha CLT home office como Desenvolvedor Full Stack (desde março/2026); nada público pode sugerir outra atividade durante o expediente.
- Narrativa oficial: criou *Lutas de Ilusão* aos 17 anos (hoje perto de 42); veterano com 50+ games lançados (God of War: Sons of Sparta, FNAF: Into the Pit, ports Nintendo/PlayStation/Xbox); migrou para Full Stack em março/2026 saindo do ciclo ship-and-drop, focado em front + back visando fintechs/big techs; constrói `illusionfight.com` no tempo livre (noites e fins de semana) como laboratório real de engenharia.
- Mídia: mínimo 3 prints reais do produto (mobile/desktop) por post, auditados visualmente (zero 404).
- Scripts: `PRODUCAO_CONTEUDO/scripts/linkedin/` (`agendar_linkedin.py`, `agendar_lote_linkedin.py`, `excluir_agendado_linkedin.py`). 30 posts pessoais (90 publicações intercaladas, rotação A/B).

- **Conta de games (09/12/2026):** o perfil da automação (Chrome 9222, Xvfb :99) agora está logado no LinkedIn pessoal ANTIGO de games (Isaias Leal, Unity/C#). Estado próprio `~/.cache/ldi_linkedin_games_agendados.json` (não misturar com `ldi_linkedin_pessoal_agendados.json`, que é da outra conta). Calendário dela: `linkedin_pessoal/CALENDARIO_CONTA_GAMES.csv` (= o de 90 posts +7 dias). Agendados: Lendas PT/EN/ES 09–11/12 18:00 (`LENDAS_3_IDIOMAS.csv`, vídeos `linkedin_grupos_lendas/video_if_legends_{pt,en,es}.mp4`) + 15 posts de 14/12 a 15/01. Próximo lote: `CSV=CALENDARIO_CONTA_GAMES.csv ESTADO=~/.cache/ldi_linkedin_games_agendados.json DESDE=2027-01-16 ATE=… INTERVALO=300 nice -n 19 node agendar_linkedin_pessoal.mjs`.

## LLM local (delegação)
- Qwen via PolyStrata em `http://127.0.0.1:8080` (UD-IQ2_XS ~38 tok/s para código/lotes; UD-Q3_K_XL ~24 tok/s para PT-BR/comédia/Webtoon). Antes de delegar, ler `DOCS/IA/QWEN4_LOCAL_GUIA_AGENTES.md`.
