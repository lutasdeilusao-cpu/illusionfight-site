// LDI Controller — janela com o QR Code, pra qualquer jogo.
// <PainelCelular onFechar={...} /> abre a sala (se ainda não tiver) e mostra o QR.
// Fecha sozinha quando o celular conecta.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { abrirSalaController, fecharSalaController, useController } from './host'
import './PainelCelular.css'

// TV (LG webOS, Samsung Tizen, Android/Google TV) conta como tela grande:
// é onde o celular como controle mais faz sentido
export const naTV = () => typeof navigator !== 'undefined' && /web0s|webos|tizen|smart-?tv|android tv|googletv|aft[a-z]|bravia|hbbtv/i.test(navigator.userAgent)
/** Tela grande (PC ou TV): mostra a opção de usar o celular como controle. */
export const noComputador = () => typeof window !== 'undefined' && (naTV() || Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches))

export default function PainelCelular({ onFechar }) {
  const c = useController()
  const [qr, setQr] = useState(null)
  useEffect(() => { abrirSalaController() }, [])
  const link = c.codigo ? `${location.origin}/c/${c.codigo}` : null
  useEffect(() => { if (link) QRCode.toDataURL(link, { margin: 1, width: 280 }).then(setQr) }, [link])
  const [jaLigado] = useState(c.ligado)
  useEffect(() => { if (c.ligado && !jaLigado) onFechar() }, [c.ligado])
  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onFechar() } }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [onFechar])
  const via = c.estado === 'p2p' ? 'direto' : 'pela sala'
  return (
    <div className="ldicp-fundo" onClick={onFechar}>
      <div className="ldicp" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <h2>Use o celular como controle</h2>
        {qr ? <img src={qr} alt="QR Code do controle" width="280" height="280" /> : <div className="ldicp-qr-vazio" />}
        <p>Aponte a câmera do celular pro QR Code.</p>
        <p className="ldicp-link">Ou abra <b>{link?.replace(/^https?:\/\//, '')}</b></p>
        <p className="ldicp-estado">{c.ligado ? `✅ Conectado (${via}${c.latencia != null ? ` · ${c.latencia} ms` : ''})` : c.estado === 'caiu' ? '⚠️ Sem conexão com a sala…' : '⏳ Esperando o celular…'}</p>
        <div className="ldicp-acoes">
          <button type="button" autoFocus onClick={onFechar}>Fechar</button>
          {c.codigo && <button type="button" onClick={() => { fecharSalaController(); onFechar() }}>Desligar controle</button>}
        </div>
      </div>
    </div>
  )
}
