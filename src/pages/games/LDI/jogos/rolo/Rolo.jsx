// O Rolo (Caô): uma noite na feira, começando com pouco. Cada barraca tem as
// trocas dela (o que quer → o que dá); fechar uma troca gasta uma hora da
// noite e a barraca não repete o negócio. Comprar barato aqui, trocar caro ali,
// até ter o que a história pede (`alvo`). Amanheceu sem o alvo = perdeu o rolo.
// Casos em dados.js; textos em games.ldi.jogos.rolo.<caso>.*. onFim({ ok, flags, itens }).
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ROLOS, ITENS, MOEDA } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './rolo.css'

const tem = (bolso, quer) => (bolso.grana >= (quer.grana || 0)) && (quer.itens || []).every(i => bolso.itens.includes(i))
const gasta = (bo, tr) => {
  const itens = [...bo.itens]
  for (const q of tr.quer.itens || []) itens.splice(itens.indexOf(q), 1)
  return { grana: bo.grana - (tr.quer.grana || 0) + (tr.da.grana || 0), itens: [...itens, ...(tr.da.itens || [])] }
}

// dica: busca em largura a partir do bolso de agora; devolve a PRIMEIRA troca do caminho mais curto
// até o alvo dentro das horas que sobram ({ b, i } ou null se a noite não fecha mais)
function proximaTroca(caso, bolso, feitas, horas) {
  const chave = (bo, f) => `${bo.grana}|${[...bo.itens].sort().join(',')}|${[...f].sort().join(',')}`
  let fila = [{ bo: bolso, f: feitas, primeira: null }]
  const visto = new Set([chave(bolso, feitas)])
  for (let h = 0; h < horas && fila.length; h++) {
    const prox = []
    for (const { bo, f, primeira } of fila) {
      for (const b of caso.barracas) {
        for (let i = 0; i < b.trocas.length; i++) {
          const tr = b.trocas[i], c = `${b.id}:${i}`
          if (f.includes(c) || !tem(bo, tr.quer)) continue
          const bo2 = gasta(bo, tr), p = primeira || { b, i }
          if (bo2.itens.includes(caso.alvo)) return p
          const f2 = [...f, c], k = chave(bo2, f2)
          if (!visto.has(k)) { visto.add(k); prox.push({ bo: bo2, f: f2, primeira: p }) }
        }
      }
    }
    fila = prox
  }
  return null
}

export default function Rolo({ t, caso: casoId, onFim }) {
  const caso = ROLOS[casoId]
  if (import.meta.env.DEV) window.__ldjRolo = caso // só no dev, pro robô de QA
  const T = (k, o) => t(`games.ldi.jogos.rolo.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.rolo.${k}`, o)
  const inicial = useMemo(() => ({ grana: caso.grana, itens: [...(caso.itens || [])] }), [caso])
  const [bolso, setBolso] = useState(inicial)
  const [horas, setHoras] = useState(caso.horas)
  const [feitas, setFeitas] = useState([]) // `${barraca}:${i}`
  const [aviso, setAviso] = useState(null)
  const [falhas, setFalhas] = useState(0) // noites perdidas + trocas sem ter o que pedem: a partir da 1ª aparece o botão de dica
  const [dica, setDica] = useState(null) // { texto, chave } — a troca da dica pisca
  const ganhou = bolso.itens.includes(caso.alvo)
  const fim = ganhou || horas <= 0
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-rolo__troca:not([disabled])'), 300); return () => clearTimeout(tm) }, [])
  useEffect(() => { if (fim && !ganhou) setFalhas(f => f + 1) }, [fim, ganhou])
  useEffect(() => { setDica(null) }, [bolso, horas])
  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2400); return () => clearTimeout(tm) }, [aviso])

  const trocar = (b, i, tr) => {
    if (fim) return
    const chave = `${b.id}:${i}`
    if (feitas.includes(chave)) return
    if (!tem(bolso, tr.quer)) { setAviso(G('falta')); setFalhas(f => f + 1); return }
    somEscolha()
    setBolso(bo => gasta(bo, tr))
    setFeitas(f => [...f, chave]); setHoras(h => h - 1)
    if (tr.fala) setAviso(T(`fala.${tr.fala}`))
  }
  const reiniciar = () => { setBolso(inicial); setHoras(caso.horas); setFeitas([]); setDica(null) }
  // dica: acha o caminho mais curto daqui até o alvo e aponta a próxima troca (sem fazer por você)
  const darDica = () => {
    const p = proximaTroca(caso, bolso, feitas, horas)
    if (!p) return setDica({ texto: G('dica_sem_saida'), chave: null })
    const tr = p.b.trocas[p.i]
    const lista = q => [...(q.grana ? [G('dica_grana', { n: q.grana })] : []), ...(q.itens || []).map(i => G(`item.${i}`))].join(' + ')
    setDica({ texto: G('dica_troca', { barraca: T(`barraca.${p.b.id}`), quer: lista(tr.quer), da: lista(tr.da) }), chave: `${p.b.id}:${p.i}` })
  }

  const lado = q => (
    <span className="ldj-rolo__lado">
      {q.grana ? <b className="ldj-rolo__grana"><img src={MOEDA} alt="" />{q.grana}</b> : null}
      {(q.itens || []).map((i, k) => <img key={k} className="ldj-rolo__item" src={ITENS[i]} alt={G(`item.${i}`)} title={G(`item.${i}`)} />)}
    </span>
  )

  return (
    <div className="ldj ldj-rolo" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('horas', { n: Math.max(0, horas) })}</span>
      </header>
      <p className="ldj__dica">{ganhou ? T('venceu') : horas <= 0 ? T('perdeu') : dica ? dica.texto : T('intro')}</p>

      {/* o bolso: o que você tem agora e o que a noite pede */}
      <section className="ldj-rolo__bolso" aria-label={G('bolso')}>
        <b className="ldj-rolo__grana"><img src={MOEDA} alt="" />{bolso.grana}</b>
        {bolso.itens.map((i, k) => <img key={`${i}-${k}`} className="ldj-rolo__item" src={ITENS[i]} alt={G(`item.${i}`)} title={G(`item.${i}`)} />)}
        <span className="ldj-rolo__alvo">{G('alvo')} <img className="ldj-rolo__item" src={ITENS[caso.alvo]} alt={G(`item.${caso.alvo}`)} /></span>
      </section>

      <div className="ldj-rolo__feira">
        {caso.barracas.map(b => (
          <article key={b.id} className="ldj-rolo__barraca">
            <img className="ldj-rolo__rosto" src={b.rosto} alt="" />
            <div className="ldj-rolo__ofertas">
              <h3>{T(`barraca.${b.id}`)}</h3>
              {b.trocas.map((tr, i) => {
                const feita = feitas.includes(`${b.id}:${i}`)
                return (
                  <button key={i} type="button" className={`ldj-rolo__troca${feita ? ' is-feita' : ''}${!feita && tem(bolso, tr.quer) ? ' is-pode' : ''}${dica?.chave === `${b.id}:${i}` ? ' is-dica' : ''}`}
                    disabled={feita || fim} onClick={() => trocar(b, i, tr)}>
                    {lado(tr.quer)}<span className="ldj-rolo__seta" aria-hidden="true">→</span>{lado(tr.da)}
                  </button>
                )
              })}
            </div>
          </article>
        ))}
      </div>

      <div className="ldj__acoes">
        {!fim && falhas > 0 && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {!fim && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('recomecar')}</button>}
        {fim && !ganhou && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: ganhou, flags: ganhou ? caso.flags : [], itens: ganhou && caso.levar ? [caso.alvo] : [], pistas: [] })}>{G('continuar')}</button>}
      </div>
      <AnimatePresence>
        {aviso && <motion.p key={aviso} className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
