import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { focarPrimeiro } from '../controle/lendasControle'
import { PV_MAX, CUSTO_RECUPERAR, PRECO_POCAO, CURA_POCAO } from '../batalha/bolso'
import icoDiario from '../assets/ui/icone-diario.webp'
import icoBolso from '../assets/ui/icone-bolso.webp'
import icoLuta from '../assets/ui/icone-luta.webp'
import icoSair from '../assets/ui/icone-sair.webp'
import icoOpcoes from '../assets/ui/icone-opcoes.webp'
import '../styles/opcoes.css'

// Menu de pausa (☰ na barra; M / Esc / Start): um quadro no meio da tela com
// tudo que antes ficava espalhado pela página — diário, bolso (PV, grana,
// poções e o ponto de recuperação), tempo do quadro, sair e, só no servidor de
// desenvolvimento, a vitória automática.
// O pé da página fica livre: nada cobre a leitura.
// "Voltar aos games" sai direto pro catálogo do site (QA-03, relatório da
// Fernanda, 10/12/2026: o SAIR só voltava pra tela de título do jogo).
export default function MenuPausa({ t, bolso, itens = [], onBolso, tempo, onTempo, auto, onAuto, onDiario, onOpcoes, onBatalhas, onSair, onFechar, onVoltarEscolha }) {
  const navigate = useNavigate()
  const { pv, grana, pocoes } = bolso || {}
  const cheio = pv >= PV_MAX
  // seletor nasce no Continuar; Esc/B fecha. Só ao ABRIR (onFechar muda a
  // cada render de quem abre e o seletor voltava pro topo sozinho)
  const fecharRef = useRef(onFechar)
  fecharRef.current = onFechar
  useEffect(() => {
    const tm = setTimeout(() => focarPrimeiro('.ld-pausa__continuar'), 150)
    const h = e => { if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') { e.preventDefault(); e.stopPropagation(); fecharRef.current() } }
    window.addEventListener('keydown', h, true)
    return () => { clearTimeout(tm); window.removeEventListener('keydown', h, true) }
  }, [])

  return (
    <motion.div className="ld-pausa" role="dialog" aria-label={t('games.ldi.pausa.titulo')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
      <motion.div className="lk-painel ld-pausa__caixa" initial={{ scale: 0.92, rotate: -1.5 }} animate={{ scale: 1, rotate: 0 }} onClick={e => e.stopPropagation()}>
        <h2 className="ld-pausa__titulo">{t('games.ldi.pausa.titulo')}</h2>
        <button type="button" className="lk-botao lk-botao--principal ld-pausa__continuar" onClick={onFechar}>{t('games.ldi.pausa.continuar')}</button>
        {onVoltarEscolha && <button type="button" className="lk-botao lk-botao--papel" onClick={onVoltarEscolha}>{t('games.ldi.jogo.voltar_escolha')}</button>}
        {onDiario && <button type="button" className="lk-botao lk-botao--papel" onClick={onDiario}><img src={icoDiario} alt="" />{t('games.ldi.jogo.diario')}</button>}

        {bolso && (
          <section className="ld-pausa__bolso">
            <p className="ld-pausa__linha"><img src={icoBolso} alt="" /><span>❤ {pv}/{PV_MAX}</span><span>$ {grana}</span><span>⚗ {pocoes}</span></p>
            <div className="ld-pausa__pv"><i style={{ '--v': pv / PV_MAX }} /></div>
            <button type="button" className="lk-botao lk-botao--papel" disabled={cheio || grana < CUSTO_RECUPERAR} onClick={() => onBolso({ pv: PV_MAX, grana: grana - CUSTO_RECUPERAR })}>{t('games.ldi.bolso.recuperar', { n: CUSTO_RECUPERAR })}</button>
            <div className="ld-pausa__dupla">
              <button type="button" className="lk-botao lk-botao--papel" disabled={cheio || pocoes < 1} onClick={() => onBolso({ pv: Math.min(PV_MAX, pv + CURA_POCAO), pocoes: pocoes - 1 })}>{t('games.ldi.bolso.usar', { n: CURA_POCAO })}</button>
              <button type="button" className="lk-botao lk-botao--papel" disabled={grana < PRECO_POCAO} onClick={() => onBolso({ grana: grana - PRECO_POCAO, pocoes: pocoes + 1 })}>{t('games.ldi.bolso.comprar', { n: PRECO_POCAO })}</button>
            </div>
            {itens.length > 0 && (
              <ul className="ld-pausa__itens" aria-label="Itens no bolso">
                {itens.map(id => <li key={id}>{id.replace(/_/g, ' ')}</li>)}
              </ul>
            )}
          </section>
        )}

        <div className="ld-pausa__dupla">
          <button type="button" className="lk-botao lk-botao--papel" onClick={onTempo}>{t('games.ldi.jogo.tempo_quadro', { s: tempo })}</button>
          {onAuto && <button type="button" className={`lk-botao lk-botao--papel${auto ? ' is-on' : ''}`} onClick={onAuto} aria-pressed={auto}><img src={icoLuta} alt="" />{t(auto ? 'games.ldi.pausa.auto_on' : 'games.ldi.pausa.auto_off')}</button>}
        </div>
        {onBatalhas && <button type="button" className="lk-botao lk-botao--papel" onClick={onBatalhas}>{t('games.ldi.pistas.batalhas')}</button>}
        {onOpcoes && <button type="button" className="lk-botao lk-botao--papel" onClick={onOpcoes}><img src={icoOpcoes} alt="" />{t('games.ldi.opcoes.titulo')}</button>}
        <button type="button" className="lk-botao lk-botao--papel" data-qa="sair" onClick={onSair}><img src={icoSair} alt="" />{t('games.ldi.jogo.sair')}</button>
        <button type="button" className="lk-botao lk-botao--papel" onClick={() => navigate('/games')}>{t('games.ldi.pausa.sair_games')}</button>
        <p className="ld-pausa__salvo">{t('games.ldi.pausa.salvo')}</p>
      </motion.div>
    </motion.div>
  )
}
