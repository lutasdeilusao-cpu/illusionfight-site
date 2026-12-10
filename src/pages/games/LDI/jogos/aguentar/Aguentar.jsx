// Aguentar (Lona): o treino do Mestre no saco de pancada. O saco balança e
// volta contra você em batidas. SEGURAR o botão (ou Espaço/A) levanta a guarda:
// bloqueia o impacto, mas gasta fôlego enquanto estiver segurando. Soltar
// recupera fôlego. Sem fôlego a guarda cai sozinha. Impacto sem guarda = dano.
// Aguentar todas as batidas com vida = passou. onFim({ ok, flags, ... }).
import { useCallback, useEffect, useRef, useState } from 'react'
import { TREINOS, SPRITES, FUNDO } from './dados'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './aguentar.css'

export default function Aguentar({ t, caso: casoId, onFim }) {
  const tr = TREINOS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.aguentar.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.aguentar.${k}`, o)
  const [estado, setEstado] = useState('pronto')
  const [s, setS] = useState(0)
  const [folego, setFolego] = useState(1)
  const [vida, setVida] = useState(tr.vida)
  const [guarda, setGuarda] = useState(false)
  const [flash, setFlash] = useState(null) // 'bloqueou' | 'tomou'
  const [ultimoErro, setUltimoErro] = useState(null) // 'sem_guarda' | 'sem_folego'
  const [dica, setDica] = useState(null) // { texto, alvo: 'guarda' | 'folego' }
  const r = useRef({ inicio: 0, ultimo: 0, folego: 1, vida: tr.vida, guarda: false, impactos: 0, quadro: 0 })

  const impactos = tr.batidas.length
  useEffect(() => {
    if (estado !== 'treino') return
    const passo = agora => {
      const v = r.current
      const tempo = (agora - v.inicio) / 1000, dt = Math.min(.05, (agora - (v.ultimo || agora)) / 1000); v.ultimo = agora
      // fôlego: segurando gasta, solto recupera; acabou = guarda cai
      v.folego = Math.max(0, Math.min(1, v.folego + (v.guarda ? -tr.gasto : tr.recupera) * dt))
      if (v.folego === 0 && v.guarda) { v.guarda = false; setGuarda(false) }
      // impacto na hora da batida
      while (v.impactos < impactos && tempo >= tr.batidas[v.impactos]) {
        if (v.guarda) { somEscolha(); setFlash('bloqueou') } else { v.vida -= 1; setFlash('tomou'); setUltimoErro(v.folego < 0.15 ? 'sem_folego' : 'sem_guarda'); setDica(null) }
        v.impactos += 1; setTimeout(() => setFlash(null), 260)
      }
      setS(tempo); setFolego(v.folego); setVida(v.vida)
      if (v.vida <= 0) { setEstado('fim'); return }
      if (v.impactos >= impactos) { setEstado('fim'); return }
      v.quadro = requestAnimationFrame(passo)
    }
    r.current.quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(r.current.quadro)
  }, [estado, tr, impactos])

  const segurar = useCallback(sim => {
    if (estado === 'pronto' && sim) { r.current = { ...r.current, inicio: performance.now(), ultimo: 0, folego: 1, vida: tr.vida, impactos: 0 }; setEstado('treino'); return }
    if (estado !== 'treino') return
    const pode = sim && r.current.folego > 0.05
    r.current.guarda = pode; setGuarda(pode)
  }, [estado, tr])

  useEffect(() => {
    const desce = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !document.querySelector('.ld-pausa, .ld-opcoes')) { e.preventDefault(); e.stopPropagation(); segurar(true) } }
    const sobe = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); segurar(false) } }
    window.addEventListener('keydown', desce, true); window.addEventListener('keyup', sobe, true)
    return () => { window.removeEventListener('keydown', desce, true); window.removeEventListener('keyup', sobe, true) }
  }, [segurar])

  // o saco vem na sua direção a cada batida (fase 0→1 até o impacto)
  const prox = tr.batidas.find(b => b > s) ?? tr.batidas[impactos - 1]
  const ant = [...tr.batidas].reverse().find(b => b <= s) ?? 0
  const fase = estado === 'treino' ? Math.min(1, (s - ant) / Math.max(.2, prox - ant)) : 0
  const venceu = estado === 'fim' && vida > 0
  // dica: diz por que a última pancada entrou (guarda baixa ou sem fôlego) e o que fazer
  const darDica = () => setDica({ texto: G(`dica_${ultimoErro}`), alvo: ultimoErro === 'sem_folego' ? 'folego' : 'guarda' })
  const reiniciar = () => { setDica(null); setEstado('pronto'); setS(0); setFolego(1); setVida(tr.vida); setGuarda(false) }

  return (
    <div className="ldj ldj-agu" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('vida', { n: Math.max(0, vida) })}</span>
      </header>
      <p className="ldj__dica">{estado === 'fim' ? (venceu ? T('venceu') : T('perdeu')) : estado === 'pronto' ? T('intro') : dica ? dica.texto : G('instrucao')}</p>
      <div className={`ldj-agu__sala${flash ? ` is-${flash}` : ''}`} style={{ backgroundImage: `url(${tr.fundo || FUNDO})` }}>
        <img className={`ldj-agu__saco${tr.sprite ? ' is-avanco' : ''}`} src={tr.sprite || SPRITES.saco} alt="" draggable="false" style={{ '--f': fase }} />
        <div className={`ldj-agu__folego${dica?.alvo === 'folego' ? ' is-dica' : ''}`} aria-hidden="true"><i style={{ '--v': folego }} /></div>
      </div>
      <div className="ldj__acoes">
        {estado !== 'fim' && (
          <button type="button" className={`lk-botao lk-botao--principal ldj-agu__guarda${guarda ? ' is-on' : ''}${dica?.alvo === 'guarda' ? ' is-dica' : ''}`}
            data-segurar onPointerDown={() => segurar(true)} onPointerUp={() => segurar(false)} onPointerLeave={() => segurar(false)} onContextMenu={e => e.preventDefault()}>
            {G(estado === 'pronto' ? 'comecar' : 'guarda')}
          </button>
        )}
        {ultimoErro && estado === 'treino' && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {estado === 'fim' && !venceu && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {estado === 'fim' && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: venceu, flags: venceu ? tr.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
