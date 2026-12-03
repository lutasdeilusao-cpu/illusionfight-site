/* ══════════════════════════════════════════════════════════════
   CLUBE DA LUTA — regras (módulo independente, pasta clube/)
   A roda clandestina onde o endividado quita a dívida no braço: gauntlet
   de 3 rondas, sem AP e sem XP. Tudo que é número/regra do Clube mora
   aqui; o estado mora em ./ganguesClubeSlice.js e as telas em
   ./GanguesClube*.jsx. O resto do jogo só conhece o Clube por esses
   pontos de entrada:
   • a cena chama store.prepararEntradaClube() (oferecido pelo agiota)
   • o GanguesRoute monta o bando com gerarBandoClube()
   • o hook de vitória entrega o resultado da luta pra store.fecharRondaClube()
   A dívida em si é da agiotagem (storyProgress.__birosca, ver
   store/slices/ganguesBiroscaSlice.js) — o Clube só mexe nela.
   ══════════════════════════════════════════════════════════════ */
import { escalarInimigo, numerarRepetidos, pontosDoChefe } from '../data/ganguesEncontros.js'
import { fichaMaisForte } from '../data/cenas/cenaHelpers.js'

// Reputação mínima pra entrar "por vontade própria" (sem dívida). Quem já
// deve nunca é barrado — o Clube é a rota de escape dele (sem soft-lock).
export const GANGUES_REP_GATE_CLUBE = 40

export const GANGUES_CLUBE_RONDAS_TOTAL = 3
// Entrada: o agiota já te cura adiantado e fia 15× o preço do descanso.
export const GANGUES_CLUBE_ENTRADA_MULT = 15
// Prêmio da vitória: ver clubePremioDe (data/ganguesLoadout.js), por bairro.
// Venceu a ronda final: ganha o Chip Ígneo (item 22).
export const GANGUES_CLUBE_ITEM_PREMIO = 22

/** Pool do Clube — brigões de galpão (vapores e cobradores mais casca-grossa). */
const GANGUES_CLUBE_POOL = [1211, 1212, 1213, 1219, 1311, 1312, 1411, 1412]

// Gauntlet: 1 corpo → 2 → 3. Cada corpo é medido pela ficha do lutador mais
// forte da tropa (puxado em qualquer nível: nem muro pra quem chega fraco,
// nem passeio pra quem chega forte), com teto na ficha do chefe do bairro.
const GANGUES_CLUBE_RONDAS = {
  1: { qtd: 1, abaixo: 2 },
  2: { qtd: 2, abaixo: 4 },
  3: { qtd: 3, abaixo: 3 },
}

export function gerarBandoClube({ enemiesData, ronda = GANGUES_CLUBE_RONDAS_TOTAL, territorioId = 'pista', playerTeam = [], modo }) {
  if (!enemiesData?.length) return null
  const cfg = GANGUES_CLUBE_RONDAS[ronda] || GANGUES_CLUBE_RONDAS[GANGUES_CLUBE_RONDAS_TOTAL]
  const porCorpo = Math.max(2, Math.min(fichaMaisForte(playerTeam) - cfg.abaixo, pontosDoChefe(territorioId, modo, enemiesData)))
  const partes = Array(cfg.qtd).fill(porCorpo)
  const bag = []
  const sortear = () => {
    if (!bag.length) bag.push(...GANGUES_CLUBE_POOL)
    return bag.splice(Math.floor(Math.random() * bag.length), 1)[0]
  }
  const bando = partes.map(pontos => {
    const id = sortear()
    const molde = enemiesData.find(e => e.id === id)
    return molde ? escalarInimigo(molde, pontos) : null
  }).filter(Boolean)
  if (!bando.length) return null
  numerarRepetidos(bando)
  return bando
}
