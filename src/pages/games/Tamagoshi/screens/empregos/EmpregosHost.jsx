// Ponto de entrada dos empregos no Santuário: escuta 'tama:abrir-empregos' (botão Empregos da Carteira)
// e monta o OverlayEmprego num portal. Importar este módulo liga o botão (window.__TAMA_EMPREGOS__).
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTama2Store } from '../../store/useTama2Store'
import { sfx } from '../../sfx'
import OverlayEmprego from './OverlayEmprego'
import '../../Tama2Empregos.css'

if (typeof window !== 'undefined') window.__TAMA_EMPREGOS__ = true

export default function EmpregosHost() {
  const [aberto, setAberto] = useState(null) // { inicial }
  const fecharEconomia = useTama2Store((s) => s.fecharEconomia)
  const atualizar = useTama2Store((s) => s.atualizarEconomia)

  useEffect(() => {
    const abrir = (e) => { atualizar(); fecharEconomia(); sfx.abrirPainel(); setAberto({ inicial: e.detail?.id || null }) }
    window.addEventListener('tama:abrir-empregos', abrir)
    return () => window.removeEventListener('tama:abrir-empregos', abrir)
  }, [atualizar, fecharEconomia])

  if (!aberto) return null
  return createPortal(<OverlayEmprego inicial={aberto.inicial} onFechar={() => { sfx.fecharPainel(); setAberto(null) }} />, document.body)
}
