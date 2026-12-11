// Textos dos empregos. O catálogo, pagamento, ranks e os textos de cada emprego vêm da Unity
// (tama.empregos.*, via dicionário do Tama em tamaIdioma.jsx). Aqui ficam só as chaves que a Unity
// escreve para controle de Switch (glifos A/B) e que o web reescreve para toque/mouse/teclado.
import { useCallback } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'

const COMUM = {
  pt: { desistir: 'Desistir', continuar: 'Continuar', encerrar: 'Encerrar turno', emBreve: 'Em breve', fechar: 'Fechar', jogoDoDia: 'Hoje' },
  en: { desistir: 'Give up', continuar: 'Keep going', encerrar: 'End shift', emBreve: 'Coming soon', fechar: 'Close', jogoDoDia: 'Today' },
  es: { desistir: 'Rendirse', continuar: 'Seguir', encerrar: 'Terminar turno', emBreve: 'Próximamente', fechar: 'Cerrar', jogoDoDia: 'Hoy' },
  ja: { desistir: 'やめる', continuar: 'つづける', encerrar: 'シフトを終える', emBreve: 'もうすぐ', fechar: '閉じる', jogoDoDia: '今日' },
  ko: { desistir: '포기', continuar: '계속', encerrar: '근무 종료', emBreve: '곧 공개', fechar: '닫기', jogoDoDia: '오늘' },
  'zh-Hans': { desistir: '放弃', continuar: '继续', encerrar: '结束班次', emBreve: '敬请期待', fechar: '关闭', jogoDoDia: '今天' },
  'zh-Hant': { desistir: '放棄', continuar: '繼續', encerrar: '結束班次', emBreve: '敬請期待', fechar: '關閉', jogoDoDia: '今天' },
}

const sub = (s, vars) => {
  if (!vars) return s
  let r = s
  for (const [k, v] of Object.entries(vars)) r = r.replace(new RegExp(`\\{\\{?${k}\\}?\\}`, 'g'), v)
  return r
}

/** Busca em um dicionário por idioma `{ pt:{..}, en:{..}, ... }` com fallback en -> pt -> chave. */
export function textoDe(dicionario, locale, chave, vars) {
  const d = dicionario[locale] || {}
  const s = d[chave] ?? dicionario.en?.[chave] ?? dicionario.pt?.[chave] ?? chave
  return sub(s, vars)
}

/**
 * t(chave, vars): dicionário do Tama (Unity). tc(chave): textos comuns do web. tw(chave, vars): textos do emprego
 * (cada emprego exporta `textos = { pt:{}, en:{}, ... }`; passe-o aqui).
 */
export function useEmpregosI18n(textosEmprego) {
  const { locale, t } = useLanguage()
  const tc = useCallback((k, v) => textoDe(COMUM, locale, k, v), [locale])
  const tw = useCallback((k, v) => (textosEmprego ? textoDe(textosEmprego, locale, k, v) : k), [locale, textosEmprego])
  return { t, tc, tw, locale }
}
