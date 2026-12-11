// Retorno de rolê/férias e figurinha nova de passeio: cartão em tamanho médio, prêmios e Continuar.
import { A, BONUS_PAGINA_MESADA, BONUS_PAGINA_TRABALHO } from '../../engine/tamaAlbum'
import { useAlbumI18n } from '../../engine/tamaAlbumI18n'
import { sfx } from '../../sfx'
import { useEffect } from 'react'
import CartaoFigurinha from './CartaoFigurinha'
import { ArtImg, Folha, useTeclasAlbum } from './albumBase'
import { useTama2Store } from '../../store/useTama2Store'

/** retorno = { petUid, nomePet, tipo, entradaId, paginaCompleta, bonusMesada, bonusTrabalho } | passeio = { fig, paginaCompleta } */
export default function OverlayRetorno({ retorno = null, passeio = null, onContinuar, onAbrirAlbum }) {
  const { t, tw } = useAlbumI18n()
  const album = useTama2Store((s) => s.album)
  const entrada = retorno ? A.achar(retorno.entradaId) : null
  const fig = passeio ? passeio.fig : A.achaFigurinha(album, retorno?.entradaId)
  const completa = passeio ? passeio.paginaCompleta : retorno?.paginaCompleta
  useEffect(() => { sfx.notificacao() }, [])
  useTeclasAlbum({ ok: onContinuar, voltar: onContinuar })

  const bonus = retorno ? { mesada: retorno.bonusMesada, trabalho: retorno.bonusTrabalho } : completa ? { mesada: BONUS_PAGINA_MESADA, trabalho: BONUS_PAGINA_TRABALHO } : { mesada: 0, trabalho: 0 }
  const titulo = retorno ? t('tama.retorno.titulo') : t('tama.album.nova')
  const texto = retorno
    ? (entrada ? t('tama.ferias.voltou', { pet: retorno.nomePet, destino: t(entrada.nomeKey) }) : t('tama.retorno.titulo'))
    : t(completa ? 'tama.album.paginaCompleta' : 'tama.album.nova')
  const legenda = fig ? (A.achar(fig.id) ? t(A.achar(fig.id).legendaKey) : t(`tama.passeio.lugar.${String(fig.cenario).replace('passeio-', '')}`)) : ''
  return (
    <Folha titulo={titulo} onFechar={onContinuar} fecharRotulo={tw('fechar')} className="alb-retorno-folha">
      <p className="alb-retorno-texto">{texto}</p>
      {fig && (
        <div className="alb-retorno-cartao">
          <CartaoFigurinha fig={fig} legenda={legenda} className="is-grande" />
          <ArtImg nome="UI/selo-novo" className="alb-selo alb-selo-grande" />
        </div>
      )}
      {completa && retorno && <p className="alb-retorno-festa">{t('tama.album.paginaCompleta')}</p>}
      {(bonus.mesada > 0 || bonus.trabalho > 0) && <p className="alb-retorno-bonus">{t('tama.retorno.bonus', bonus)}</p>}
      <div className="alb-rodape">
        {fig && <button type="button" className="alb-btn" onClick={onAbrirAlbum}>{tw('abrirAlbum')}</button>}
        <button type="button" className="alb-btn alb-btn-ouro" onClick={onContinuar} autoFocus>{t('tama.tutorial.continue')}</button>
      </div>
    </Folha>
  )
}
