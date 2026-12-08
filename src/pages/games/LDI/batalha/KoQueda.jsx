import tagKo from './sprites/tag-ko.webp'

// 2,2 s de queda (animação no CSS) + ~1,2 s caído antes do resultado, segurando o K.O.
export const QUEDA_MS = 3400
const KO6_ARQUIVOS = import.meta.glob('./sprites/ko6-*.webp', { eager: true, import: 'default' })
const KO_SLUGS = {
  1: 'saco', 9: 'bot', 11: 'vera', '8-2': 'nullentity-2', '8-3': 'nullentity-3',
  2: 'stormbyte', 3: 'lutadora', 4: 'stormbyte', 5: 'ghostpulse', 6: 'ironveil',
  7: 'sombradigital', 8: 'nullentity', 10: 'zelador', 12: 'gerente', 13: 'vigia',
  14: 'sentinela', 15: 'navalha', 16: 'patch', 17: 'prensa', 18: 'recuperador',
  19: 'droneronda', 20: 'pupilo', 21: 'brutamontes', 22: 'parceira', 23: 'rainha',
  24: 'icecabine', 25: 'palito', 26: 'agulha', 27: 'mascate', 28: 'fiscal',
  29: 'cobrador', 30: 'arremate', 31: 'valvula', 32: 'radiotres', 33: 'portadora',
  34: 'cortasinal',
}

function atlasKo(id, fase) {
  const slug = KO_SLUGS[fase > 1 ? `${id}-${fase}` : id]
  // Só a arte da própria fase: a queda do NULL fase 1 não serve pras fases 2/3 (outro corpo).
  // O atlas antigo de 3 quadros tem fundo cinza opaco: no palco vira um retângulo, então
  // sem ko6 a queda é a pose do próprio lutador caindo por CSS.
  const novo = KO6_ARQUIVOS[`./sprites/ko6-${slug}.webp`]
  return novo ? { src: novo, tipo: 'seis' } : { tipo: 'pose' }
}

export function precarregarQueda(id) {
  for (const fase of id === 8 ? [1, 2, 3] : [1]) {
    const { src } = atlasKo(id, fase)
    if (src) new Image().src = src
  }
}

export function RivalCaindo({ id, fase, pose, quadro }) {
  const { src, tipo } = atlasKo(id, fase)
  return <div className="lp-sprite lp-sprite--rival" data-queda={tipo} data-fase={fase > 1 ? fase : undefined}
    data-quadro={quadro} style={src ? { backgroundImage: `url("${src}")` } : pose} />
}

export function PlacaKo({ vitoria, legenda }) {
  return (
    <div className={`lp-anuncio ${vitoria ? 'lp-anuncio--queda' : 'lp-anuncio--ko-final'}`} aria-live="assertive">
      <div className="lp-anuncio__peca"><img src={tagKo} alt={legenda} /></div>
    </div>
  )
}

// ── Apresentação de entrada estilo KOF (Isaias, 08/12/2026) ──────────────────
// Depois da tela de VS do 1º round, durante "Round 1" + contagem, o rival faz a
// entrada no palco (atlas 3x2 de 6 quadros, transparente, olhando pra esquerda)
// e termina na guarda. Sem `intro6-<slug>.webp`, fica a pose normal.
const INTRO6_ARQUIVOS = import.meta.glob('./sprites/intro6-*.webp', { eager: true, import: 'default' })
export const ENTRADA_APOS_VS = 2400 // = ANUNCIO.vs do PistasLab
// Ordem KOF: primeiro o protagonista faz o gesto pro rival, depois o rival responde.
export const ENTRADA_MS = 2400
export const ENTRADA_TOTAL = 2 * ENTRADA_MS
const GESTOS = ['chama', 'aponta', 'punho']
// gesto do protagonista por rival (fixo por rival, pra cada encontro ter a sua cara)
const GESTO_DO_RIVAL = { 9: 'chama', 1: 'punho', 8: 'aponta', 11: 'chama', 2: 'aponta', 7: 'aponta' }

export function introJogador(id) {
  const g = GESTO_DO_RIVAL[id] || GESTOS[(Number(id) || 0) % GESTOS.length]
  return INTRO6_ARQUIVOS[`./sprites/intro6-protagonista-${g}.webp`] || null
}

// qual lado está se apresentando agora (ms depois de abrir o anúncio do round 1)
export function quemEntra(anuncio) {
  if (!anuncio?.vs) return null
  const t = performance.now() - anuncio.inicio - ENTRADA_APOS_VS
  if (t < 0 || t >= ENTRADA_TOTAL) return null
  return t < ENTRADA_MS ? 'jogador' : 'rival'
}

export function introDe(id, fase) {
  if (fase > 1) return null
  return INTRO6_ARQUIVOS[`./sprites/intro6-${KO_SLUGS[id]}.webp`] || null
}

export function precarregarEntrada(id) {
  for (const src of [introDe(id, 1), introJogador(id)]) if (src) new Image().src = src
}

export function RivalEntrando({ src }) {
  return <div className="lp-sprite lp-sprite--rival" data-entrada="seis" style={{ backgroundImage: `url("${src}")` }} />
}
