// Seguir o rastro (Faro): mapa de cima de Marelia, grande, arrastável. De cada
// cruzamento saem trilhas de pegadas; só a verdadeira tem pegada MOLHADA (as
// outras são secas, de outra gente). Tocar na trilha certa anda até o próximo
// cruzamento; trilha errada = beco sem saída e o rastro esfria. Chegou no
// destino = venceu; esfriou `erros` vezes = perdeu. onFim({ ok, flags, ... }).
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Panorama from '../comum/Panorama'
import { RASTROS } from './rastros'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './rastro.css'

// pegadas ao longo de um trecho (a cada `passo` % do mapa), viradas pra direção do trecho
function pegadasDoTrecho(a, b, passo = 5.5) {
  const dx = b.x - a.x, dy = b.y - a.y
  const dist = Math.hypot(dx, dy), n = Math.max(2, Math.floor(dist / passo))
  const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90
  return Array.from({ length: n }, (_, i) => ({ x: a.x + dx * (i + 0.5) / n, y: a.y + dy * (i + 0.5) / n, ang }))
}

export default function Rastro({ t, caso: casoId, onFim }) {
  const caso = RASTROS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.rastro.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.rastro.${k}`, o)
  const nos = useMemo(() => Object.fromEntries(caso.nos.map(n => [n.id, n])), [caso])
  const [aqui, setAqui] = useState(caso.inicio)
  const [feito, setFeito] = useState([caso.inicio])
  const [erros, setErros] = useState(0)
  const [aviso, setAviso] = useState(null)
  const [fim, setFim] = useState(null) // 'ok' | 'esfriou'

  const saidas = caso.trilhas.filter(tr => tr.de === aqui && !feito.includes(tr.para))
  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2200); return () => clearTimeout(tm) }, [aviso])
  // a câmera segue o Faro: o cruzamento atual vai pro meio do panorama
  useEffect(() => { document.querySelector('.ldj-rastro__aqui')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }) }, [aqui])

  const seguir = tr => {
    if (fim) return
    somEscolha()
    if (!tr.certa) {
      const e = erros + 1
      setErros(e)
      setAviso(T(`beco.${tr.para}`))
      if (e >= caso.erros) setFim('esfriou')
      return
    }
    setFeito(f => [...f, tr.para])
    setAqui(tr.para)
    if (tr.para === caso.destino) setFim('ok')
  }

  return (
    <div className="ldj ldj-rastro" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('frio', { n: caso.erros - erros })}</span>
      </header>
      <p className="ldj__dica">{fim === 'ok' ? T('achou') : fim === 'esfriou' ? G('esfriou') : T('intro')}</p>

      <Panorama proporcao={caso.proporcao} inicio={0} rotulo={T('titulo')}>
        <img className="ldj-invest__fundo" src={caso.mapa} alt="" draggable="false" />
        {/* o caminho já andado: pegadas molhadas acesas */}
        {feito.slice(1).map((id, i) => pegadasDoTrecho(nos[feito[i]], nos[id]).map((p, k) => (
          <img key={`f${i}-${k}`} className="ldj-rastro__pe is-andado" src={caso.molhada} alt="" style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-50%, -50%) rotate(${p.ang}deg)` }} />
        )))}
        {/* trilhas que saem daqui: molhada (certa) ou seca (errada), começando do cruzamento */}
        {!fim && saidas.map(tr => pegadasDoTrecho(nos[aqui], nos[tr.para]).slice(0, 5).map((p, k) => (
          <button key={`${tr.para}-${k}`} type="button" className={`ldj-rastro__trilha${k ? '' : ' is-primeira'}`} tabIndex={-1}
            onClick={() => seguir(tr)} aria-label={k ? undefined : G('seguir')} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <img src={tr.certa ? caso.molhada : caso.seca} alt="" style={{ transform: `rotate(${p.ang}deg)` }} />
          </button>
        )))}
        <img className="ldj-rastro__aqui" src={caso.marcador} alt="" style={{ left: `${nos[aqui].x}%`, top: `${nos[aqui].y}%` }} />
        <img className="ldj-rastro__destino" src={caso.marcador} alt="" style={{ left: `${nos[caso.destino].x}%`, top: `${nos[caso.destino].y}%` }} />
      </Panorama>

      <div className="ldj__acoes">
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim === 'ok', flags: fim === 'ok' ? caso.flags : [], itens: [], pistas: fim === 'ok' ? [T('achou')] : [] })}>{G('continuar')}</button>}
      </div>
      <AnimatePresence>
        {aviso && <motion.p key="aviso" className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
