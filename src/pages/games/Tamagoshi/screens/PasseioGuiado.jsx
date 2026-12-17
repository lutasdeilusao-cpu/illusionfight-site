// Entrada do passeio: seletor "Passear junto (Pracinha)" x "Deixar ir sozinho" (OverlayPasseio da Unity)
// e, escolhido o modo guiado, o mapa. `onSozinho` mantém o passeio automático já existente.
import { useEffect, useState } from 'react'
import { useTama2Store } from '../store/useTama2Store'
import { limitePasseios, passeiosPremiadosHoje, podePassearGuiado } from '../store/passeioGuiado'
import { usePasseioTextos } from '../engine/passeioTextos'
import { tamaAsset } from '../engine/tamaAssets'
import { sfx } from '../sfx'
import PasseioMapa from './PasseioMapa'
import '../PasseioGuiado.css'

export default function PasseioGuiado({ open, onClose, onSozinho }) {
  const { t, tSite, pronto } = usePasseioTextos()
  const [modo, setModo] = useState('escolha') // escolha | mapa
  const pet = useTama2Store((s) => s.pets[s.activeIndex])
  const premiados = useTama2Store(passeiosPremiadosHoje)
  const upgrades = useTama2Store((s) => s.upgrades)
  const iniciar = useTama2Store((s) => s.iniciarPasseioGuiado)
  const [erro, setErro] = useState(false)
  const limite = limitePasseios(upgrades)
  const pode = podePassearGuiado(pet)

  useEffect(() => { if (!open) { setModo('escolha'); setErro(false) } }, [open])
  useEffect(() => {
    if (!open || modo !== 'escolha') return undefined
    sfx.abrirPainel()
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sfx.fecharPainel(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, modo, onClose])

  if (!open) return null

  if (modo === 'mapa') {
    return (
      <div className="tpg-tela" data-testid="passeio-tela">
        <PasseioMapa lugarId="pracinha" onTerminar={() => { onClose() }} />
      </div>
    )
  }

  const juntar = () => {
    if (!pode || !iniciar()) { sfx.erro(); setErro(true); return }
    sfx.confirmar()
    setModo('mapa')
  }
  const art = tamaAsset('UI/painel')
  return (
    <div className="tpg-tela" data-testid="passeio-escolha" style={{ '--tpg-painel': art ? `url(${art})` : 'none', '--tpg-botao': `url(${tamaAsset('UI/botao-normal')})`, '--tpg-botao-foco': `url(${tamaAsset('UI/botao-foco')})` }}>
      <div className="tpg-modal is-escolha" role="dialog" aria-modal="true" aria-labelledby="tpg-esc-t" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
        {pronto && (
          <div className="tpg-folha">
            <h2 id="tpg-esc-t">{t('escolhaTitulo')}</h2>
            <button type="button" className="tpg-principal" onClick={juntar} disabled={!pode && erro} data-testid="passeio-junto">{t('modoJunto')}</button>
            <button type="button" className="tpg-btn is-grande" onClick={() => { sfx.clique(); onClose(); onSozinho?.() }} data-testid="passeio-sozinho">{t('modoSozinho')}</button>
            <p className="tpg-status">{tSite(premiados >= limite ? 'tama.economia.semPresentes' : 'tama.economia.presentesHoje', { n: premiados, max: limite })}</p>
            {(!pode || erro) && <p className="tpg-erro">{t('semEnergia')}</p>}
            <button type="button" className="tpg-btn" onClick={() => { sfx.fecharPainel(); onClose() }}>{t('cancelar')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
