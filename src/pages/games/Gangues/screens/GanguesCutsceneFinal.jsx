import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import musicaFinal from '../assets/sons/pior-de-mim.mp3'
import somLinha from '../assets/sons/trinca-corrente.mp3'
import somImpacto from '../assets/sons/saves-impact.mp3'
import somPop from '../assets/sons/balao-pop.mp3'
import somTrovao from '../assets/sons/cut-trovao.mp3'
import somVento from '../assets/sons/cut-vento.mp3'
import './GanguesCutsceneFinal.css'

// Cutscene do fim da campanha: quadrinho que se monta na tela. Cada página
// tem um molde (onde cada painel fica e o corte diagonal entre eles); cada
// toque mostra o próximo passo — um painel entrando ou uma fala aparecendo.
// A arte é sem texto: balão, legenda e som vêm do i18n
// (games.gangues.story.cutscene.<chave>).
const ARTE = import.meta.glob('../assets/arte/final/*.webp', { eager: true, import: 'default' })
const LOGO_JOGO = import.meta.glob('../assets/logos/logo-*.png', { eager: true, import: 'default' })
const LOGO_LDI = import.meta.glob('../../../../assets/images/logos/logo-completa-*.png', { eager: true, import: 'default' })
const arte = id => ARTE[`../assets/arte/final/${id}.webp`]
// Onomatopeia é arte (uma por idioma): o texto do i18n é a palavra, e a arte
// tem o nome dela (som-trec.webp, som-snap.webp...).
// Balão de cada voz: a cauda aponta pra baixo quando o balão está no alto do
// painel e pra cima quando está embaixo; no lado direito a arte é espelhada.
const BALAO = { retalho: 'roxo', morador: 'ambar', veio: 'ambar' }
const arteBalao = f => {
  if (f.quem.startsWith('legenda')) return arte('legenda')
  const cor = BALAO[f.quem]
  return (f.pos.startsWith('baixo') && arte(`balao-${cor}-cima`)) || arte(`balao-${cor}-baixo`)
}
// Som de cada momento (toca quando a fala/onomatopeia aparece).
const SFX = { p03_som: somLinha, p04_som: somImpacto }
const tocar = (url, volume = 0.8) => { try { const a = new Audio(url); a.volume = volume; a.play().catch(() => {}) } catch { /* sem áudio */ } }
const arteSom = palavra => arte(`som-${String(palavra).toLowerCase()}`)

// quem: cor do balão. pos: canto do painel onde o balão fica.
const PAGINAS = [
  { molde: 'a', paineis: [
    { id: 'p01', falas: [{ quem: 'retalho', chave: 'p01', pos: 'alto-esq' }] },
    { id: 'p02', falas: [{ quem: 'retalho', chave: 'p02', pos: 'baixo-esq' }] },
    { id: 'p03', falas: [{ quem: 'som', chave: 'p03_som', pos: 'alto-dir' }, { quem: 'retalho', chave: 'p03', pos: 'baixo-dir' }] },
  ] },
  { molde: 'b', paineis: [
    { id: 'p04', efeito: 'tempestade', falas: [{ quem: 'som', chave: 'p04_som', pos: 'alto-esq' }] },
    { id: 'p05', falas: [{ quem: 'retalho', chave: 'p05', pos: 'baixo-esq' }] },
  ] },
  { molde: 'd', paineis: [
    { id: 'p06', efeito: 'chuva', falas: [{ quem: 'morador', chave: 'p06', pos: 'alto-esq' }] },
    { id: 'p07', falas: [{ quem: 'legenda', chave: 'p07a', pos: 'alto-esq' }, { quem: 'legenda', chave: 'p07b', pos: 'baixo-dir' }] },
  ] },
  { molde: 'c', paineis: [
    { id: 'p08', falas: [{ quem: 'legenda', chave: 'p08', pos: 'alto-esq' }] },
    { id: 'p09', falas: [{ quem: 'legenda', chave: 'p09', pos: 'alto-dir' }] },
  ] },
  // o Nego Véio conta o resto pra molecada: a profecia, sem nome nenhum
  { molde: 'a', paineis: [
    { id: 'p12', falas: [{ quem: 'veio', chave: 'p12', pos: 'alto-dir' }] },
    { id: 'p10', falas: [{ quem: 'veio', chave: 'p10', pos: 'alto-esq' }] },
    { id: 'p11', falas: [{ quem: 'veio', chave: 'p11', pos: 'alto-dir' }] },
  ] },
]

// Tempestade de retalhos: quando o painel entra, relâmpago (clarão + tremida)
// e os retalhos do sobretudo voam pela tela inteira, de baixo pro céu.
const RETALHOS = [1, 2, 3, 4].map(n => arte(`retalho-${n}`)).filter(Boolean)
// voo determinístico (mesma coreografia sempre): metade sobe com o vento,
// metade cai como chuva; na página do beco só cai.
const voo = (i, sobe) => ({
  arte: i % 4, sobe,
  x0: sobe ? 25 + ((i * 37) % 50) : ((i * 29) % 110) - 5,
  x1: sobe ? ((i * 53) % 120) - 10 : ((i * 29) % 110) - 5 + ((i % 3) - 1) * 18,
  atraso: (i % 11) * 0.28, dur: (sobe ? 3 : 4.2) + (i % 5) * 0.45,
  giro: (i % 2 ? 1 : -1) * (200 + (i % 4) * 110), escala: 0.35 + (i % 4) * 0.2,
})
const VOOS = {
  tempestade: Array.from({ length: 34 }, (_, i) => voo(i, i % 2 === 0)),
  chuva: Array.from({ length: 22 }, (_, i) => voo(i, false)),
}
function Tempestade({ modo }) {
  return (
    <div className="gang-cut__tempestade" aria-hidden="true">
      {modo === 'tempestade' && (
        <motion.div className="gang-cut__clarao" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0.1, 0.7, 0] }} transition={{ duration: 0.9, times: [0, 0.1, 0.3, 0.42, 1] }} />
      )}
      {RETALHOS.length > 0 && VOOS[modo].map((v, i) => (
        <motion.img key={`${modo}-${i}`} className="gang-cut__retalho" src={RETALHOS[v.arte % RETALHOS.length]} alt="" draggable="false"
          initial={{ left: `${v.x0}%`, top: v.sobe ? '100%' : '-18%', opacity: 0, rotate: 0, scale: v.escala }}
          animate={{ left: `${v.x1}%`, top: v.sobe ? '-20%' : '105%', opacity: [0, 1, 1, 0], rotate: v.giro }}
          transition={{ duration: v.dur, delay: 0.15 + v.atraso, ease: v.sobe ? 'easeOut' : 'linear', repeat: Infinity, repeatDelay: 0.4 }} />
      ))}
    </div>
  )
}

// Passos de uma página: entra o painel, depois cada fala dele.
const passosDa = pagina => pagina.paineis.flatMap((p, i) => [{ painel: i, falas: 0 }, ...p.falas.map((_, f) => ({ painel: i, falas: f + 1 }))])

export default function GanguesCutsceneFinal({ t, onFim }) {
  const [pag, setPag] = useState(0)
  const [passo, setPasso] = useState(0)
  const [fim, setFim] = useState(false)
  const [fimPronto, setFimPronto] = useState(false)   // toque só fecha depois das logos entrarem
  const { locale } = useLanguage()
  const lang = ['pt', 'en', 'es'].includes(locale) ? locale : 'pt'
  const passos = useMemo(() => passosDa(PAGINAS[pag]), [pag])
  const atual = passos[passo]
  const fala = chave => t(`games.gangues.story.cutscene.${chave}`)

  const avancar = () => {
    // navegador que barrou o som sem toque: o primeiro toque liga a trilha
    if (musica.current?.paused && !fim) musica.current.play().catch(() => {})
    if (passo < passos.length - 1) return setPasso(passo + 1)
    if (pag < PAGINAS.length - 1) { setPag(pag + 1); setPasso(0); return }
    if (!fim) return setFim(true)
    if (fimPronto) onFim()
  }

  // Trilha: "Pior de mim" toca do começo da cutscene e some devagar no fim.
  const musica = useRef(null)
  useEffect(() => {
    const a = new Audio(musicaFinal); a.volume = 0.55; musica.current = a
    a.play().catch(() => {})
    return () => { a.pause(); musica.current = null }
  }, [])
  useEffect(() => {
    if (!fim) return
    const id = setTimeout(() => setFimPronto(true), 6000)
    return () => clearTimeout(id)
  }, [fim])
  useEffect(() => {
    if (!fim || !musica.current) return
    const a = musica.current
    const id = setInterval(() => { a.volume = Math.max(0, a.volume - 0.02); if (a.volume <= 0) clearInterval(id) }, 250)
    return () => clearInterval(id)
  }, [fim])
  const painelAtual = PAGINAS[pag].paineis[atual.painel]
  // efeito que está valendo: o do painel com efeito que já entrou nesta página
  const efeito = PAGINAS[pag].paineis.slice(0, atual.painel + 1).map(p => p.efeito).filter(Boolean).pop()
  const tempestade = efeito === 'tempestade'
  useEffect(() => {
    if (painelAtual.efeito === 'tempestade' && atual.falas === 0) { tocar(somTrovao, 0.9); tocar(somVento, 0.6) }
  }, [painelAtual, atual.falas])

  // efeito sonoro quando entra uma fala: onomatopeia tem o som dela, o resto faz pop
  useEffect(() => {
    const p = PAGINAS[pag].paineis[atual.painel]
    const f = atual.falas > 0 && p.falas[atual.falas - 1]
    if (f && SFX[f.chave]) tocar(SFX[f.chave])
    else if (f) tocar(somPop, 0.5)   // balão e legenda: pop ao aparecer
  }, [pag, atual])

  // Enter/Espaço também avançam (controle e teclado).
  useEffect(() => {
    const onKey = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); avancar() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pagina = PAGINAS[pag]
  return (
    <main className="gang-cut" onClick={avancar}>
      {/* fim da temporada: a página some no escuro e as logos entram grandes */}
      <AnimatePresence>
        {fim && (
          <motion.div key="fim" className="gang-cut__fim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }}>
            <motion.img className="gang-cut__fim-bg" src={arte('fim-bg')} alt="" draggable="false"
              initial={{ opacity: 0, scale: 1.18 }} animate={{ opacity: 1, scale: 1 }} transition={{ opacity: { duration: 2.4 }, scale: { duration: 14, ease: 'easeOut' } }} />
            <div className="gang-cut__fim-veu" />
            <motion.img className="gang-cut__fim-jogo" src={LOGO_JOGO[`../assets/logos/logo-${lang}.png`]} alt="LDI Gangues" draggable="false"
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.4, duration: 1.2, ease: 'easeOut' }} />
            <motion.p className="gang-cut__fim-texto" initial={{ opacity: 0, y: 12, letterSpacing: '0.6em' }} animate={{ opacity: 1, y: 0, letterSpacing: '0.18em' }} transition={{ delay: 2.6, duration: 1.4 }}>
              {fala('temporada')}
            </motion.p>
            <motion.img className="gang-cut__fim-ldi" src={LOGO_LDI[`../../../../assets/images/logos/logo-completa-${lang}.png`]} alt="Lutas de Ilusão" draggable="false"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4, duration: 1.4 }} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        <motion.section key={pag} className={`gang-cut__pagina gang-cut__pagina--${pagina.molde}${tempestade ? ' gang-cut__pagina--treme' : ''}`}
          initial={{ opacity: 0, x: 40 }} animate={{ opacity: fim ? 0 : 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
          {pagina.paineis.map((p, i) => i <= atual.painel && (
            <motion.figure key={p.id} className={`gang-cut__painel gang-cut__painel--${i + 1} gang-cut__painel--${p.id}`}
              initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
              <div className="gang-cut__recorte"><img src={arte(p.id)} alt="" draggable="false" /></div>
              {p.falas.map((f, k) => (i < atual.painel || k < atual.falas) && (
                f.quem === 'som' ? (
                  <motion.img key={f.chave} className={`gang-cut__som gang-cut__fala--${f.pos}`} src={arteSom(fala(f.chave))} alt={fala(f.chave)} draggable="false"
                    initial={{ opacity: 0, scale: 1.8, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }} />
                ) : (
                  <motion.p key={f.chave} className={`gang-cut__fala gang-cut__fala--${f.quem} gang-cut__fala--${f.pos} gang-cut__fala--${f.chave}`}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
                    <img className="gang-cut__balao" src={arteBalao(f)} alt="" draggable="false" />
                    <span>{fala(f.chave)}</span>
                  </motion.p>
                )
              ))}
            </motion.figure>
          ))}
        </motion.section>
      </AnimatePresence>
      {efeito && !fim && <Tempestade key={`${pag}-${efeito}`} modo={efeito} />}
      <footer className="gang-cut__rodape">
        <span className="gang-cut__dica">{fala('tocar')}</span>
        <button type="button" className="gang-cut__pular" onClick={e => { e.stopPropagation(); onFim() }}>{fala('pular')}</button>
      </footer>
    </main>
  )
}
