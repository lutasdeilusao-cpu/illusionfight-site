// Efeitos de jogo da LDI Store: "+10 XP" que sobe, conquista que entra com
// brilho, selo de nível na barra, estouro de partículas no coração e no
// carrinho, e a comemoração com confete na compra. Tudo leve (CSS + um canvas
// pequeno) e desligado para quem pede menos movimento no sistema.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { Ico } from './componentes'
import { ROTA_LOJA, compraSimulada } from './loja'
import { CUPONS, hojeDe, missoesDeHoje, nivelDe, useFeitos, useJogador } from './jogador'

const poucoMovimento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ── Selo de nível (anel de XP) na barra de cima ──
export function SeloNivel() {
  const { t } = useLanguage()
  const s = useJogador()
  const n = nivelDe(s.xp)
  const [pulso, setPulso] = useState(0)
  useFeitos(useCallback(() => setPulso(x => x + 1), []))
  return (
    <Link to={`${ROTA_LOJA}/conta`} className="ls-nivel" aria-label={t('store.jogador.selo', { nivel: n.nivel, xp: s.xp })}>
      <span key={pulso} className={`ls-nivel__anel${pulso ? ' is-pulso' : ''}`} style={{ '--p': `${n.pct}%` }}>
        <b>{n.nivel}</b>
      </span>
      <span className="ls-nivel__texto">
        <span>{t(`store.jogador.titulos.${n.titulo}`)}</span>
        <small>{s.xp} XP</small>
      </span>
    </Link>
  )
}

// ── Camada de avisos de jogo: XP, missão, conquista, nível ──
export function CamadaJogo() {
  const { t } = useLanguage()
  const [fila, setFila] = useState([])
  const n = useRef(0)
  useFeitos(useCallback((f) => {
    const id = ++n.current
    const cupom = compraSimulada() && CUPONS.find(c =>
      (f.tipo === 'conquista' && c.conquista === f.id) || (f.tipo === 'missao' && c.missao === f.id))
    setFila(x => [...x.slice(-3), { ...f, cupom, avisoId: id }])
    setTimeout(() => setFila(x => x.filter(i => i.avisoId !== id)), f.tipo === 'xp' ? 1800 : 4200)
  }, []))
  if (!fila.length) return null
  return (
    <div className="ls-camada" aria-live="polite">
      {fila.map(f => f.tipo === 'xp' ? (
        <span key={f.avisoId} className="ls-xp">+{f.xp} XP</span>
      ) : (
        <div key={f.avisoId} className={`ls-feito ls-feito--${f.tipo}`} role="status">
          <span className="ls-feito__ico"><Ico nome={f.tipo === 'nivel' ? 'mais' : f.ico} cheio={f.ico === 'coracao' || f.ico === 'play'} /></span>
          <span className="ls-feito__texto">
            <small>{t(`store.jogador.feito.${f.tipo}`)}</small>
            <b>{f.tipo === 'nivel' ? t('store.jogador.nivel_n', { nivel: f.nivel }) : f.tipo === 'missao' ? t(`store.jogador.missoes.${f.id}.nome`) : t(`store.jogador.conquistas.${f.id}.nome`)}</b>
            {f.cupom && <small>{t('store.cupons.ganhou', { nome: t(`store.cupons.${f.cupom.id}`) })}</small>}
          </span>
          {f.xp ? <span className="ls-feito__xp">+{f.xp} XP</span> : null}
          <span className="ls-feito__brilho" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}

// ── Estouro de partículas (coração, carrinho) ──
// Use: const [estouro, estourar] = useEstouro(); ... {estouro} no botão; estourar() no clique.
export function useEstouro(tom = 'rosa') {
  const [k, setK] = useState(0)
  const estourar = useCallback(() => { if (!poucoMovimento()) setK(x => x + 1) }, [])
  const el = k ? (
    <span key={k} className={`ls-estouro ls-estouro--${tom}`} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
    </span>
  ) : null
  return [el, estourar]
}

// ── Confete (canvas) ──
const CORES = ['#18dafb', '#ff7a45', '#ffae32', '#46e08a', '#a855f4', '#ffffff']
export function Confete({ ativo }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ativo || poucoMovimento()) return undefined
    const cv = ref.current, ctx = cv.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = cv.width = window.innerWidth * dpr, H = cv.height = window.innerHeight * dpr
    const pecas = Array.from({ length: 160 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.42,
      vx: (Math.random() - 0.5) * 22 * dpr, vy: (-Math.random() * 20 - 8) * dpr,
      r: (Math.random() * 5 + 3) * dpr, giro: Math.random() * 6, vg: (Math.random() - 0.5) * 0.4,
      cor: CORES[Math.floor(Math.random() * CORES.length)], forma: Math.random() > 0.5,
    }))
    let raf, t0 = performance.now()
    const passo = (agora) => {
      const dt = Math.min(2, (agora - t0) / 16.7); t0 = agora
      ctx.clearRect(0, 0, W, H)
      let vivos = 0
      for (const p of pecas) {
        p.vy += 0.55 * dpr * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vg * dt
        if (p.y < H + 20) vivos++
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.giro); ctx.fillStyle = p.cor
        if (p.forma) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 1.4, 0, Math.PI * 2); ctx.fill() }
        ctx.restore()
      }
      if (vivos) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [ativo])
  return <canvas ref={ref} className="ls-confete" aria-hidden="true" />
}

// ── Missões de hoje (vitrine e conta) ──
export function MissoesHoje({ compacto = false }) {
  const { t } = useLanguage()
  const s = useJogador()
  const h = hojeDe(s)
  const lista = missoesDeHoje()
  const feitas = lista.filter(m => h.feitas.includes(m.id)).length
  const fim = new Date(); fim.setHours(24, 0, 0, 0)
  const horas = Math.max(1, Math.ceil((fim - Date.now()) / 3600000))
  return (
    <section className={`ls-hoje${compacto ? ' ls-hoje--compacto' : ''}`} aria-label={t('store.jogador.hoje.titulo')}>
      <header className="ls-hoje__topo">
        <span className="ls-rotulo">{t('store.jogador.hoje.rotulo')}</span>
        <b className="ls-hoje__titulo">{t('store.jogador.hoje.titulo')} <small>{feitas}/{lista.length}</small></b>
        <small className="ls-hoje__renova">{t('store.jogador.hoje.renova', { h: horas })}</small>
      </header>
      <ul className="ls-hoje__lista">
        {lista.map(m => {
          const ok = h.feitas.includes(m.id)
          const atual = Math.min(m.meta, m.progresso(h))
          return (
            <li key={m.id} className={ok ? 'is-feita' : ''}>
              <span className="ls-hoje__ico"><Ico nome={ok ? 'check' : m.ico} /></span>
              <span className="ls-hoje__texto">
                <b>{t(`store.jogador.missoes.${m.id}.nome`)}</b>
                {!compacto && <small>{t(`store.jogador.missoes.${m.id}.como`)}</small>}
                <span className="ls-missao__barra"><i style={{ '--p': `${(atual / m.meta) * 100}%` }} /></span>
              </span>
              <span className="ls-hoje__xp">{ok ? <Ico nome="check" /> : `+${m.xp}`}</span>
            </li>
          )
        })}
      </ul>
      {compacto && <Link to={`${ROTA_LOJA}/conta`} className="ls-link">{t('store.jogador.hoje.ver')}</Link>}
    </section>
  )
}
