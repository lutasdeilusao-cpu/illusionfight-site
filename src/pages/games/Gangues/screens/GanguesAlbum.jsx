import { useMemo, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { sfx } from '../../../../lib/sfx'
import {
  GANGUES_ALBUM_CARGOS,
  GANGUES_ALBUM_TOTAL,
  inimigosDoAlbumPorCargo,
} from '../data/ganguesInimigos.js'
import { GANGUES_ITENS_LISTA, textoEfeitoItem } from '../data/ganguesItens.js'
import { GANGUES_EQUIP_LISTA, normalizeGanguesEquipment, textoBonusEquip } from '../data/ganguesEquip.js'
import { getGanguesEnemyPortraitById } from '../data/ganguesEnemyPortraits.js'
import GanguesDropLista from '../components/GanguesDropLista'
import { GANGUES_CARTAS_LISTA, nomeCarta, textoCarta } from '../data/ganguesCartas.js'
import { GANGUES_TROFEUS, estadoDosTrofeus } from '../data/ganguesTrofeus.js'
import GanguesTrofeusLista from '../components/GanguesTrofeusLista'
import './GanguesAlbum.css'
import GanguesIcone from '../components/GanguesIcone'
import { arteDoId } from '../data/ganguesArte'

const ATTRS = ['A', 'H', 'D', 'PV', 'PM']
const SECOES = ['inimigos', 'itens', 'cartas', 'trofeus']

// Retrato do inimigo no álbum — componente próprio pra poder cair pro
// inicial de sempre se a imagem falhar ao CARREGAR (rede ruim), não só
// quando não existe (ver AGENTS.md 15/09/2026).
function AlbumPortrait({ retrato, nome }) {
  const [falhou, setFalhou] = useState(false)
  return retrato && !falhou ? (
    <span className="gang-album__portrait gang-album__portrait--foto">
      <img src={retrato} alt="" onError={() => setFalhou(true)} />
    </span>
  ) : (
    <span className="gang-album__portrait">{(nome || '?')[0]}</span>
  )
}

/* Coleção — o catálogo do jogador. Quatro seções: INIMIGOS (o Álbum de
   Marélia, por cargo da Banca), ITENS (consumível + equipamento, descoberto
   vs "???"), CARTAS e TROFÉUS. Abre do lobby e do menu da rua; o Voltar
   devolve pro lugar de onde veio. */
export default function GanguesAlbum({ onNavigate, voltar: voltarProp }) {
  const { t } = useLanguage()
  const store = useGanguesStore()
  const [secao, setSecao] = useState('inimigos')
  const [aba, setAba] = useState('vigia')
  const [dropAberto, setDropAberto] = useState(null)

  const voltar = () => {
    sfx.cancel?.()
    // `voltarProp` (do GanguesRoute) devolve o jogador exatamente pra fase de
    // onde a Coleção foi aberta — lobby OU território (na posição salva).
    if (voltarProp) { voltarProp(); return }
    onNavigate(store.storyTarget?.cenaId ? 'territorio' : 'lobby')
  }

  const desbloqueados = useMemo(
    () => new Set(store.storyProgress.__album || []),
    [store.storyProgress.__album],
  )
  const totalFeito = [...desbloqueados].filter(id => {
    const slug = GANGUES_ALBUM_CARGOS.find(c => id >= c.min && id <= c.max)?.slug
    return slug && slug !== 'chefes'
  }).length

  // Itens "descobertos" = já passaram pela mão do jogador. União (sem migração):
  // o log __itens + o que está no inventário/estoque de equip + o que está
  // equipado nas fichas agora.
  const itensVistos = useMemo(() => {
    const s = new Set((store.storyProgress.__itens || []).map(Number))
    Object.keys(store.inventario || {}).forEach(id => (store.inventario[id] > 0) && s.add(Number(id)))
    ;(store.equipamentos || []).forEach(eq => s.add(Number(eq.itemId)))
    ;(store.roster || []).forEach(m => {
      const eq = normalizeGanguesEquipment(m.attributes?.equipment)
      Object.values(eq).forEach(p => p && s.add(Number(p.itemId)))
    })
    return s
  }, [store.storyProgress.__itens, store.inventario, store.equipamentos, store.roster])

  const catalogoItens = [
    { titulo: t('games.gangues.album.itens_consumivel'), lista: GANGUES_ITENS_LISTA, tipo: 'consumivel' },
    { titulo: t('games.gangues.album.itens_equip'), lista: GANGUES_EQUIP_LISTA, tipo: 'equip' },
  ]
  const totalItens = GANGUES_ITENS_LISTA.length + GANGUES_EQUIP_LISTA.length
  const feitosItens = [...itensVistos].filter(id =>
    GANGUES_ITENS_LISTA.some(i => i.id === id) || GANGUES_EQUIP_LISTA.some(i => i.id === id)).length

  const lista = inimigosDoAlbumPorCargo(aba)
  const feitosNaAba = lista.filter(i => desbloqueados.has(i.id)).length

  const contagem = secao === 'itens'
    ? [feitosItens, totalItens]
    : secao === 'trofeus'
      ? [(store.storyProgress.__trofeus || []).length, GANGUES_TROFEUS.length]
      : secao === 'cartas'
        ? [GANGUES_CARTAS_LISTA.filter(c => itensVistos.has(c.id)).length, GANGUES_CARTAS_LISTA.length]
        : [totalFeito, GANGUES_ALBUM_TOTAL]

  // Título e contagem em cima, a lista no meio (rola sozinha) e as abas de
  // seção + o Voltar embaixo, no alcance do polegar.
  return (
    <main className="gang-album">
      <header className="gang-album__top">
        <h1>{t('games.gangues.album.titulo')}</h1>
        <span className="gang-album__count"><b>{contagem[0]}</b>/{contagem[1]}</span>
        <p>{t('games.gangues.album.sub')}</p>
      </header>

      <div className="gang-album__rolagem gk-painel">
      {secao === 'inimigos' && (
        <>
          <nav className="gang-album__tabs" aria-label={t('games.gangues.album.titulo')}>
            {GANGUES_ALBUM_CARGOS.map(({ slug }) => (
              <button
                key={slug}
                type="button"
                aria-pressed={aba === slug}
                className={`gang-album__tab${aba === slug ? ' is-active' : ''}`}
                onClick={() => { sfx.select?.(); setAba(slug) }}
              >
                {t(`games.gangues.album.cargos.${slug}`)}
              </button>
            ))}
          </nav>

          <p className="gang-album__aba-count">{feitosNaAba}/{lista.length}</p>

          <ul className="gang-album__grid">
            {lista.map(inimigo => {
              const on = desbloqueados.has(inimigo.id)
              const terrId = inimigo.album?.territorioId
              const terr = t(`games.gangues.album.terr.${terrId}`)
              if (!on) {
                return (
                  <li key={inimigo.id} className="gang-album__card gang-album__card--locked">
                    <span className="gang-album__portrait">?</span>
                    <div className="gang-album__body">
                      <strong>{t('games.gangues.album.bloqueado')}</strong>
                      <small>{t(`games.gangues.album.cargos.${aba}`)} · {terr}</small>
                      <em>{t('games.gangues.album.ainda_nao')}</em>
                    </div>
                  </li>
                )
              }
              const nome = t(`games.gangues.enemy_names.${inimigo.id}`)
              const retrato = getGanguesEnemyPortraitById(inimigo.id)
              return (
                <li key={inimigo.id} className="gang-album__card">
                  <AlbumPortrait retrato={retrato} nome={nome} />
                  <div className="gang-album__body">
                    <strong>{nome}</strong>
                    <small>
                      {t(`games.gangues.album.cargos.${aba}`)} · {terr}
                      {inimigo.weapon ? ` · ${inimigo.weapon}` : ''}
                    </small>
                    <span className="gang-album__stats">
                      {ATTRS.map(a => (
                        <span key={a}><i>{a}</i>{inimigo.stats?.[a] ?? '—'}</span>
                      ))}
                    </span>
                    <em>{t(`games.gangues.enemy_album.${inimigo.id}`)}</em>
                    <div className="gang-drop-bloco">
                      <button type="button" className="gang-drop-toggle" onClick={() => setDropAberto(d => d === inimigo.id ? null : inimigo.id)}>{t(dropAberto === inimigo.id ? 'games.gangues.drop.esconder' : 'games.gangues.drop.ver')}</button>
                      {dropAberto === inimigo.id && <GanguesDropLista enemyId={inimigo.id} contadores={store.storyProgress.__drops} t={t} />}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {secao === 'itens' && catalogoItens.map(bloco => (
        <div key={bloco.tipo}>
          <p className="gang-album__aba-count">{bloco.titulo}</p>
          <ul className="gang-album__grid">
            {bloco.lista.map(item => {
              const on = itensVistos.has(item.id)
              const isEquip = bloco.tipo === 'equip'
              const dica = isEquip
                ? (item.custo ? t('games.gangues.album.item_dica_loja') : t('games.gangues.album.item_dica_drop'))
                : (item.custo ? t('games.gangues.album.item_dica_loja') : t('games.gangues.album.item_dica_quest'))
              if (!on) {
                return (
                  <li key={item.id} className="gang-album__card gang-album__card--locked">
                    <span className="gang-album__portrait">?</span>
                    <div className="gang-album__body">
                      <strong>{t('games.gangues.album.bloqueado')}</strong>
                      <small>{isEquip ? t(`games.gangues.equip.slots.${item.slot}`) : t('games.gangues.cena.tipo.loja')}</small>
                      <em>{dica}</em>
                    </div>
                  </li>
                )
              }
              const efeito = isEquip
                ? textoBonusEquip(t, item)
                : textoEfeitoItem(t, item)
              return (
                <li key={item.id} className="gang-album__card">
                  <span className="gang-album__portrait"><GanguesIcone arte={arteDoId(item.id)} emoji={item.icone} /></span>
                  <div className="gang-album__body">
                    <strong>{t(item.nome)}</strong>
                    <small>
                      {isEquip
                        ? `${t(`games.gangues.equip.slots.${item.slot}`)} · ${t(`games.gangues.equip.raridade.${item.raridade}`)}`
                        : t('games.gangues.cena.tipo.loja')}
                    </small>
                    <em>{efeito || '—'}</em>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      {secao === 'cartas' && (
        <div>
          <p className="gang-album__aba-count">{t('games.gangues.album.cartas_explica')}</p>
          <ul className="gang-album__grid">
            {GANGUES_CARTAS_LISTA.map(carta => {
              const on = itensVistos.has(carta.id)
              const espaco = t(`games.gangues.equip.slots.${carta.slot}`)
              if (!on) {
                return (
                  <li key={carta.id} className="gang-album__card gang-album__card--locked">
                    <span className="gang-album__portrait">?</span>
                    <div className="gang-album__body">
                      <strong>{t('games.gangues.album.bloqueado')}</strong>
                      <small>{t('games.gangues.carta.espaco', { espaco })}</small>
                    </div>
                  </li>
                )
              }
              return (
                <li key={carta.id} className="gang-album__card gang-album__card--carta">
                  <AlbumPortrait retrato={getGanguesEnemyPortraitById(carta.enemyId)} nome={nomeCarta(t, carta)} />
                  <div className="gang-album__body">
                    <strong>{nomeCarta(t, carta)}{(store.inventario[carta.id] || 0) > 0 ? ` ×${store.inventario[carta.id]}` : ''}</strong>
                    <small>{t('games.gangues.carta.espaco', { espaco })}</small>
                    <em>{textoCarta(t, carta)}</em>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {secao === 'trofeus' && (
        <GanguesTrofeusLista t={t} estado={estadoDosTrofeus({ storyProgress: store.storyProgress, roster: store.roster, grana: store.grana, rep: store.rep, campaignClears: store.campaignClears, inventario: store.inventario, equipamentos: store.equipamentos })} />
      )}
      </div>

      <footer className="gang-album__rodape">
        <nav className="gang-album__secoes" aria-label={t('games.gangues.album.titulo')}>
          {SECOES.map(s => (
            <button
              key={s}
              type="button"
              aria-pressed={secao === s}
              className={`gk-botao gang-album__secao${secao === s ? ' is-active' : ''}`}
              onClick={() => { sfx.select?.(); setSecao(s) }}
            >
              {t(`games.gangues.album.secoes.${s}`)}
            </button>
          ))}
        </nav>
        <button type="button" className="gk-botao gang-album__voltar" onClick={voltar}>{t('games.gangues.album.voltar')}</button>
      </footer>
    </main>
  )
}
