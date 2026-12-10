// Ler o golpe (Lona): o adversário aparece numa pose por um instante. O corpo
// conta o golpe antes dele sair: ombro caindo = soco (bloqueio ALTO), quadril
// girando = chute (bloqueio BAIXO), corpo mexendo com o pé plantado = finta
// (ESPERAR e contra-atacar). A cada rodada o tempo pra decidir encurta.
// Teclado/controle: ↑ alto · ↓ baixo · → esperar (ou 1/2/3). onFim({ ok, ... }).
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LUTAS, POSES } from './dados'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './golpe.css'

const CERTA = { soco: 'alto', chute: 'baixo', finta: 'esperar' }
const TECLA = { ArrowUp: 'alto', w: 'alto', W: 'alto', '1': 'alto', ArrowDown: 'baixo', s: 'baixo', S: 'baixo', '2': 'baixo', ArrowRight: 'esperar', d: 'esperar', D: 'esperar', '3': 'esperar' }

export default function LerGolpe({ t, caso: casoId, onFim }) {
  const luta = LUTAS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.golpe.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.golpe.${k}`, o)
  const [rodada, setRodada] = useState(-1) // -1 = antes de começar
  const [acertos, setAcertos] = useState(0)
  const [erros, setErros] = useState(0)
  const [retorno, setRetorno] = useState(null) // { ok, pose }
  const [prazo, setPrazo] = useState(1)
  const [ultimoErro, setUltimoErro] = useState(null) // { pose, resp } do último erro
  const [dica, setDica] = useState(null) // { texto, resp }
  const fim = rodada >= luta.sequencia.length || erros >= luta.erros
  const timer = useRef(0), inicioRodada = useRef(0)

  const responder = useCallback(resp => {
    if (rodada < 0 || fim || retorno) return
    clearInterval(timer.current)
    const pose = luta.sequencia[rodada]
    const ok = resp === CERTA[pose]
    if (ok) { somEscolha(); setAcertos(a => a + 1) } else { setErros(e => e + 1); setUltimoErro({ pose, resp }); setDica(null) }
    setRetorno({ ok, pose, resp })
    setTimeout(() => { setRetorno(null); setRodada(r => r + 1) }, 900)
  }, [rodada, fim, retorno, luta])

  // cada rodada tem um prazo que encurta; acabou sem resposta = tomou o golpe
  useEffect(() => {
    if (rodada < 0 || fim || retorno) return
    const total = Math.max(luta.prazoMin, luta.prazo - rodada * luta.encurta)
    inicioRodada.current = performance.now(); setPrazo(1)
    timer.current = setInterval(() => {
      const f = 1 - (performance.now() - inicioRodada.current) / (total * 1000)
      setPrazo(Math.max(0, f))
      if (f <= 0) responder('nada')
    }, 50)
    return () => clearInterval(timer.current)
  }, [rodada, fim, retorno, luta, responder])

  useEffect(() => {
    const h = e => {
      if (document.querySelector('.ld-pausa, .ld-opcoes')) return
      const r = TECLA[e.key]
      if (rodada < 0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setRodada(0); return }
      if (r) { e.preventDefault(); e.stopPropagation(); responder(r) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [responder, rodada])

  const venceu = fim && acertos >= luta.minimo
  const reiniciar = () => { setRodada(-1); setAcertos(0); setErros(0); setRetorno(null); setDica(null) }
  // dica: explica o sinal do corpo do golpe em que o jogador errou por último e acende a resposta certa
  const darDica = () => {
    const { pose: p, resp } = ultimoErro
    const certa = CERTA[p]
    setDica({ texto: G(resp === 'nada' ? `dica_${p}_tempo` : `dica_${p}`), resp: certa })
  }
  const pose = rodada >= 0 && !fim ? luta.sequencia[rodada] : null

  return (
    <div className="ldj ldj-golpe" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('placar', { n: acertos, total: luta.sequencia.length, e: Math.max(0, luta.erros - erros) })}</span>
      </header>
      <p className="ldj__dica">{fim ? (venceu ? T('venceu') : G('perdeu')) : dica ? dica.texto : rodada < 0 ? T('intro') : G('leia')}</p>

      <div className="ldj-golpe__arena">
        <div className="ldj-golpe__prazo" aria-hidden="true"><i style={{ '--v': prazo }} /></div>
        <AnimatePresence mode="wait">
          {pose && !retorno && (
            <motion.img key={rodada} className="ldj-golpe__lutador" src={(luta.poses || POSES)[pose]} alt="" draggable="false"
              initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
          )}
          {retorno && (
            <motion.p key={`r${rodada}`} className={`ldj-golpe__retorno${retorno.ok ? ' is-ok' : ''}`} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              {G(retorno.ok ? `acertou_${retorno.pose}` : `errou_${retorno.pose}`)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="ldj-golpe__respostas">
        {['alto', 'baixo', 'esperar'].map((r, i) => (
          <button key={r} type="button" className={`lk-botao lk-botao--papel${dica?.resp === r ? ' is-dica' : ''}`} disabled={rodada < 0 || fim || Boolean(retorno)} onClick={() => responder(r)}>
            <span className="ldj-golpe__num">{i + 1}</span>{G(`resp_${r}`)}
          </button>
        ))}
      </div>

      <div className="ldj__acoes">
        {ultimoErro && !fim && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {rodada < 0 && <button type="button" className="lk-botao lk-botao--principal" onClick={() => setRodada(0)}>{G('comecar')}</button>}
        {fim && !venceu && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: venceu, flags: venceu ? luta.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
