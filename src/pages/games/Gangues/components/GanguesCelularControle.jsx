// Botão "Celular como controle" (só no computador/TV) + QR Code.
// Ao ligar, o analógico e os botões de toque somem da tela (classe
// html.ldi-celular-controle) e o celular vira o controle.
// Plano: docs/Games/Gangues/PLANO_DESKTOP.md §7.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { abrirSalaController, fecharSalaController, useController } from '../../../../lib/ldiController/host'
import { noComputador } from '../../../../lib/ldiController/PainelCelular'
import { useLanguage } from '../../../../context/LanguageContext'
import './GanguesCelularControle.css'

// noMenu: vira um botão igual aos do menu do título (gk-botao), em vez do flutuante.
export default function GanguesCelularControle({ noMenu = false }) {
  const c = useController()
  const { t } = useLanguage()
  const [aberto, setAberto] = useState(false)
  const [qr, setQr] = useState(null)
  const link = c.codigo ? `${location.origin}/c/${c.codigo}` : null

  useEffect(() => { if (link) QRCode.toDataURL(link, { margin: 1, width: 280 }).then(setQr) }, [link])
  // celular conectou: fecha o painel sozinho
  useEffect(() => { if (c.ligado) setAberto(false) }, [c.ligado])

  if (!noComputador()) return null

  const abrir = () => { abrirSalaController(); setAberto(true) }
  if (noMenu) return <>
    <button type="button" className="gk-botao" onClick={abrir}>{t(c.ligado ? 'ldiController.conectado_botao' : 'ldiController.botao')}</button>
    {aberto && painel()}
  </>

  if (c.ligado && !aberto) return (
    <button className="gcc-pilula" onClick={() => setAberto(true)} title={t('ldiController.conectado_botao')}>
      📱 {t(c.estado === 'p2p' ? 'ldiController.direto' : 'ldiController.pela_sala')}{c.latencia != null && ` · ${c.latencia} ms`}
    </button>
  )

  return <>
    {!aberto && <button className="gcc-abrir" onClick={abrir}>{t('ldiController.botao')}</button>}
    {aberto && painel()}
  </>

  function painel() {
    return (
      <div className="gcc-fundo" onClick={() => setAberto(false)}>
        <div className="gcc-painel" onClick={e => e.stopPropagation()}>
          <h2>{t('ldiController.titulo')}</h2>
          {qr ? <img src={qr} alt={t('ldiController.qr_alt')} width="280" height="280" /> : <div className="gcc-qr-vazio" />}
          <p>{t('ldiController.aponte')}</p>
          <p className="gcc-codigo">{t('ldiController.ou_abra')} <b>{link?.replace(/^https?:\/\//, '')}</b></p>
          <p className="gcc-estado">{c.ligado ? t('ldiController.conectado', { via: t(c.estado === 'p2p' ? 'ldiController.direto' : 'ldiController.pela_sala') }) : t(c.estado === 'caiu' ? 'ldiController.sem_conexao' : 'ldiController.esperando')}</p>
          <div className="gcc-acoes">
            <button onClick={() => setAberto(false)}>{t('ldiController.fechar')}</button>
            {c.codigo && <button onClick={() => { fecharSalaController(); setAberto(false) }}>{t('ldiController.desligar')}</button>}
          </div>
        </div>
      </div>
    )
  }
}
