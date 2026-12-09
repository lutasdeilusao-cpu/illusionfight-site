// LDI Controller — janela com o QR Code, pra qualquer jogo.
// <PainelCelular onFechar={...} /> abre a sala (se ainda não tiver) e mostra o QR.
// Fecha sozinha quando o celular conecta.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { abrirSalaController, fecharSalaController, useController } from './host'
import { useLanguage } from '../../context/LanguageContext'
import './PainelCelular.css'

// TV (LG webOS, Samsung Tizen, Android/Google TV) conta como tela grande:
// é onde o celular como controle mais faz sentido
export const naTV = () => typeof navigator !== 'undefined' && /web0s|webos|tizen|smart-?tv|android tv|googletv|aft[a-z]|bravia|hbbtv/i.test(navigator.userAgent)
/** Tela grande (PC ou TV): mostra a opção de usar o celular como controle. */
export const noComputador = () => typeof window !== 'undefined' && (naTV() || Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches))

export default function PainelCelular({ onFechar }) {
  const c = useController()
  const { t } = useLanguage()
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
  const via = t(c.estado === 'p2p' ? 'ldiController.direto' : 'ldiController.pela_sala') + (c.latencia != null ? ` · ${c.latencia} ms` : '')
  return (
    <div className="ldicp-fundo" onClick={onFechar}>
      <div className="ldicp" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <h2>{t('ldiController.titulo')}</h2>
        {qr ? <img src={qr} alt={t('ldiController.qr_alt')} width="280" height="280" /> : <div className="ldicp-qr-vazio" />}
        <p>{t('ldiController.aponte')}</p>
        <p className="ldicp-link">{t('ldiController.ou_abra')} <b>{link?.replace(/^https?:\/\//, '')}</b></p>
        <p className="ldicp-estado">{c.ligado ? t('ldiController.conectado', { via }) : t(c.estado === 'caiu' ? 'ldiController.sem_conexao' : 'ldiController.esperando')}</p>
        <div className="ldicp-acoes">
          <button type="button" autoFocus onClick={onFechar}>{t('ldiController.fechar')}</button>
          {c.codigo && <button type="button" onClick={() => { fecharSalaController(); onFechar() }}>{t('ldiController.desligar')}</button>}
        </div>
      </div>
    </div>
  )
}
