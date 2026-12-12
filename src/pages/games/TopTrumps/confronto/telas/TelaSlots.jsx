// Tela de Seleção de Slots de Save (3 slots).
// Vazio = Novo jogo; Ocupado = Continuar / Apagar (com confirmação).
import { useState } from 'react'
import { apagarSlot, criarSaveVazio, listarSlots, salvarSlot } from '../save'
import useControle from '../useControle'
import TelaBase from './TelaBase'

function formatarData(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' })
  } catch {
    return '—'
  }
}

export default function TelaSlots({ onEntrarSlot, onVoltar, slotAtual = null, tt }) {
  const [slots, setSlots] = useState(() => listarSlots())
  // focoLinha: 0..2 = slots, 3 = botão Voltar
  const [focoLinha, setFocoLinha] = useState(0)
  // focoCol: 0 = Continuar/Novo, 1 = Apagar (quando ocupado)
  const [focoCol, setFocoCol] = useState(0)
  const [confirmarApagar, setConfirmarApagar] = useState(null)
  const [focoModal, setFocoModal] = useState(0) // 0 = Cancelar, 1 = Confirmar

  function recarregar() {
    setSlots(listarSlots())
  }

  function iniciarOuContinuar(item) {
    if (item.dados) {
      onEntrarSlot(item.slot, item.dados)
      return
    }
    const novo = salvarSlot(item.slot, criarSaveVazio())
    recarregar()
    onEntrarSlot(item.slot, novo)
  }

  function abrirApagar(slotNum) {
    setConfirmarApagar(slotNum)
    setFocoModal(0)
  }

  function executarApagar() {
    if (confirmarApagar == null) return
    apagarSlot(confirmarApagar)
    recarregar()
    setConfirmarApagar(null)
    setFocoCol(0)
  }

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (confirmarApagar != null) {
        if (acao === 'voltar') { setConfirmarApagar(null); return }
        if (acao === 'esquerda' || acao === 'direita' || acao === 'cima' || acao === 'baixo') {
          setFocoModal(v => (v === 0 ? 1 : 0))
          return
        }
        if (acao === 'confirmar') {
          if (focoModal === 1) executarApagar()
          else setConfirmarApagar(null)
        }
        return
      }

      if (acao === 'voltar') { onVoltar(); return }
      if (acao === 'cima') {
        setFocoLinha(l => (l - 1 + 4) % 4)
        setFocoCol(0)
      } else if (acao === 'baixo') {
        setFocoLinha(l => (l + 1) % 4)
        setFocoCol(0)
      } else if (acao === 'esquerda' || acao === 'direita') {
        if (focoLinha < 3 && slots[focoLinha]?.dados) {
          setFocoCol(c => (c === 0 ? 1 : 0))
        }
      } else if (acao === 'confirmar') {
        if (focoLinha === 3) { onVoltar(); return }
        const item = slots[focoLinha]
        if (!item) return
        if (item.dados && focoCol === 1) abrirApagar(item.slot)
        else iniciarOuContinuar(item)
      }
    },
  })

  const modalApagar = confirmarApagar != null && (
    <div className="cf-modal-fundo" role="dialog" aria-modal="true" aria-labelledby="st-apagar-titulo">
      <div className="st-moldura-painel st-modal-moldura">
        <h3 id="st-apagar-titulo" className="cf-modal-titulo">
          {tt('cf.slot_apagar_titulo', { n: confirmarApagar })}
        </h3>
        <p className="cf-modal-texto">{tt('cf.slot_apagar_texto')}</p>
        <div className="cf-acoes">
          <button
            type="button"
            className={`cf-btn cf-btn-sec${focoAtivo && focoModal === 0 ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFocoModal(0)) : undefined}
            onClick={() => setConfirmarApagar(null)}
          >
            {tt('cf.cancelar')}
          </button>
          <button
            type="button"
            className={`cf-btn${focoAtivo && focoModal === 1 ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFocoModal(1)) : undefined}
            onClick={executarApagar}
          >
            {tt('cf.slot_apagar_confirmar')}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <TelaBase
      titulo={tt('cf.slots_titulo')}
      className="st-slots"
      largo
      controleExterno
      modo={modo}
      mostrarVoltar
      onVoltar={onVoltar}
      tt={tt}
      extras={modalApagar}
      rodape={(
        <button
          type="button"
          className={`cf-btn cf-btn-sec st-shell-voltar${focoLinha === 3 && focoAtivo ? ' is-foco' : ''}`}
          onMouseEnter={modo === 'mouse' ? (() => setFocoLinha(3)) : undefined}
          onClick={onVoltar}
        >
          {tt('cf.voltar')}
        </button>
      )}
    >
      <div className="st-slots-grade">
        {slots.map((item, idx) => {
          const ocupado = Boolean(item.dados)
          const linhaAtiva = focoLinha === idx
          const atual = slotAtual === item.slot
          return (
            <div
              key={item.slot}
              className={`st-moldura-painel st-slot-card${linhaAtiva ? ' is-ativo' : ''}${atual ? ' is-atual' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => { setFocoLinha(idx); if (!ocupado) setFocoCol(0) }) : undefined}
            >
              <div className="st-slot-cabecalho">
                <span className="st-slot-num">{tt('cf.slot_n', { n: item.slot })}</span>
                {ocupado && (
                  <span className="st-slot-data">{formatarData(item.dados.atualizadoEm)}</span>
                )}
              </div>

              {ocupado ? (
                <div className="st-slot-stats">
                  <span>{tt('cf.slot_fichas', { n: item.dados.fichas || 0 })}</span>
                  <span>{tt('cf.slot_cartas', { n: item.dados.cartasIds?.length || 0 })}</span>
                </div>
              ) : (
                <p className="st-slot-vazio">{tt('cf.slot_vazio')}</p>
              )}

              <div className="st-slot-acoes">
                <button
                  type="button"
                  className={`cf-btn st-slot-btn${linhaAtiva && focoCol === 0 && focoAtivo ? ' is-foco' : ''}`}
                  onMouseEnter={modo === 'mouse' ? (() => { setFocoLinha(idx); setFocoCol(0) }) : undefined}
                  onClick={() => iniciarOuContinuar(item)}
                >
                  {ocupado ? tt('cf.slot_continuar') : tt('cf.slot_novo')}
                </button>
                {ocupado && (
                  <button
                    type="button"
                    className={`cf-btn cf-btn-sec st-slot-btn-apagar${linhaAtiva && focoCol === 1 && focoAtivo ? ' is-foco' : ''}`}
                    onMouseEnter={modo === 'mouse' ? (() => { setFocoLinha(idx); setFocoCol(1) }) : undefined}
                    onClick={() => abrirApagar(item.slot)}
                  >
                    {tt('cf.slot_apagar')}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </TelaBase>
  )
}
