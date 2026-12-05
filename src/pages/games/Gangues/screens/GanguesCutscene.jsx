import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import somPop from '../assets/sons/balao-pop.mp3'
import somLinha from '../assets/sons/trinca-corrente.mp3'
import somImpacto from '../assets/sons/saves-impact.mp3'
import somTrovao from '../assets/sons/cut-trovao.mp3'
import somVento from '../assets/sons/cut-vento.mp3'
import './GanguesCutsceneFinal.css'
import './GanguesCutscene.css'

// Motor de cutscene em camadas (docs/Games/Gangues/CUTSCENES_PLANO.md, parte 2):
// quadrinho de verdade — página, painéis com corte diagonal, balões — mas cada
// painel é uma pilha: fundo + personagens/objetos transparentes + efeito + falas.
// O roteiro é dado (data/cutscenes/<id>.js); cada toque mostra o próximo passo.
// Mesma classe raiz `.gang-cut` da cutscene final: o bot do QA já sabe assistir.
const ARTE = import.meta.glob('../assets/arte/cutscenes/*/*.webp', { eager: true, import: 'default' })
const UI = import.meta.glob('../assets/arte/final/*.webp', { eager: true, import: 'default' })
const ui = id => UI[`../assets/arte/final/${id}.webp`]
const SONS = { pop: somPop, linha: somLinha, impacto: somImpacto, trovao: somTrovao, vento: somVento }
const tocar = (id, volume = 0.8) => { const url = SONS[id]; if (!url) return; try { const a = new Audio(url); a.volume = volume; a.play().catch(() => {}) } catch { /* sem áudio */ } }

const BALAO = { retalho: 'roxo', morador: 'ambar', veio: 'ambar' }
const arteBalao = f => f.quem === 'legenda' ? ui('legenda')
  : (f.cauda === 'cima' && ui(`balao-${BALAO[f.quem]}-cima`)) || ui(`balao-${BALAO[f.quem]}-baixo`)

// Entradas de camada: só transform/opacity (leve no celular).
const ENTRADA = {
  sobe: { initial: { opacity: 0, y: '18%' }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: [0.2, 1.3, 0.4, 1] } },
  dir: { initial: { opacity: 0, x: '30%' }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.6, ease: [0.2, 1.2, 0.4, 1] } },
  esq: { initial: { opacity: 0, x: '-30%' }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.6, ease: [0.2, 1.2, 0.4, 1] } },
  surge: { initial: { opacity: 0, scale: 1.4, filter: 'brightness(4)' }, animate: { opacity: 1, scale: 1, filter: 'brightness(1)' }, transition: { duration: 0.9, ease: 'easeOut' } },
  costura: { initial: { clipPath: 'inset(0 100% 0 0)', opacity: 1 }, animate: { clipPath: 'inset(0 0% 0 0)', opacity: 1 }, transition: { duration: 0.55, ease: 'easeInOut' } },
}

// Passos de uma página: cada painel entra, depois cada passo dele.
const passosDa = pagina => pagina.paineis.flatMap((p, i) => [{ painel: i, n: 0 }, ...(p.passos || []).map((_, k) => ({ painel: i, n: k + 1 }))])

function Camada({ c, arte }) {
  const e = ENTRADA[c.entra] || ENTRADA.sobe
  return (
    <motion.img className="gang-cena__camada" src={arte(c.arte)} alt="" draggable="false"
      style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, rotate: c.rot || 0 }}
      initial={e.initial} animate={e.animate} transition={e.transition} />
  )
}

export default function GanguesCutscene({ roteiro, texto, onFim }) {
  const [pag, setPag] = useState(0)
  const [passo, setPasso] = useState(0)
  const [clarao, setClarao] = useState(0)
  const paginas = roteiro.paginas
  const passos = useMemo(() => passosDa(paginas[pag]), [paginas, pag])
  const atual = passos[passo]
  const arte = id => ARTE[`../assets/arte/cutscenes/${roteiro.pasta}/${id}.webp`]

  const avancar = () => {
    if (amb.current?.paused) amb.current.play().catch(() => {})
    if (passo < passos.length - 1) return setPasso(passo + 1)
    if (pag < paginas.length - 1) { setPag(pag + 1); setPasso(0); return }
    onFim()
  }

  // Ambiente em laço baixinho (vento/música) enquanto a cena roda.
  const amb = useRef(null)
  useEffect(() => {
    const url = SONS[roteiro.ambiente]; if (!url) return
    const a = new Audio(url); a.loop = true; a.volume = 0.35; amb.current = a
    a.play().catch(() => {})
    return () => { a.pause(); amb.current = null }
  }, [roteiro.ambiente])

  // Som do passo que acabou de entrar.
  useEffect(() => {
    if (!atual.n) return
    const s = paginas[pag].paineis[atual.painel].passos[atual.n - 1]
    if (s.tipo === 'fala') tocar('pop', 0.5)
    if (s.sfx) tocar(s.sfx)
    if (s.som) tocar(s.som, s.som === 'trovao' ? 0.9 : 0.7)
    if (s.clarao) setClarao(c => c + 1)
  }, [pag, atual, paginas])

  useEffect(() => {
    const onKey = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); avancar() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pagina = paginas[pag]
  return (
    <main className="gang-cut gang-cena" onClick={avancar}>
      <AnimatePresence mode="wait">
        <motion.section key={pag} className={`gang-cut__pagina${clarao ? ' gang-cut__pagina--treme' : ''}`}
          initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
          {pagina.paineis.map((p, i) => {
            if (i > atual.painel) return null
            const feitos = i < atual.painel ? (p.passos || []).length : atual.n
            const [x, y, w, h] = p.rect
            const e = ENTRADA[p.entra]
            return (
              <motion.figure key={i} className="gang-cut__painel gang-cena__painel" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                initial={e ? e.initial : { opacity: 0, scale: 1.06 }} animate={e ? e.animate : { opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
                <div className="gang-cut__recorte" style={{ clipPath: p.clip, background: p.fundo?.cor }}>
                  {p.fundo?.arte && (
                    <motion.img className={`gang-cena__fundo${p.fundo.escurece ? ' gang-cena__fundo--escuro' : ''}`} src={arte(p.fundo.arte)} alt="" draggable="false"
                      style={{ objectPosition: p.fundo.pos }}
                      initial={{ scale: p.fundo.zoom ? 1.12 : 1 }} animate={{ scale: 1 }} transition={{ duration: 12, ease: 'easeOut' }} />
                  )}
                  {(p.camadas || []).map((c, k) => <Camada key={`c${k}`} c={c} arte={arte} />)}
                  {(p.passos || []).slice(0, feitos).map((s, k) => s.tipo === 'camada' && <Camada key={s.id || `s${k}`} c={s} arte={arte} />)}
                </div>
                {(p.passos || []).slice(0, feitos).map((s, k) => {
                  if (s.tipo === 'som') return (
                    <motion.img key={`som${k}`} className="gang-cut__som" src={arte(s.arte)} alt={texto('shhk')} draggable="false" style={s.estilo}
                      initial={{ opacity: 0, scale: 1.8, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }} />
                  )
                  if (s.tipo !== 'fala') return null
                  return (
                    <motion.p key={s.chave} className={`gang-cut__fala gang-cut__fala--${s.quem}${s.pos ? ` gang-cut__fala--${s.pos}` : ''}`} style={s.estilo}
                      initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
                      <img className="gang-cut__balao" src={arteBalao(s)} alt="" draggable="false" />
                      <span>{texto(s.chave)}</span>
                    </motion.p>
                  )
                })}
              </motion.figure>
            )
          })}
          <AnimatePresence>
            {clarao > 0 && (
              <motion.div key={`clarao${clarao}`} className="gang-cut__clarao gang-cena__clarao" initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.9, 0.1, 0.7, 0] }} transition={{ duration: 0.9, times: [0, 0.1, 0.3, 0.42, 1] }} />
            )}
          </AnimatePresence>
        </motion.section>
      </AnimatePresence>
      <footer className="gang-cut__rodape" onClick={e => e.stopPropagation()}>
        <span className="gang-cut__dica">{texto('tocar')}</span>
        <button type="button" className="gang-cut__pular" onClick={onFim}>{texto('pular')}</button>
      </footer>
    </main>
  )
}
