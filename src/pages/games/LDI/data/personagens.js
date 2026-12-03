// Cor de cada personagem que fala na história: a plaquinha do nome no balão
// sai na cor dele (quem fala aparece antes do que é dito). Chave = como o
// nome vem na marcação ([KAEDA] "…"). Quem não está aqui usa a cor neutra.
export const CORES = {
  NEOGUIDE: '#22e3f5',
  KAEDA: '#b46bff',
  DELEGADA: '#ffb547',
  STORMBYTE: '#ff5a6e',
  'SEU BYTE': '#5be38f',
  PATCH: '#ff4fd8',
  MESTRE: '#ff8a3d',
  ENGENHEIRO: '#e8e8e8',
  NULL_ENTITY: '#ff3d3d',
  VENDEDOR: '#c9a26b',
  COMERCIANTE: '#c9a26b',
  VERA: '#ff7aa8',
  DENTINHO: '#7fd4ff',
  MASCATE: '#e0b04a',
  PENHA: '#d98ad6',
  RAINHA: '#ffcf3d',
  CELESTE: '#f0a3ff',
  PORTEIRO: '#b0b8c4',
  VOZ: '#7ff0c8',
}
export const corDe = chave => CORES[chave] || '#9fb3c8'
