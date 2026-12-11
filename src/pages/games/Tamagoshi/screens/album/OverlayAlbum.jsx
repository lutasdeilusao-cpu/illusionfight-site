// Álbum de figurinhas (OverlayAlbum.cs + OverlayCartaoGrande), redesenhado para retrato:
// grade de 2 colunas (3 no desktop), deslizar/setas troca a página (12 meses + Passeios), cartão grande em tela cheia.
import { useEffect, useMemo, useState } from 'react'
import { useTama2Store } from '../../store/useTama2Store'
import { mesAlbum } from '../../store/tamaAlbumStore'
import { A, QUANTIDADE_MOLDURAS, LIMITE_FIGURINHAS_PASSEIO, paginaMes } from '../../engine/tamaAlbum'
import { useAlbumI18n } from '../../engine/tamaAlbumI18n'
import { getCriaturaById } from '../../data/tama2Catalog'
import { sfx } from '../../sfx'
import CartaoFigurinha from './CartaoFigurinha'
import { ArtImg, Folha, useDeslizar, useTeclasAlbum } from './albumBase'

const PAGINAS = 13

function useColunas() {
  const [cols, setCols] = useState(() => (typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches ? 3 : 2))
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const f = () => setCols(mq.matches ? 3 : 2)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return cols
}

export function nomeFigurinha(t, fig) {
  const e = A.achar(fig.id)
  return e ? t(e.nomeKey) : t(`tama.passeio.lugar.${String(fig.cenario).replace('passeio-', '')}`)
}

export default function OverlayAlbum({ onFechar, figurinhaId = null, onSaida }) {
  const { t, tw, locale } = useAlbumI18n()
  const album = useTama2Store((s) => s.album)
  const trocarMoldura = useTama2Store((s) => s.trocarMolduraAlbum)
  const resgatar = useTama2Store((s) => s.resgatarPaginaCompleta)
  const cols = useColunas()
  const inicial = figurinhaId ? A.achaFigurinha(album, figurinhaId) : null
  const [pagina, setPagina] = useState(() => (inicial?.origem === 'passeio' ? 13 : A.achar(figurinhaId)?.mes || mesAlbum()))
  const [foco, setFoco] = useState(0)
  const [grande, setGrande] = useState(null) // { i, previa }
  const [aviso, setAviso] = useState('')
  const mesAtual = mesAlbum()

  const todas = useMemo(
    () => album.figurinhas.filter((f) => f.origem === 'passeio' || A.achar(f.id)),
    [album.figurinhas],
  )

  useEffect(() => {
    if (!aviso) return undefined
    const id = setTimeout(() => setAviso(''), 2600)
    return () => clearTimeout(id)
  }, [aviso])
  useEffect(() => {
    if (inicial) setGrande({ i: Math.max(0, todas.findIndex((f) => f.id === inicial.id)), previa: false })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const passeio = pagina === 13
  const paginaId = passeio ? 'passeio' : paginaMes(pagina)
  const itens = passeio
    ? A.figurinhasPasseio(album).slice().reverse().map((fig) => ({ fig, entrada: null }))
    : A.doMes(pagina).map((entrada) => ({ entrada, fig: A.achaFigurinha(album, entrada.id) }))
  const obtidas = itens.filter((x) => x.fig).length
  const meta = passeio ? LIMITE_FIGURINHAS_PASSEIO : 6
  const completaSemPremio = A.paginaCompleta(album, paginaId) && !album.paginasPremiadas.includes(paginaId)
  const titulo = passeio ? t('tama.album.passeios') : t(`tama.meses.${pagina}`)

  const irPagina = (d) => { sfx.swipe(); setPagina((p) => ((p - 1 + d + PAGINAS) % PAGINAS) + 1); setFoco(0) }
  const abrirItem = (x) => {
    if (x.fig) { sfx.abrirPainel(); setGrande({ i: todas.findIndex((f) => f.id === x.fig.id), previa: false }); return }
    if (x.entrada.mes === mesAtual) { sfx.clique(); onSaida(x.entrada.tipo, x.entrada.id); return }
    sfx.erro()
    setAviso(t('tama.album.disponivelEm', { mes: t(`tama.meses.${x.entrada.mes}`) }))
  }
  const girarMoldura = () => {
    const n = trocarMoldura()
    sfx.alternar()
    setAviso(t('tama.album.moldura', { n: n + 1 }))
    if (grande) setGrande((g) => ({ ...g, previa: true }))
  }
  const premiar = () => {
    if (resgatar(paginaId)) { sfx.sucesso(); setAviso(t('tama.album.paginaCompleta')) } else sfx.erro()
  }
  const navGrande = (d) => { sfx.navegar(); setGrande((g) => ({ i: (g.i + d + todas.length) % todas.length, previa: false })) }

  const mover = (dc, dl) => {
    const n = itens.length
    if (!n) { if (dc) irPagina(dc); return }
    const col = foco % cols, lin = Math.floor(foco / cols)
    if (dc && ((dc < 0 && col === 0) || (dc > 0 && (col === cols - 1 || foco + 1 >= n)))) { irPagina(dc); return }
    const novo = foco + dc + dl * cols
    if (novo >= 0 && novo < n) { sfx.navegar(); setFoco(novo) }
    void lin
  }

  useTeclasAlbum(grande ? {
    esq: () => navGrande(-1), dir: () => navGrande(1), ant: () => navGrande(-1), prox: () => navGrande(1),
    moldura: girarMoldura, ok: () => setGrande(null), voltar: () => setGrande(null),
  } : {
    esq: () => mover(-1, 0), dir: () => mover(1, 0), cima: () => mover(0, -1), baixo: () => mover(0, 1),
    ant: () => irPagina(-1), prox: () => irPagina(1), moldura: girarMoldura,
    ok: () => itens[foco] && abrirItem(itens[foco]), voltar: onFechar,
  })
  const deslizar = useDeslizar((d) => (grande ? navGrande(d) : irPagina(d)))

  const dataTxt = (ms) => {
    try { return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(ms)) } catch { return '' }
  }

  if (grande) {
    const f = todas[grande.i]
    if (!f) { setGrande(null); return null }
    const entrada = A.achar(f.id)
    const nome = nomeFigurinha(t, f)
    const legenda = entrada ? t(entrada.legendaKey) : nome
    const petNome = f.nomePet || getCriaturaById(f.criaturaId).nome
    return (
      <Folha titulo={t('tama.album.titulo')} onFechar={() => setGrande(null)} fecharRotulo={tw('fechar')} className="alb-grande-folha" largo>
        <div className="alb-grande" {...deslizar}>
          <h3 className="alb-grande-nome">{nome}</h3>
          <CartaoFigurinha fig={f} moldura={grande.previa ? album.molduraPadrao : null} legenda={legenda} className="is-grande" />
          <p className="alb-grande-info">{petNome} · {dataTxt(f.emMs)}</p>
          <p className="alb-aviso" aria-live="polite">{aviso}</p>
        </div>
        <div className="alb-rodape">
          <button type="button" className="alb-btn alb-btn-seta" onClick={() => navGrande(-1)} aria-label={tw('anterior')}>‹</button>
          <button type="button" className="alb-btn" onClick={girarMoldura}>{t('tama.album.trocarMoldura')}</button>
          <button type="button" className="alb-btn alb-btn-seta" onClick={() => navGrande(1)} aria-label={tw('proxima')}>›</button>
        </div>
        <button type="button" className="alb-btn alb-btn-ouro alb-voltar" onClick={() => setGrande(null)}>{t('tama.album.voltar')}</button>
      </Folha>
    )
  }

  return (
    <Folha titulo={t('tama.album.titulo')} onFechar={onFechar} fecharRotulo={tw('fechar')} largo>
      <div className="alb-faixa">
        <button type="button" className="alb-seta" onClick={() => irPagina(-1)} aria-label={tw('anterior')}>‹</button>
        <div className="alb-faixa-centro">
          <strong>{titulo}</strong>
          <span>{passeio ? `${obtidas}/${meta}` : t('tama.album.pagina', { n: obtidas })}</span>
        </div>
        <button type="button" className="alb-seta" onClick={() => irPagina(1)} aria-label={tw('proxima')}>›</button>
      </div>
      <div className="alb-progresso" aria-hidden="true">
        <ArtImg nome="UI/barra-acao-trilho" className="alb-progresso-trilho" />
        <div className="alb-progresso-cheio" style={{ width: `${Math.min(100, (obtidas / meta) * 100)}%` }}><ArtImg nome="UI/barra-acao-cheio" /></div>
      </div>
      <p className="alb-total">{t('tama.album.total', { n: A.totalFigurinhas(album) })}</p>

      <div className="alb-grade-area" {...deslizar}>
        {itens.length === 0 ? (
          <p className="alb-vazio">{t('tama.album.semFiguinha')}</p>
        ) : (
          <ul className="alb-grade" style={{ '--cols': cols }}>
            {itens.map((x, i) => {
              const fig = x.fig
              const futuro = !fig && x.entrada && x.entrada.mes !== mesAtual
              const nome = x.entrada ? t(x.entrada.nomeKey) : nomeFigurinha(t, fig)
              return (
                <li key={fig?.id || x.entrada.id}>
                  <button type="button" className={`alb-slot ${foco === i ? 'is-foco' : ''} ${fig ? '' : 'is-faltando'}`} onClick={() => { setFoco(i); abrirItem(x) }} aria-label={nome}>
                    <CartaoFigurinha fig={fig} cenarioId={x.entrada?.cenario} silhueta={!fig} bloqueado={futuro} />
                    {fig?.nova && <ArtImg nome="UI/selo-novo" className="alb-selo" />}
                    <span className="alb-slot-nome">{nome}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <p className="alb-aviso" aria-live="polite">{aviso}</p>
      <div className="alb-pontos" role="tablist" aria-label={t('tama.album.aba')}>
        {Array.from({ length: PAGINAS }, (_, k) => k + 1).map((n) => (
          <button key={n} type="button" role="tab" aria-selected={n === pagina} className={`alb-ponto ${n === pagina ? 'is-ativo' : ''}`} onClick={() => { sfx.navegar(); setPagina(n); setFoco(0) }}
            aria-label={n === 13 ? t('tama.album.passeios') : t(`tama.meses.${n}`)}><i /></button>
        ))}
      </div>
      <div className="alb-rodape">
        {completaSemPremio && <button type="button" className="alb-btn alb-btn-ouro alb-premio" onClick={premiar}>{t('tama.album.paginaPremio')}</button>}
        <button type="button" className="alb-btn" onClick={girarMoldura}>{t('tama.album.trocarMoldura')}</button>
        <button type="button" className="alb-btn" onClick={onFechar}>{tw('fechar')}</button>
      </div>
    </Folha>
  )
}
export { QUANTIDADE_MOLDURAS }
