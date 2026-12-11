// Ponto único de entrada do Álbum/Rolês/Férias no Santuário: pílulas, portal, tutorial, retorno com figurinha,
// figurinha do passeio guiado (gancho do Lote 4) e a volta dos bichinhos (tempo real, também offline).
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTama2Store } from '../../store/useTama2Store'
import { saidaLonga, A } from '../../engine/tamaAlbum'
import { formatarTempo, useAlbumI18n } from '../../engine/tamaAlbumI18n'
import { sfx } from '../../sfx'
import { ArtImg, useArteAlbum, useTeclasAlbum } from './albumBase'
import OverlayAlbum from './OverlayAlbum'
import OverlaySaidas from './OverlaySaidas'
import OverlayRetorno from './OverlayRetorno'
import '../../Tama2Album.css'

function Tutorial({ licao, onFim }) {
  const { t, tw } = useAlbumI18n()
  useTeclasAlbum({ ok: onFim, voltar: onFim })
  const album = licao === 'album'
  return (
    <div className="alb-backdrop alb-tut-bg" role="dialog" aria-modal="true">
      <div className="alb-tut">
        <h2 className="alb-placa">{album ? t('tama.tutorial.album.title') : tw('tutSaidasTitulo')}</h2>
        <ArtImg nome={album ? 'Icones/ic-album' : 'Icones/ic-roles'} className="alb-tut-ic" />
        <p>{tw(album ? 'tutAlbumCorpo' : 'tutSaidasCorpo')}</p>
        <button type="button" className="alb-btn alb-btn-ouro" onClick={onFim} autoFocus>{tw('entendi')}</button>
        <button type="button" className="alb-btn" onClick={onFim}>{tw('pular')}</button>
      </div>
    </div>
  )
}

export default function AlbumHost() {
  const { t, tw } = useAlbumI18n()
  useArteAlbum()
  const ui = useTama2Store((s) => s.albumUi)
  const abrir = useTama2Store((s) => s.abrirAlbumUi)
  const fechar = useTama2Store((s) => s.fecharAlbumUi)
  const album = useTama2Store((s) => s.album)
  const pets = useTama2Store((s) => s.pets)
  const retornos = useTama2Store((s) => s.retornosSaida)
  const vistos = useTama2Store((s) => s.tutorialsSeen)
  const dismiss = useTama2Store((s) => s.dismissTutorial)
  const atualizarSaidas = useTama2Store((s) => s.atualizarSaidas)
  const confirmarRetorno = useTama2Store((s) => s.confirmarRetornoSaida)
  const economiaUi = useTama2Store((s) => s.economiaUi)
  const marcarVistas = useTama2Store((s) => s.marcarFigurinhasVistas)
  const temPets = pets.length > 0
  const [agora, setAgora] = useState(() => Date.now())
  const [passeio, setPasseio] = useState(null)
  const [toast, setToast] = useState(null)

  // volta dos bichinhos: ao montar (offline) e a cada segundo
  useEffect(() => {
    if (!temPets) return undefined
    atualizarSaidas()
    const id = setInterval(() => { setAgora(Date.now()); atualizarSaidas() }, 1000)
    return () => clearInterval(id)
  }, [temPets, atualizarSaidas])

  // figurinha do passeio guiado: quando o passeio fecha com foto (estatisticas.ultimoPasseioGuiado muda)
  useEffect(() => {
    const conceder = (u) => {
      if (!u || !(u.fotos > 0)) return
      const r = useTama2Store.getState().concederFigurinhaPasseio(u.lugarId || 'pracinha')
      if (r?.nova) setPasseio({ fig: r.fig, paginaCompleta: r.paginaCompleta })
    }
    conceder(Date.now() - (useTama2Store.getState().estatisticas?.ultimoPasseioGuiado?.ms || 0) < 10 * 60000 ? useTama2Store.getState().estatisticas.ultimoPasseioGuiado : null)
    return useTama2Store.subscribe((s, prev) => {
      const u = s.estatisticas?.ultimoPasseioGuiado
      if (u && u !== prev.estatisticas?.ultimoPasseioGuiado) conceder(u)
    })
  }, [])

  useEffect(() => {
    const f = (e) => { setToast(e.detail); sfx.notificacao() }
    window.addEventListener('tama:album-toast', f)
    return () => window.removeEventListener('tama:album-toast', f)
  }, [])
  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(id)
  }, [toast])

  // sair do álbum (fechar ou ir para Rolês/Férias) apaga a bolinha "nova"
  const telaAnterior = useRef(null)
  useEffect(() => {
    if (telaAnterior.current === 'album' && ui?.tela !== 'album') marcarVistas()
    telaAnterior.current = ui?.tela || null
  }, [ui, marcarVistas])

  const aberto = Boolean(ui) || economiaUi
  const retornoAtual = !aberto && !passeio ? retornos[0] : null
  const licaoDe = ui ? (ui.tela === 'album' ? 'album' : 'saidas') : null
  const licao = licaoDe && !vistos?.[licaoDe] ? licaoDe : null

  const fora = pets.filter(saidaLonga).sort((a, b) => a.voltaEm - b.voltaEm)[0]
  const novidade = A.haNovidade(album)
  const fecharUi = useCallback(() => { sfx.fecharPainel(); fechar() }, [fechar])

  return (
    <>
      <button type="button" className="t2-pill is-clickable alb-pill" onClick={() => { sfx.abrirPainel(); abrir('album') }} title={t('tama.album.titulo')} aria-label={t('tama.album.titulo')}>
        <ArtImg nome="Icones/ic-album" className="alb-pill-ic" />
        {novidade && <ArtImg nome="UI/selo-novo" className="alb-pill-novo" />}
      </button>
      <button type="button" className="t2-pill is-clickable alb-pill" onClick={() => { sfx.abrirPainel(); abrir('roles') }} title={t('tama.roles.titulo')} aria-label={t('tama.roles.titulo')}>
        <ArtImg nome="Icones/ic-roles" className="alb-pill-ic" />
      </button>
      {fora && (
        <button type="button" className="t2-pill is-clickable alb-pill alb-pill-fora" onClick={() => { sfx.abrirPainel(); abrir(fora.saidaTipo === 'ferias' ? 'ferias' : 'roles') }}
          title={tw('voltoJa')} aria-label={`${tw('voltoJa')} ${formatarTempo(fora.voltaEm - agora)}`}>
          <ArtImg nome={fora.saidaTipo === 'ferias' ? 'Icones/ic-ferias' : 'Icones/ic-roles'} className="alb-pill-ic" />
          <span>{formatarTempo(fora.voltaEm - agora)}</span>
        </button>
      )}
      {createPortal(
        <>
          {licao && <Tutorial licao={licao} onFim={() => dismiss(licao, false)} />}
          {ui?.tela === 'album' && !licao && (
            <OverlayAlbum figurinhaId={ui.figurinhaId} onFechar={fecharUi} onSaida={(tipo, id) => abrir(tipo === 'ferias' ? 'ferias' : 'roles', { entradaId: id })} />
          )}
          {(ui?.tela === 'roles' || ui?.tela === 'ferias') && !licao && (
            <OverlaySaidas tipoInicial={ui.tela === 'ferias' ? 'ferias' : 'role'} entradaId={ui.entradaId} onFechar={fecharUi}
              onAlbum={(id) => abrir('album', { figurinhaId: id })} />
          )}
          {retornoAtual && (
            <OverlayRetorno retorno={retornoAtual} onContinuar={() => confirmarRetorno(retornoAtual.petUid, retornoAtual.entradaId)}
              onAbrirAlbum={() => { confirmarRetorno(retornoAtual.petUid, retornoAtual.entradaId); abrir('album', { figurinhaId: retornoAtual.entradaId }) }} />
          )}
          {passeio && !aberto && !retornoAtual && (
            <OverlayRetorno passeio={passeio} onContinuar={() => setPasseio(null)}
              onAbrirAlbum={() => { const id = passeio.fig.id; setPasseio(null); abrir('album', { figurinhaId: id }) }} />
          )}
          {toast && (
            <div className="alb-toast" role="status">
              {toast.icone && <ArtImg nome={toast.icone} className="alb-toast-ic" />}
              <span>{toast.texto}</span>
            </div>
          )}
        </>,
        document.body,
      )}
    </>
  )
}
