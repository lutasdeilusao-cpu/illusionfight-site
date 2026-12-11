/**
 * LAUNCH — Datas de lançamento centralizadas
 *
 * Todas as datas de lançamento do site concentradas aqui.
 * Usar: import { LAUNCH_DATE } from '../config/launch'
 *
 * Última atualização: 2026-08-26
 */

/**
 * Data de lançamento oficial do site; null enquanto não há data marcada.
 * Sem data, as liberações futuras dos índices editoriais e do calendário
 * (season-one-schedule.js, radio-nina.config.json) ficam 80 anos à frente,
 * com a ordem e o ritmo dos ciclos intactos: ao marcar a data, desloca-se tudo de volta.
 */
export const LAUNCH_DATE = null

/** Ano previsto do lançamento, mostrado enquanto LAUNCH_DATE é null */
export const LAUNCH_ANO = 2027

/**
 * Data de liberação que ainda é só a reserva "80 anos à frente" (ano 2090+):
 * NUNCA mostrar o dia na tela; mostrar "no lançamento, em 2027" (LAUNCH_ANO).
 * Antes a página de músicas dizia "libera em 15/01/2107" (QA-05, 10/12/2026).
 */
export const ANO_RESERVA = 2090
export const semDataMarcada = iso => Number(String(iso || '').slice(0, 4)) >= ANO_RESERVA

/** E-mails de administradores que sempre têm acesso completo */
const LISTA_ADMIN = ['isaiasgamedev@gmail.com', 'gramikgames@gmail.com']

// "Ver como": a conta admin pode navegar como conta grátis sem deslogar (escolha guardada no navegador).
export const VER_COMO_CHAVE = 'ldi-ver-como'
export function verComoUsuario() {
  try { return localStorage.getItem(VER_COMO_CHAVE) === 'usuario' } catch { return false }
}
/** Admin de verdade, ignorando o "ver como" (painel, botão de troca, analytics). */
export const ehAdminReal = (email, perfil) => perfil?.is_admin === true || LISTA_ADMIN.includes(email || '')
/** Lista usada pelas telas: no modo "ver como usuário" não reconhece ninguém. */
export const ADMIN_EMAILS = { includes: email => !verComoUsuario() && LISTA_ADMIN.includes(email || '') }
/** Lista sem o "ver como": quem não deve contar visita nem perder acesso ao painel. */
export const ADMIN_EMAILS_REAIS = LISTA_ADMIN
