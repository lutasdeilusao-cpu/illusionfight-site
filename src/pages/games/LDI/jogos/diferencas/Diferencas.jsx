// Alguém mexeu aqui (Faro): o mesmo cômodo antes e depois. O jogador vê o
// "depois" (grande, arrastável) e segura o botão pra espiar o "antes" por cima.
// Toca onde mudou: cada diferença achada ganha o marcador desenhado. Os pontos
// vêm da comparação de pixels das duas artes (dados em diferencas.js).
// Toque fora de toda diferença gasta uma chance. onFim({ ok, flags, ... }).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Panorama from '../comum/Panorama'
import { DIFERENCAS } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import selecao from '../../assets/ui/selecao.webp'
import '../investigacao/investigacao.css'
import './diferencas.css'

export default function Diferencas({ t, caso: casoId, onFim }) {
  const caso = DIFERENCAS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.diferencas.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.diferencas.${k}`, o)
  const [achadas, setAchadas] = useState([])
  const [erros, setErros] = useState(0)
  const [espiando, setEspiando] = useState(false)
  const [aviso, setAviso] = useState(null)
  const total = caso.pontos.length
  const acabou = achadas.length === total || erros >= caso.erros
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-dif__espiar'), 300); return () => clearTimeout(tm) }, [])
  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 1800); return () => clearTimeout(tm) }, [aviso])

  const tocar = e => {
    if (acabou) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100
    const perto = p => Math.hypot((x - p.x) * caso.proporcao, y - p.y) < p.r * 1.25
    const i = caso.pontos.findIndex((p, k) => !achadas.includes(k) && (perto(p) || (p.extra || []).some(perto)))
    if (i >= 0) { somEscolha(); setAchadas(a => [...a, i]); setAviso(T(`ponto.${i}`)) }
    else { setErros(n => n + 1); setAviso(G('nada')) }
  }
  // teclado/controle: achar a próxima diferença pelo botão (acessibilidade), gasta uma chance
  const pista = () => { const i = caso.pontos.findIndex((_, k) => !achadas.includes(k)); if (i >= 0) { setErros(n => n + 1); setAchadas(a => [...a, i]); setAviso(T(`ponto.${i}`)) } }

  return (
    <div className="ldj ldj-dif" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('placar', { n: achadas.length, total, c: Math.max(0, caso.erros - erros) })}</span>
      </header>
      <p className="ldj__dica">{acabou ? (achadas.length === total ? T('achou') : G('esfriou')) : T('intro')}</p>

      <Panorama proporcao={caso.proporcao} rotulo={T('titulo')}>
        <img className="ldj-invest__fundo" src={caso.depois} alt="" draggable="false" />
        <img className={`ldj-invest__fundo ldj-dif__antes${espiando ? ' is-on' : ''}`} src={caso.antes} alt="" draggable="false" />
        <div className="ldj-dif__alvo" onClick={tocar} />
        {achadas.map(i => (
          <img key={i} className="ldj-dif__marca" src={selecao} alt=""
            style={{ left: `${caso.pontos[i].x}%`, top: `${caso.pontos[i].y}%`, width: `${caso.pontos[i].r * 2.4 / caso.proporcao}%` }} />
        ))}
      </Panorama>

      <div className="ldj__acoes">
        {!acabou && (
          <>
            <button type="button" className="lk-botao lk-botao--papel ldj-dif__espiar"
              onPointerDown={() => setEspiando(true)} onPointerUp={() => setEspiando(false)} onPointerLeave={() => setEspiando(false)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEspiando(true) } }} onKeyUp={() => setEspiando(false)}>
              {G('espiar')}
            </button>
            <button type="button" className="lk-botao lk-botao--papel" onClick={pista}>{G('pista')}</button>
          </>
        )}
        {acabou && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: achadas.length >= caso.minimo, flags: achadas.length >= caso.minimo ? caso.flags : [], itens: [], pistas: achadas.map(i => T(`ponto.${i}`)) })}>{G('continuar')}</button>}
      </div>
      <AnimatePresence>
        {aviso && <motion.p key={aviso + achadas.length + erros} className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
