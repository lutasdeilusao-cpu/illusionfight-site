// Botão "Celular como controle" (só no computador/TV) + QR Code.
// Ao ligar, o analógico e os botões de toque somem da tela (classe
// html.ldi-celular-controle) e o celular vira o controle.
// Plano: docs/Games/Gangues/PLANO_DESKTOP.md §7.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { abrirSalaController, fecharSalaController, useController } from '../../../../lib/ldiController/host'
import { noComputador } from '../../../../lib/ldiController/PainelCelular'
import './GanguesCelularControle.css'

// noMenu: vira um botão igual aos do menu do título (gk-botao), em vez do flutuante.
export default function GanguesCelularControle({ noMenu = false }) {
  const c = useController()
  const [aberto, setAberto] = useState(false)
  const [qr, setQr] = useState(null)
  const link = c.codigo ? `${location.origin}/c/${c.codigo}` : null

  useEffect(() => { if (link) QRCode.toDataURL(link, { margin: 1, width: 280 }).then(setQr) }, [link])
  // celular conectou: fecha o painel sozinho
  useEffect(() => { if (c.ligado) setAberto(false) }, [c.ligado])

  if (!noComputador()) return null

  const abrir = () => { abrirSalaController(); setAberto(true) }
  if (noMenu) return <>
    <button type="button" className="gk-botao" onClick={abrir}>{c.ligado ? `📱 Celular conectado` : '📱 Celular como controle'}</button>
    {aberto && painel()}
  </>

  if (c.ligado && !aberto) return (
    <button className="gcc-pilula" onClick={() => setAberto(true)} title="Celular conectado">
      📱 {c.estado === 'p2p' ? 'direto' : 'pela sala'}{c.latencia != null && ` · ${c.latencia} ms`}
    </button>
  )

  return <>
    {!aberto && <button className="gcc-abrir" onClick={abrir}>📱 Celular como controle</button>}
    {aberto && painel()}
  </>

  function painel() {
    return (
      <div className="gcc-fundo" onClick={() => setAberto(false)}>
        <div className="gcc-painel" onClick={e => e.stopPropagation()}>
          <h2>Use o celular como controle</h2>
          {qr ? <img src={qr} alt="QR Code do controle" width="280" height="280" /> : <div className="gcc-qr-vazio" />}
          <p>Aponte a câmera do celular pro QR Code.</p>
          <p className="gcc-codigo">Ou abra <b>{link?.replace(/^https?:\/\//, '')}</b></p>
          <p className="gcc-estado">{c.ligado ? `✅ Conectado (${c.estado === 'p2p' ? 'direto' : 'pela sala'})` : c.estado === 'caiu' ? '⚠️ Sem conexão com a sala…' : '⏳ Esperando o celular…'}</p>
          <div className="gcc-acoes">
            <button onClick={() => setAberto(false)}>Fechar</button>
            {c.codigo && <button onClick={() => { fecharSalaController(); setAberto(false) }}>Desligar controle</button>}
          </div>
        </div>
      </div>
    )
  }
}
