// Configuração de plataforma e utilitário de arte do Super Trunfo LDI.
// Alvos: 'web' (portal/celular) e 'switch' (Nintendo Switch).

const ENV_PLAT = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_ST_PLATAFORMA : null

export const PLATAFORMA = ENV_PLAT === 'switch' ? 'switch' : 'web'

export function isSwitch() {
  return PLATAFORMA === 'switch'
}

const ARTE_MODS = import.meta.glob('../arte/**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function urlArte(nome) {
  return ARTE_MODS[`../arte/${nome}.webp`] || null
}
