// Ponto único de entrada da economia de trabalho no Santuário: pílula do saldo + Carteira + Loja Premium + tutorial.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTama2Store } from '../store/useTama2Store'
import { useTamaEconomiaI18n } from '../engine/tamaEconomiaI18n'
import { tamaAsset } from '../engine/tamaAssets'
import { sfx } from '../sfx'
import Carteira from './Carteira'
import LojaPremium from './LojaPremium'
import '../Tama2Economia.css'

/** Teclado + controle da folha aberta. Captura antes do Santuário para ele não reagir por baixo. */
export function useTeclasEconomia(h) {
  const ref = useRef(h)
  ref.current = h
  useEffect(() => {
    const MAPA = { ArrowUp: 'cima', w: 'cima', ArrowDown: 'baixo', s: 'baixo', ArrowLeft: 'esq', a: 'esq', ArrowRight: 'dir', d: 'dir', Enter: 'ok', ' ': 'ok', Escape: 'voltar', Backspace: 'voltar' }
    const onKey = (e) => {
      const k = MAPA[e.key] || MAPA[e.key.toLowerCase?.()]
      if (!k) return
      e.preventDefault(); e.stopImmediatePropagation()
      ref.current[k]?.()
    }
    window.addEventListener('keydown', onKey, true)
    let raf = 0
    const antes = {}
    let ult = 0
    const poll = () => {
      const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean)
      if (pad) {
        const novo = (i) => { const d = Boolean(pad.buttons[i]?.pressed); const r = d && !antes[i]; antes[i] = d; return r }
        const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, agora = performance.now()
        const eixo = (c) => c && agora - ult > 220 && (ult = agora)
        if (novo(12) || eixo(ay < -0.65)) ref.current.cima?.()
        else if (novo(13) || eixo(ay > 0.65)) ref.current.baixo?.()
        else if (novo(14) || eixo(ax < -0.65)) ref.current.esq?.()
        else if (novo(15) || eixo(ax > 0.65)) ref.current.dir?.()
        if (novo(0)) ref.current.ok?.()
        if (novo(1)) ref.current.voltar?.()
        if (novo(4)) ref.current.esq?.()
        if (novo(5)) ref.current.dir?.()
      }
      raf = requestAnimationFrame(poll)
    }
    raf = requestAnimationFrame(poll)
    return () => { window.removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf) }
  }, [])
}

export function Arte({ nome, className = '' }) {
  const [falhou, setFalhou] = useState(false)
  const src = tamaAsset(falhou ? 'Icones/st-moeda' : nome)
  return src ? <img className={className} src={src} alt="" aria-hidden="true" onError={() => setFalhou(true)} /> : null
}

export function IconeItem({ icone }) {
  return <span className="tec-icone"><Arte nome={`Icones/${icone}`} /></span>
}

export const IconeMesada = () => <Arte nome="Icones/st-moeda" className="tec-ic" />
export const IconeTrabalho = () => <Arte nome="Icones/ic-trabalho" className="tec-ic" />

function TutorialEconomia({ licao, onFim }) {
  const { tw } = useTamaEconomiaI18n()
  useTeclasEconomia({ ok: onFim, voltar: onFim })
  const c = licao === 'loja' ? 'tutLoja' : 'tutCarteira'
  return (
    <div className="tec-backdrop tec-tut-bg" role="dialog" aria-modal="true">
      <div className="tec-tut">
        <div className="tec-tut-demo" aria-hidden="true"><IconeMesada /><span>→</span><IconeTrabalho /></div>
        <h2>{tw(`${c}Titulo`)}</h2>
        <p>{tw(`${c}Corpo`)}</p>
        <button type="button" className="tec-btn tec-btn-ouro" onClick={onFim} autoFocus>{tw('entendi')}</button>
        <button type="button" className="tec-btn tec-btn-ghost" onClick={onFim}>{tw('pular')}</button>
      </div>
    </div>
  )
}

export default function EconomiaTrabalhoHost() {
  const { t } = useTamaEconomiaI18n()
  const ui = useTama2Store((s) => s.economiaUi)
  const moedas = useTama2Store((s) => s.moedas)
  const saldo = useTama2Store((s) => s.trabalho.saldo)
  const vistos = useTama2Store((s) => s.tutorialsSeen)
  const abrir = useTama2Store((s) => s.abrirEconomia)
  const fechar = useTama2Store((s) => s.fecharEconomia)
  const atualizar = useTama2Store((s) => s.atualizarEconomia)
  const dismiss = useTama2Store((s) => s.dismissTutorial)
  const temPets = useTama2Store((s) => s.pets.length > 0)

  useEffect(() => {
    if (!temPets) return undefined
    atualizar()
    const id = setInterval(atualizar, 30000)
    return () => clearInterval(id)
  }, [temPets, atualizar])

  // Arte de UI da Unity como variáveis CSS (9-slice no CSS; URL vem do tamaAsset: R2 em produção, cache local em dev).
  useEffect(() => {
    const raiz = document.documentElement.style
    for (const [v, n] of [['painel', 'UI/painel'], ['botao', 'UI/botao-normal'], ['foco', 'UI/botao-foco'], ['faixa', 'UI/faixa-aviso'], ['abas', 'UI/faixa-abas']]) {
      const u = tamaAsset(n)
      if (u) raiz.setProperty(`--tec-${v}`, `url("${u}")`)
    }
  }, [])

  const licao = ui && !vistos?.[`economia_${ui}`] ? ui : null
  void moedas

  return (
    <>
      <button
        type="button"
        className="t2-pill is-coin is-clickable tec-pill"
        onClick={() => { sfx.clique(); abrir('carteira') }}
        title={t('tama.trabalho.carteira')}
        aria-label={t('tama.trabalho.carteira')}
      >
        <IconeTrabalho /> {saldo}
      </button>
      {createPortal(
        <>
          {ui === 'carteira' && !licao && <Carteira onClose={() => { sfx.fecharPainel(); fechar() }} onLoja={() => abrir('loja')} />}
          {ui === 'loja' && !licao && <LojaPremium onVoltar={() => abrir('carteira')} onSair={() => { sfx.fecharPainel(); fechar() }} />}
          {licao && <TutorialEconomia licao={licao} onFim={() => dismiss(`economia_${licao}`, false)} />}
        </>,
        document.body
      )}
    </>
  )
}
