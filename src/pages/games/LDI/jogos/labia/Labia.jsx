// Lábia (Caô): duelo de conversa. A pessoa mostra a cara (desconfiada, calma,
// rindo, irritada) e você tem pouco tempo pra escolher o TOM da próxima frase
// (verdade, elogio, piada, ameaça, proposta). Cada pessoa tem a sua chave
// (`gosta`: cara → tom que funciona). Acertou o tom, ela sobe um degrau
// (desconfiada → calma → rindo → convencida); errou ou demorou, ela irrita e a
// paciência cai; irritada, o tom certo volta pra desconfiada. Paciência zero =
// conversa queimada. Casos em dados.js; textos em games.ldi.jogos.labia.<caso>.*.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LABIAS, TONS } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './labia.css'

const ESCADA = ['desconfiado', 'calmo', 'rindo', 'convencido']

// três tons por vez: o certo e dois outros, embaralhados (sorteio estável por rodada)
function opcoes(certo, rodada) {
  const outros = TONS.filter(t => t !== certo)
  const a = outros[(rodada * 3) % outros.length], b = outros[(rodada * 3 + 2) % outros.length]
  const tres = [certo, a, b === a ? outros[(rodada + 1) % outros.length] : b]
  const giro = rodada % 3
  return [...tres.slice(giro), ...tres.slice(0, giro)]
}

export default function Labia({ t, caso: casoId, onFim }) {
  const caso = LABIAS[casoId]
  if (import.meta.env.DEV) window.__ldjLabia = caso // só no dev, pro robô de QA
  const T = (k, o) => t(`games.ldi.jogos.labia.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.labia.${k}`, o)
  const [cara, setCara] = useState('desconfiado')
  const [paciencia, setPaciencia] = useState(caso.paciencia)
  const [rodada, setRodada] = useState(-1) // -1 = antes de começar
  const [fala, setFala] = useState(null) // reação dela
  const [prazo, setPrazo] = useState(1)
  const [dicaRodada, setDicaRodada] = useState(-1) // rodada em que a dica foi pedida; vale só pra ela
  const timer = useRef(0)
  const venceu = cara === 'convencido'
  const perdeu = paciencia <= 0
  const fim = venceu || perdeu
  const certo = caso.gosta[cara]
  const tres = useMemo(() => (rodada >= 0 && certo ? opcoes(certo, rodada) : []), [rodada, certo])

  const responder = useCallback(tom => {
    if (rodada < 0 || fim) return
    clearInterval(timer.current)
    somEscolha()
    if (tom === certo) {
      const prox = cara === 'irritado' ? 'desconfiado' : ESCADA[ESCADA.indexOf(cara) + 1]
      setFala(T(`reage.${prox}`)); setCara(prox)
    } else {
      setFala(tom ? T(`errou.${tom}`) : G('demorou')); setCara('irritado'); setPaciencia(p => p - 1)
    }
    setRodada(r => r + 1)
  }, [rodada, fim, certo, cara]) // eslint-disable-line react-hooks/exhaustive-deps

  // cada frase tem prazo; acabou sem resposta = ela perde a paciência
  useEffect(() => {
    if (rodada < 0 || fim) return
    const inicio = performance.now(), total = caso.prazo * 1000
    setPrazo(1)
    timer.current = setInterval(() => {
      const f = 1 - (performance.now() - inicio) / total
      setPrazo(Math.max(0, f)); if (f <= 0) responder(null)
    }, 60)
    return () => clearInterval(timer.current)
  }, [rodada, fim, caso, responder])
  useEffect(() => { if (rodada >= 0 && !fim) { const tm = setTimeout(() => focarPrimeiro('.ldj-labia__tom'), 200); return () => clearTimeout(tm) } }, [rodada, fim])

  const reiniciar = () => { setCara('desconfiado'); setPaciencia(caso.paciencia); setRodada(-1); setFala(null); setDicaRodada(-1) }
  const dica = dicaRodada === rodada && rodada >= 0 && !fim && certo // a dica é do estado de agora: cara atual → tom que funciona
  const errou = paciencia < caso.paciencia // a partir do 1º erro aparece o botão de dica

  return (
    <div className="ldj ldj-labia" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('paciencia', { n: Math.max(0, paciencia) })}</span>
      </header>
      <p className="ldj__dica">{venceu ? T('venceu') : perdeu ? T('perdeu') : rodada < 0 ? T('intro') : dica ? G('dica_texto', { cara: G(`cara.${cara}`), tom: G(`tom.${certo}`) }) : G('leia')}</p>

      <div className={`ldj-labia__palco is-${cara}`}>
        <AnimatePresence mode="wait">
          <motion.img key={cara} className="ldj-labia__rosto" src={caso.rostos[cara]} alt={G(`cara.${cara}`)}
            initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
        </AnimatePresence>
        <span className="ldj-labia__cara">{G(`cara.${cara}`)}</span>
        {fala && <p className="ldj-labia__fala" key={rodada}>{fala}</p>}
        {rodada >= 0 && !fim && <div className="ldj-labia__prazo" aria-hidden="true"><i style={{ '--v': prazo }} /></div>}
      </div>

      <div className="ldj-labia__tons">
        {tres.map(tom => (
          <button key={tom} type="button" className={`lk-botao lk-botao--papel ldj-labia__tom${dica === tom ? ' is-dica' : ''}`} disabled={fim} onClick={() => responder(tom)}>
            <small>{G(`tom.${tom}`)}</small>{T(`frase.${tom}`)}
          </button>
        ))}
      </div>

      <div className="ldj__acoes">
        {rodada < 0 && <button type="button" className="lk-botao lk-botao--principal" onClick={() => setRodada(0)}>{G('comecar')}</button>}
        {rodada >= 0 && !fim && errou && <button type="button" className="lk-botao lk-botao--papel" onClick={() => setDicaRodada(rodada)}>{G('dica_botao')}</button>}
        {perdeu && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: venceu, flags: venceu ? caso.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
