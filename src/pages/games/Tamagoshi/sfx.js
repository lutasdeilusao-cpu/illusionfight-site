/**
 * SFX — Fachada de efeitos sonoros e vozes do LDI Tama.
 * Usa clipes OGG reais com variação de pitch (0.95..1.05) e fallback sintético Web Audio.
 */
import { setTamaAudioConfig, tocarSfx, tocarVozPet } from './engine/tamaAudio'

export function setTamaSfxEnabled(flag) {
  setTamaAudioConfig({ soundEnabled: Boolean(flag) })
}

export const sfx = {
  // UI / Navegação
  navegar:      () => tocarSfx('navegar'),
  confirmar:    () => tocarSfx('confirmar'),
  voltar:       () => tocarSfx('voltar'),
  abrirPainel:  () => tocarSfx('abrirPainel'),
  fecharPainel: () => tocarSfx('fecharPainel'),
  alternar:     () => tocarSfx('alternar'),
  clique:       () => tocarSfx('clique'),
  erro:         () => tocarSfx('erro'),
  swipe:        () => tocarSfx('swipe'),
  notificacao:  () => tocarSfx('notificacao'),
  mensagem:     () => tocarSfx('mensagem'),

  // Jogo / Ações
  sucesso:         () => tocarSfx('sucesso'),
  conclusao:       () => tocarSfx('conclusao'),
  levelUp:         () => tocarSfx('levelUp'),
  evoluir:         () => tocarSfx('levelUp'),
  drag:            () => tocarSfx('drag'),
  drop:            () => tocarSfx('drop'),
  compra:          () => tocarSfx('compra'),
  passos:          () => tocarSfx('passos'),
  porta:           () => tocarSfx('porta'),
  comer:           () => tocarSfx('comer'),
  beber:           () => tocarSfx('beber'),
  banho:           () => tocarSfx('banho'),
  brincar:         () => tocarSfx('brincar'),
  dormir:          () => tocarSfx('dormir'),
  acordar:         () => tocarSfx('acordar'),
  carinho:         () => tocarSfx('carinho'),
  moeda:           () => tocarSfx('moeda'),
  itemNovo:        () => tocarSfx('itemNovo'),
  minigameInicio:  () => tocarSfx('minigameInicio'),
  minigameVitoria: () => tocarSfx('minigameVitoria'),
  minigameDerrota: () => tocarSfx('minigameDerrota'),
  contagem:        () => tocarSfx('contagem'),
  bauAbrir:        () => tocarSfx('bauAbrir'),
  cavar:           () => tocarSfx('cavar'),
  cheirar:         () => tocarSfx('cheirar'),
  coracaoPop:      () => tocarSfx('coracaoPop'),
  estouroBrilho:   () => tocarSfx('estouroBrilho'),
  foto:            () => tocarSfx('foto'),
  movelBalanca:    () => tocarSfx('movelBalanca'),
  poca:            () => tocarSfx('poca'),

  // Voz própria do pet por emoção (com fallback _generico)
  vozPet: (slug, emocao) => tocarVozPet(slug, emocao),
}
