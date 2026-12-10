// Descosturar a página (Fio Solto): o Fio Solto enxerga a página do gibi como
// código. A página tem quadros em ordem; o protagonista vai atravessar quadro a
// quadro quando a página RODAR. Antes disso o jogador recorta elementos de um
// quadro e cola em outro (ou joga pra margem, fora da história). Cada recorte
// deixa rastro no sistema; rastro cheio = o ICE te acha.
// Regras de cada caso em dados.js: o que bloqueia (vigia, câmera), o que abre
// (cartão no quadro da porta), o que desliga (`desliga`: no mesmo quadro de um
// bloqueio fixo, anula ele). onFim({ ok, flags, ... }).
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PAGINAS, SPRITES } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './descosturar.css'

const MARGEM = 'margem'

export default function Descosturar({ t, caso: casoId, onFim }) {
  const caso = PAGINAS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.descosturar.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.descosturar.${k}`, o)
  const inicial = useMemo(() => Object.fromEntries(caso.elementos.map(e => [e.id, e.quadro])), [caso])
  const [onde, setOnde] = useState(inicial) // elemento → quadro (ou margem)
  const [pego, setPego] = useState(null) // elemento recortado, esperando o quadro de destino
  const [rastro, setRastro] = useState(0)
  const [falhas, setFalhas] = useState(0) // rodadas que travaram: a partir da 1ª aparece o botão de dica
  const [dica, setDica] = useState(null) // { texto, el } — o elemento da dica pisca
  const [rodando, setRodando] = useState(null) // índice do quadro onde o protagonista está na rodada
  const [fim, setFim] = useState(null) // { ok, motivo }
  const [aviso, setAviso] = useState(null)
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-dsc__el'), 300); return () => clearTimeout(tm) }, [])
  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2400); return () => clearTimeout(tm) }, [aviso])

  const pegar = id => {
    if (rodando !== null || fim) return
    const el = caso.elementos.find(e => e.id === id)
    // com algo na mão, tocar em outro elemento cola no quadro dele (a prensa enche o quadro: era o único lugar pra tocar)
    if (pego && pego !== id) { colar(onde[id]); return }
    if (el.fixo) { setAviso(T(`fixo.${id}`)); return }
    somEscolha(); setPego(p => (p === id ? null : id))
  }
  const colar = destino => {
    if (!pego || rodando !== null) return
    if (onde[pego] === destino) { setPego(null); return }
    somEscolha()
    setOnde(o => ({ ...o, [pego]: destino }))
    setPego(null)
    const r = rastro + 1
    setRastro(r)
    if (r > caso.rastroMax) { setFim({ ok: false, motivo: 'ice' }); setAviso(G('ice')); setFalhas(f => f + 1) }
  }
  // dica: roda a página de cabeça e explica o primeiro problema (e o que resolve)
  const darDica = () => {
    const nome = id => T(`el.${id}`)
    for (let i = 0; i < caso.quadros.length; i++) {
      const q = caso.quadros[i], n = i + 1
      const aqui = id => onde[id] === q.id
      const desligador = id => caso.elementos.find(o => o.desliga?.includes(id))
      const anulado = id => caso.elementos.some(o => o.desliga?.includes(id) && aqui(o.id))
      const b = caso.elementos.find(e => e.bloqueia && aqui(e.id) && !anulado(e.id))
      if (b) {
        const d = desligador(b.id)
        if (b.fixo && d) return setDica({ texto: G('dica_desliga', { alvo: nome(b.id), el: nome(d.id), n }), el: d.id })
        return setDica({ texto: G('dica_margem', { el: nome(b.id), n }), el: b.id })
      }
      if (q.precisa && !aqui(q.precisa)) return setDica({ texto: G('dica_colar', { el: nome(q.precisa), n }), el: q.precisa })
    }
    setDica({ texto: G('dica_ok'), el: null })
  }
  useEffect(() => { setDica(null) }, [onde])
  const reiniciar = () => { setOnde(inicial); setPego(null); setRastro(0); setRodando(null); setFim(null); setDica(null) }

  // A página roda: o protagonista atravessa os quadros em ordem; o primeiro
  // problema encontrado para tudo (e mostra o porquê). Rodar não gasta rastro.
  const rodar = () => {
    if (rodando !== null || fim) return
    setPego(null)
    let i = 0
    const passo = () => {
      setRodando(i)
      const q = caso.quadros[i]
      const aqui = id => onde[id] === q.id
      // um elemento com `desliga` no mesmo quadro anula o bloqueio (curto na câmera, isca no drone)
      const anulado = id => caso.elementos.some(o => o.desliga?.includes(id) && aqui(o.id))
      const bloqueio = caso.elementos.find(e => e.bloqueia && aqui(e.id) && !anulado(e.id))
      if (bloqueio) { setTimeout(() => { setAviso(T(`pego.${bloqueio.id}`)); setRodando(null); setFalhas(f => f + 1) }, 650); return }
      if (q.precisa && !aqui(q.precisa)) { setTimeout(() => { setAviso(T(`trava.${q.id}`)); setRodando(null); setFalhas(f => f + 1) }, 650); return }
      if (i === caso.quadros.length - 1) { setTimeout(() => setFim({ ok: true }), 700); return }
      i += 1
      setTimeout(passo, 750)
    }
    passo()
  }

  const elementos = q => caso.elementos.filter(e => onde[e.id] === q)
  const botaoEl = e => (
    <button key={e.id} type="button" className={`ldj-dsc__el${pego === e.id ? ' is-pego' : ''}${e.fixo ? ' is-fixo' : ''}${dica?.el === e.id ? ' is-dica' : ''}`}
      onClick={ev => { ev.stopPropagation(); pegar(e.id) }} aria-label={T(`el.${e.id}`)} aria-pressed={pego === e.id}>
      <img src={SPRITES[e.sprite]} alt="" draggable="false" />
    </button>
  )

  return (
    <div className="ldj ldj-dsc" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('rastro', { n: rastro, max: caso.rastroMax })}</span>
      </header>
      <div className="ldj-dsc__medidor" aria-hidden="true"><i style={{ '--v': Math.min(1, rastro / (caso.rastroMax + 1)) }} /></div>
      <p className="ldj__dica">{fim ? (fim.ok ? T('venceu') : G('ice')) : pego ? G('colar', { el: T(`el.${pego}`) }) : dica ? dica.texto : T('intro')}</p>

      <div className={`ldj-dsc__pagina${caso.quadros.length > 4 ? ' is-seis' : ''}`}>
        {caso.quadros.map((q, i) => (
          <div key={q.id} className={`ldj-dsc__quadro${pego ? ' is-alvo' : ''}${rodando === i ? ' is-agora' : ''}`}
            role={pego ? 'button' : undefined} tabIndex={pego ? 0 : -1} onClick={() => colar(q.id)} onKeyDown={e => { if (pego && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); colar(q.id) } }}
            aria-label={pego ? G('colar_em', { n: i + 1 }) : undefined}>
            <img className="ldj-dsc__fundo" src={q.arte} alt="" draggable="false" />
            <span className="ldj-dsc__num">{i + 1}</span>
            <div className="ldj-dsc__els">{elementos(q.id).map(botaoEl)}</div>
            {rodando === i && <motion.img className="ldj-dsc__heroi" src={SPRITES.heroi} alt="" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} />}
          </div>
        ))}
      </div>
      <div className={`ldj-dsc__margem${pego ? ' is-alvo' : ''}`} role={pego ? 'button' : undefined} tabIndex={pego ? 0 : -1}
        onClick={() => colar(MARGEM)} onKeyDown={e => { if (pego && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); colar(MARGEM) } }}>
        <small>{G('margem')}</small>
        <div className="ldj-dsc__els">{elementos(MARGEM).map(botaoEl)}</div>
      </div>

      <div className="ldj__acoes">
        {!fim && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('reiniciar')}</button>}
        {!fim && falhas > 0 && <button type="button" className="lk-botao lk-botao--papel" disabled={rodando !== null} onClick={darDica}>{G('dica_botao')}</button>}
        {!fim && <button type="button" className="lk-botao lk-botao--principal" disabled={rodando !== null} onClick={rodar}>{G('rodar')}</button>}
        {fim && !fim.ok && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim.ok, flags: fim.ok ? caso.flags : [], itens: [], pistas: fim.ok ? [T('venceu')] : [] })}>{G('continuar')}</button>}
      </div>
      <AnimatePresence>
        {aviso && <motion.p key={aviso} className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
