// Telhados (Lona): perseguição pelos telhados de Marelia. O protagonista corre
// sozinho; os obstáculos chegam no ritmo (um anel fecha marcando a hora certa).
// Caixa d'água e vão = PULAR (tocar em cima, ↑/W, A no controle); varal =
// ROLAR (tocar embaixo, ↓/S). Acertou na janela = passa e encosta no alvo;
// errou ou não fez nada = perde fôlego. Fôlego zerado = perdeu o alvo.
// Fases em dados.js. onFim({ ok, flags, ... }).
import { useCallback, useEffect, useRef, useState } from 'react'
import { FASES, SPRITES, FUNDO } from './dados'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './telhados.css'

const JANELA = 0.22 // segundos antes/depois da chegada em que a ação vale
const PRECISA = { caixa: 'pular', vao: 'pular', varal: 'rolar' }
const TECLA = { ArrowUp: 'pular', w: 'pular', W: 'pular', Enter: 'pular', ' ': 'pular', ArrowDown: 'rolar', s: 'rolar', S: 'rolar' }

export default function Telhados({ t, caso: casoId, onFim }) {
  const fase = FASES[casoId]
  const T = (k, o) => t(`games.ldi.jogos.telhados.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.telhados.${k}`, o)
  const [estado, setEstado] = useState('pronto') // pronto | correndo | fim
  const [agora, setAgora] = useState(0)
  const [folego, setFolego] = useState(fase.folego)
  const [acao, setAcao] = useState(null) // { tipo, ate }
  const [resolvidos, setResolvidos] = useState({}) // índice → 'ok' | 'bateu'
  const [resultado, setResultado] = useState(null)
  const [ultimoErro, setUltimoErro] = useState(null) // { tipo do obstáculo, fez: 'nada' | ação errada }
  const [dica, setDica] = useState(null) // { texto, zona }
  const inicio = useRef(0), quadro = useRef(0), vivo = useRef({ folego: fase.folego, resolvidos: {} })

  const terminar = useCallback(ok => { cancelAnimationFrame(quadro.current); setEstado('fim'); setResultado(ok) }, [])

  // laço: avança o tempo e marca como "bateu" o obstáculo que passou sem ação
  useEffect(() => {
    if (estado !== 'correndo') return
    const passo = () => {
      const s = (performance.now() - inicio.current) / 1000
      setAgora(s)
      fase.obstaculos.forEach((o, i) => {
        if (vivo.current.resolvidos[i] || s < o.t + JANELA) return
        vivo.current.resolvidos = { ...vivo.current.resolvidos, [i]: 'bateu' }
        vivo.current.folego -= 1
        setResolvidos(vivo.current.resolvidos); setFolego(vivo.current.folego); setUltimoErro({ tipo: o.tipo, fez: 'nada' }); setDica(null)
      })
      if (vivo.current.folego <= 0) { terminar(false); return }
      if (s > fase.duracao) { terminar(true); return }
      quadro.current = requestAnimationFrame(passo)
    }
    quadro.current = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro.current)
  }, [estado, fase, terminar])

  const agir = useCallback(tipo => {
    if (estado === 'pronto') { inicio.current = performance.now(); setEstado('correndo'); return }
    if (estado !== 'correndo') return
    const s = (performance.now() - inicio.current) / 1000
    setAcao({ tipo, ate: s + 0.45 })
    const i = fase.obstaculos.findIndex((o, k) => !vivo.current.resolvidos[k] && Math.abs(o.t - s) <= JANELA)
    if (i < 0) return
    const certo = PRECISA[fase.obstaculos[i].tipo] === tipo
    if (certo) somEscolha()
    else { vivo.current.folego -= 1; setUltimoErro({ tipo: fase.obstaculos[i].tipo, fez: tipo }); setDica(null) }
    vivo.current.resolvidos = { ...vivo.current.resolvidos, [i]: certo ? 'ok' : 'bateu' }
    setResolvidos(vivo.current.resolvidos); setFolego(vivo.current.folego)
  }, [estado, fase])

  useEffect(() => {
    const h = e => {
      if (document.querySelector('.ld-pausa, .ld-opcoes')) return
      const a = TECLA[e.key]; if (!a || estado === 'fim') return
      e.preventDefault(); e.stopPropagation(); agir(a)
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [agir, estado])

  // dica: explica o obstáculo do último tropeço (o que é, o que fazer e quando) e acende a zona certa
  const darDica = () => {
    const { tipo, fez } = ultimoErro
    const acaoCerta = PRECISA[tipo]
    setDica({ texto: G(fez === 'nada' ? `dica_${tipo}_tarde` : `dica_${tipo}_trocou`), zona: acaoCerta })
  }
  const reiniciar = () => { setDica(null); setUltimoErro(null); vivo.current = { folego: fase.folego, resolvidos: {} }; setFolego(fase.folego); setResolvidos({}); setAcao(null); setAgora(0); setResultado(null); setEstado('pronto') }
  const acertos = Object.values(resolvidos).filter(v => v === 'ok').length
  const pose = acao && agora < acao.ate ? acao.tipo : 'correr'
  // posição na tela: o protagonista fica em 22%; o obstáculo chega nele no tempo `t`
  const xDe = o => 22 + (o.t - agora) * fase.velocidade
  const fundoX = -(agora * fase.velocidade * 3.6) // px: o fundo corre um pouco mais devagar que os obstáculos (profundidade)

  return (
    <div className="ldj ldj-tel" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('folego', { n: Math.max(0, folego) })}</span>
      </header>
      <p className="ldj__dica">{estado === 'fim' ? (resultado ? T('venceu') : T('perdeu')) : estado === 'pronto' ? G('pronto') : dica ? dica.texto : G('instrucao')}</p>
      <div className="ldj-tel__alcance" aria-hidden="true"><i style={{ '--v': Math.min(1, acertos / fase.obstaculos.length) }} /></div>

      <div className={`ldj-tel__cena${fase.chaoBaixo ? ' is-chao-baixo' : ''}`} style={{ backgroundImage: `url(${fase.fundo || FUNDO})`, backgroundPositionX: `${fundoX}px` }}>
        <button type="button" className={`ldj-tel__zona is-cima${dica?.zona === 'pular' ? ' is-dica' : ''}`} aria-label={G('pular')} onPointerDown={() => agir('pular')} />
        <button type="button" className={`ldj-tel__zona is-baixo${dica?.zona === 'rolar' ? ' is-dica' : ''}`} aria-label={G('rolar')} onPointerDown={() => agir('rolar')} />
        {fase.obstaculos.map((o, i) => {
          const x = xDe(o); if (x < -15 || x > 115) return null
          const perto = Math.abs(o.t - agora) <= 1
          return (
            <div key={i} className={`ldj-tel__obs is-${o.tipo}${resolvidos[i] ? ` is-${resolvidos[i]}` : ''}`} style={{ left: `${x}%` }}>
              {perto && !resolvidos[i] && <span className="ldj-tel__anel" style={{ '--f': Math.max(0, Math.min(1, (o.t - agora))) }} />}
              <img src={SPRITES[o.tipo]} alt="" draggable="false" />
            </div>
          )
        })}
        <img className={`ldj-tel__heroi is-${pose}`} src={SPRITES[pose]} alt="" draggable="false" />
      </div>
      <p className="ldj-tel__teclas">{G('teclas')}</p>

      <div className="ldj__acoes">
        {ultimoErro && estado !== 'fim' && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {estado === 'pronto' && <button type="button" className="lk-botao lk-botao--principal" onClick={() => agir('pular')}>{G('comecar')}</button>}
        {estado === 'fim' && !resultado && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {estado === 'fim' && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: resultado, flags: resultado ? fase.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
