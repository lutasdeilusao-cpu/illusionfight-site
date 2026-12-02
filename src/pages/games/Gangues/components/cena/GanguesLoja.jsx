import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../../../../../context/LanguageContext'
import { useGanguesStore } from '../../store/useGanguesStore'
import { getGanguesItem, grupoDoItem, textoEfeitoItem } from '../../data/ganguesItens.js'
import { getGanguesEquip, textoBonusEquip, atributoPrincipal, nivelMinEquip } from '../../data/ganguesEquip.js'
import { GANGUES_STORY_BATTLE_PARTY_MAX } from '../../data/ganguesLoadout.js'
import { getGanguesNpcPortrait } from '../../data/ganguesNpcPortraits.js'
import { getGanguesEnemyPortraitById } from '../../data/ganguesEnemyPortraits.js'
import GanguesRetratoImg from '../GanguesRetratoImg'
import { sfx } from '../../../../../lib/sfx'
import GanguesLojaVenda from './GanguesLojaVenda'
import { Candidato } from './GanguesBagEquip'
import PuzzleAnagrama from '../../../../../components/Puzzles/PuzzleAnagrama'
import '../../../../../components/Puzzles/Puzzles.css'
import GanguesIcone from '../GanguesIcone'
import { arteDoId } from '../../data/ganguesArte'
import '../../styles/cena/rua.css'

// Loja da cena. Duas portas no topo: COMPRAR e VENDER. Comprar separa o
// catálogo por categoria; tocar num item abre a ficha dele com o "quem
// veste?" (o mesmo cartão da bolsa). Vender mora em GanguesLojaVenda.

const CATEGORIAS = ['pocao', 'arma', 'protecao', 'amuleto']
const categoriaDo = item => {
  if (!item._equip) return 'pocao'
  if (item.slot === 'arma' || item.slot === 'amuleto') return item.slot
  return 'protecao' // cabeca / corpo / bracos / pes
}

/** Ficha do item: história, o que dá, requisitos e quem veste. */
function FichaItem({ item, store, t, onClose, avisar }) {
  const podePagar = store.grana >= item.custo
  const time = (store.activeParty.length ? store.activeParty : store.roster)
    .filter(m => m.character_type === 'template').slice(0, GANGUES_STORY_BATTLE_PARTY_MAX)

  const comprarEEquipar = memberId => {
    if (store.comprarEEquipar(item.id, item.custo, memberId)) { sfx.reward?.(); avisar(t('games.gangues.loja.compra_equipou', { item: t(item.nome) })); onClose() }
    else { sfx.cancel(); avisar(t('games.gangues.loja.sem_grana'), true) }
  }
  const soComprar = () => {
    const ok = item._equip ? store.comprarEquip(item.id, item.custo) : store.comprarItem(item.id, item.custo)
    if (ok) { sfx.reward?.(); avisar(t('games.gangues.loja.compra_feita', { item: t(item.nome) })); onClose() }
    else { sfx.cancel(); avisar(t('games.gangues.loja.sem_grana'), true) }
  }

  return createPortal((
    <div className="rua-folha" role="dialog" aria-modal="true">
      <button className="rua-folha__scrim" onClick={onClose} aria-label={t('games.gangues.cena.fechar')} />
      <div className="rua-folha__card gk-painel rua">
        <button className="gk-botao rua-x gang-loja-det__x" onClick={onClose} aria-label={t('games.gangues.cena.fechar')}>×</button>
        <span className="rua-folha__arte"><GanguesIcone arte={arteDoId(item.id)} emoji={item.icone} /></span>
        <h4 className="rua__titulo">{t(item.nome)}</h4>
        <p className="rua__rotulo">
          {item._equip
            ? <>{t(`games.gangues.equip.slots.${item.slot}`)} · {t(`games.gangues.equip.raridade.${item.raridade}`)} · {item.caminho === 'livre' ? t('games.gangues.equip.qualquer_caminho') : t('games.gangues.equip.so_caminho', { caminho: t(`games.gangues.loadout.paths.${item.caminho}.name`) })} · {t('games.gangues.equip.nivel_min', { n: nivelMinEquip(item) })}</>
            : t(`games.gangues.bag.abas.${grupoDoItem(item)}`)}
        </p>
        <p className="rua-poco rua__fala gloja-ficha__lore">{t(`games.gangues.lore.${item.id}`)}</p>
        <div className="rua-folha__da rua-poco">
          <small>{t('games.gangues.equip.o_que_da')}</small>
          <strong>{(item._equip ? textoBonusEquip(t, item) : textoEfeitoItem(t, item)) || '—'}</strong>
        </div>
        {item._equip && atributoPrincipal(item) && <p className="rua__texto">{t('games.gangues.equip.faixa_explica')}</p>}
        {item._equip && <p className="rua__nota">{t('games.gangues.equip.loja_sem_encaixe')}</p>}

        {item._equip && time.length > 0 && <div className="gloja-ficha__quem">
          <small className="rua__rotulo">{t('games.gangues.bag.quem_usa')}</small>
          {time.map(m => (
            <Candidato key={m.id} t={t} member={m} def={item} peca={{ aprim: 0 }}
              acao={{ label: t('games.gangues.loja.comprar_equipar'), preco: item.custo, semGrana: !podePagar, onClick: comprarEEquipar }} />
          ))}
        </div>}

        <button className="gk-botao is-principal gloja-ficha__comprar" disabled={!podePagar} onClick={soComprar}>
          <span>{item._equip ? t('games.gangues.equip.so_comprar') : t('games.gangues.loja.comprar')}</span>
          <b>💵 {item.custo}</b>
        </button>
        {!podePagar && <p className="rua__feito is-ruim">{t('games.gangues.loja.falta_grana', { n: item.custo - store.grana })}</p>}
      </div>
    </div>
  ), document.body)
}

export default function GanguesLoja({ poi, onClose }) {
  const { t } = useLanguage()
  const store = useGanguesStore()
  const [modo, setModo] = useState('comprar') // comprar | vender
  const [categoria, setCategoria] = useState(null)
  const [ficha, setFicha] = useState(null)
  const [aviso, setAviso] = useState(null) // { texto, ruim }
  const timerAviso = useRef(null)
  const [pechincha, setPechincha] = useState('nao') // nao | jogando | ganhou | perdeu

  const avisar = (texto, ruim = false) => {
    clearTimeout(timerAviso.current)
    setAviso({ texto, ruim })
    timerAviso.current = setTimeout(() => setAviso(null), 1800)
  }

  const desconto = pechincha === 'ganhou' ? (poi.pechincha?.desconto || 0) : 0
  const multiplicador = (poi.precoMultiplicador || 1) * (1 - desconto)
  const catalogo = (poi.itens || []).map(id => {
    const equip = getGanguesEquip(id)
    const base = equip ? { ...equip, _equip: true } : getGanguesItem(id)
    if (!base || !Number.isFinite(base.custo)) return null
    return multiplicador === 1 ? base : { ...base, custo: Math.max(1, Math.round(base.custo * multiplicador)) }
  }).filter(Boolean)

  const categorias = CATEGORIAS.filter(c => catalogo.some(item => categoriaDo(item) === c))
  const catAtiva = categorias.includes(categoria) ? categoria : categorias[0]
  const visiveis = catalogo.filter(item => categoriaDo(item) === catAtiva)
  const retrato = poi.npcSlug ? getGanguesNpcPortrait(poi.npcSlug) : poi.retratoEnemyId ? getGanguesEnemyPortraitById(poi.retratoEnemyId) : null
  const nome = t(`${poi.i18n}.nome`)

  const tens = item => item._equip
    ? store.equipamentos.filter(eq => eq.itemId === item.id).length
    : (store.inventario[item.id] || 0)

  const comprarRapido = item => {
    const ok = item._equip ? store.comprarEquip(item.id, item.custo) : store.comprarItem(item.id, item.custo)
    if (ok) { sfx.reward?.(); avisar(t('games.gangues.loja.compra_feita', { item: t(item.nome) })) }
    else { sfx.cancel(); avisar(t('games.gangues.loja.sem_grana'), true) }
  }

  return (
    <div className="gk-painel rua rua--alta gloja">
      <header className="rua__topo">
        <span className="rua__retrato">
          <GanguesRetratoImg src={retrato} alt="" fallback={<b aria-hidden="true">🛒</b>} />
        </span>
        <span className="rua__quem">
          <small className="rua__rotulo">{t('games.gangues.cena.tipo.loja')}</small>
          <strong className="rua__titulo">{nome}</strong>
        </span>
        <span className="rua__grana">💵 {store.grana}</span>
      </header>

      <p className={`gloja__aviso${aviso ? ' is-on' : ''}${aviso?.ruim ? ' is-ruim' : ''}`} aria-live="polite">{aviso?.texto}</p>

      <div className="rua__corpo">
      {modo === 'comprar' && <>
        {poi.pechincha && pechincha === 'nao' && (
          <button className="gk-botao rua-mini gloja__pechincha" onClick={() => { sfx.select?.(); setPechincha('jogando') }}>
            {t('games.gangues.loja.pechincha_botao', { n: Math.round(poi.pechincha.desconto * 100) })}
          </button>
        )}
        {pechincha === 'ganhou' && <p className="gloja__pechincha-res is-ok">{t('games.gangues.loja.pechincha_ok', { n: Math.round(poi.pechincha.desconto * 100) })}</p>}
        {pechincha === 'perdeu' && <p className="gloja__pechincha-res">{t('games.gangues.loja.pechincha_falha')}</p>}
        {pechincha === 'jogando' && (
          <div className="rua-poco gang-cena-puzzle-wrap">
            <PuzzleAnagrama config={{ difficulty: 'easy' }} onSolve={() => { sfx.reward?.(); setPechincha('ganhou') }} onFail={() => { sfx.lose?.(); setPechincha('perdeu') }} />
          </div>
        )}

        {pechincha !== 'jogando' && <>
          {categorias.length > 1 && <div className="rua-abas gloja__cats" role="tablist">
            {categorias.map(c => (
              <button key={c} role="tab" aria-selected={c === catAtiva} className={`gk-botao${c === catAtiva ? ' is-ativo' : ''}`}
                onClick={() => { sfx.select?.(); setCategoria(c) }}>
                {t(`games.gangues.loja.abas.${c}`)}<b>{catalogo.filter(item => categoriaDo(item) === c).length}</b>
              </button>
            ))}
          </div>}
          <div className="rua-lista">
            {visiveis.map(item => {
              const n = tens(item)
              const podePagar = store.grana >= item.custo
              return (
                <div key={item.id} className="rua-poco rua-linha gloja-item">
                  <button className="gloja-item__info" onClick={() => { sfx.click?.(); setFicha(item) }}>
                    <span className="rua-linha__icone"><GanguesIcone arte={arteDoId(item.id)} emoji={item.icone} /></span>
                    <span className="rua-linha__texto">
                      <strong>{t(item.nome)}</strong>
                      <small className="gloja-item__da">{(item._equip ? textoBonusEquip(t, item) : textoEfeitoItem(t, item)) || '—'}</small>
                      <small className="gloja-item__meta">
                        {item._equip && <>{t(`games.gangues.equip.slots.${item.slot}`)} · {t('games.gangues.equip.nivel_min', { n: nivelMinEquip(item) })} · </>}
                        {n > 0 ? t('games.gangues.loja.tens', { n }) : t('games.gangues.loja.nao_tens')}
                      </small>
                    </span>
                  </button>
                  <button className="gk-botao rua-preco gloja-preco" disabled={!podePagar} onClick={() => comprarRapido(item)}>
                    <b>💵 {item.custo}</b>
                    <small>{t('games.gangues.loja.comprar')}</small>
                  </button>
                </div>
              )
            })}
          </div>
          <p className="rua__nota">{t('games.gangues.loja.toque_detalhe')}</p>
        </>}
      </>}

      {modo === 'vender' && <GanguesLojaVenda store={store} t={t} avisar={avisar} />}
      </div>


      <nav className="rua-acoes" role="tablist">
        {['comprar', 'vender'].map(m => (
          <button key={m} role="tab" aria-selected={modo === m} className={`gk-botao gloja__modo${modo === m ? ' is-ativo' : ''}`}
            onClick={() => { sfx.select?.(); setModo(m) }}>
            {t(`games.gangues.loja.modo.${m}`)}
          </button>
        ))}
        <button className="gk-botao gloja__sair" onClick={onClose}>{t('games.gangues.cena.fechar')}</button>
      </nav>

      {ficha && <FichaItem item={ficha} store={store} t={t} avisar={avisar} onClose={() => setFicha(null)} />}
    </div>
  )
}
