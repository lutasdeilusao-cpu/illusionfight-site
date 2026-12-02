import { ST_TODOS, normalizarStatus } from '../../engine/ganguesStatus.js'
import { GANGUES_STATUS } from '../../engine/ganguesStatus.js'
import { Fragment, useState } from 'react'
import { sfx } from '../../../../../lib/sfx'
import { GANGUES_STORY_BATTLE_PARTY_MAX, getGanguesResources } from '../../data/ganguesLoadout.js'
import { getGanguesAttributesWithEquip, applyGanguesEquipResources, getGanguesEquip } from '../../data/ganguesEquip.js'
import { GANGUES_ITENS_LISTA, GANGUES_GRUPOS_ITEM, grupoDoItem, textoEfeitoItem } from '../../data/ganguesItens.js'
import GanguesBagEquip from './GanguesBagEquip'
import { GANGUES_CARTAS_LISTA, nomeCarta, textoCarta } from '../../data/ganguesCartas.js'
import GanguesIcone, { GanguesCartaArte } from '../GanguesIcone'
import { arteDoId, arteCarta } from '../../data/ganguesArte'
import { getGanguesEnemyPortraitById } from '../../data/ganguesEnemyPortraits'
import '../../styles/cena/rua.css'

// Bolsa da gangue — o que o bando tem de item (consumível + equipamento
// guardado). É a MESMA fonte que a loja abastece e que o combate lê pra usar
// poção (store.inventario / store.equipamentos) — um sistema só.
// A escolha de quem usa/equipa abre logo abaixo do item tocado.
export default function GanguesCenaBagSheet({ store, t, onClose }) {
  const [usando, setUsando] = useState(null)     // consumível escolhido pra usar (mostra o picker de personagem)
  const [feito, setFeito] = useState(null)       // feedback
  const consumiveis = GANGUES_ITENS_LISTA.map(it => ({ ...it, qtd: store.inventario[it.id] || 0 })).filter(it => it.qtd > 0)
  const pecas = Object.values(store.equipamentos.reduce((acc, eq) => {
    const def = getGanguesEquip(eq.itemId); if (!def) return acc
    const chave = `${eq.itemId}-${eq.encaixe ? 1 : 0}-${eq.aprim || 0}`
    acc[chave] = acc[chave] || { chave, def, peca: eq, qtd: 0 }; acc[chave].qtd++; return acc
  }, {}))
  const cartas = GANGUES_CARTAS_LISTA.filter(c => (store.inventario[c.id] || 0) > 0)
  const vazio = consumiveis.length === 0 && pecas.length === 0 && cartas.length === 0
  // Abas por tipo de item; só aparece aba que tem alguma coisa.
  const doGrupo = g => consumiveis.filter(it => grupoDoItem(it) === g)
  const abas = [
    ...GANGUES_GRUPOS_ITEM.filter(g => doGrupo(g).length),
    ...(pecas.length ? ['equip'] : []),
    ...(cartas.length ? ['cartas'] : []),
  ]
  const [abaEscolhida, setAba] = useState(null)
  const aba = abas.includes(abaEscolhida) ? abaEscolhida : abas[0]
  const listaConsumiveis = GANGUES_GRUPOS_ITEM.includes(aba) ? doGrupo(aba) : []
  // PV/PM atuais de cada ficha do time — pro picker de "usar poção".
  const time = (store.activeParty.length ? store.activeParty : store.roster).slice(0, GANGUES_STORY_BATTLE_PARTY_MAX).map(m => {
    const attrs = getGanguesAttributesWithEquip(m.attributes)
    const res = applyGanguesEquipResources(getGanguesResources(m.combat_path, attrs?.PV, attrs?.PM), m.attributes?.equipment)
    return {
      id: m.id, nome: m.sheet_name || '?',
      pv: Math.min(res.pvMax, Number(m.attributes?.pv_atual ?? res.pvMax)), pvMax: res.pvMax,
      pm: Math.min(res.pmMax, Number(m.attributes?.pm_atual ?? res.pmMax)), pmMax: res.pmMax,
      statuses: normalizarStatus(m.attributes?.status_atual),
    }
  })
  const podeUsar = it => it.tipo === 'cura_pv' || it.tipo === 'cura_pm' || it.tipo === 'cura_status'
  const temStatus = (m, status) => m.statuses.some(s => status === ST_TODOS || s.id === status)
  const usarEm = (item, memberId) => {
    if (item.tipo === 'cura_status') {
      const nome = time.find(m => m.id === memberId)?.nome || '?'
      if (store.curarStatusMembro(memberId, item.status) > 0) { store.usarItem(item.id); sfx.reward?.(); setFeito(t('games.gangues.bag.status_curado', { nome })) }
      else { sfx.cancel(); setFeito(t('games.gangues.bag.sem_status', { nome })) }
      setUsando(null); setTimeout(() => setFeito(null), 2200)
      return
    }
    const r = store.curarMembro(memberId, item.tipo, item.valor)
    if (r.curou > 0) { store.usarItem(item.id); sfx.reward?.(); setFeito(`${r.nome} +${r.curou} ${r.campo}`) }
    else { sfx.cancel(); setFeito(t('games.gangues.bag.ja_cheio', { nome: r.nome })) }
    setUsando(null); setTimeout(() => setFeito(null), 2200)
  }
  // o seletor do teclado nasce no "Usar" do primeiro item que dá pra usar
  const primeiroUsavel = time.length > 0 ? listaConsumiveis.find(podeUsar)?.id : null
  return <div className="rua gang-bag">
    <button className="gk-botao rua-x" onClick={onClose} aria-label={t('games.gangues.cena.fechar')}>✕</button>
    <header className="rua__topo">
      <span className="rua__quem">
        <small className="rua__rotulo">{t('games.gangues.bag.eyebrow')}</small>
        <h3 className="rua__titulo">{t('games.gangues.bag.titulo')}</h3>
      </span>
      <span className="rua__grana">💵 {store.grana}　⚑ {store.rep}</span>
    </header>
    {feito && <p className="rua-poco rua__feito">{feito}</p>}
    {vazio && <p className="rua__vazio">{t('games.gangues.bag.vazio')}</p>}
    {abas.length > 1 && <div className="rua-abas" role="tablist">{abas.map(a => (
      <button key={a} role="tab" aria-selected={a === aba} className={`gk-botao${a === aba ? " is-ativo" : ""}`} onClick={() => { sfx.select?.(); setAba(a); setUsando(null) }}>{t(`games.gangues.bag.abas.${a}`)}</button>
    ))}</div>}
    {listaConsumiveis.length > 0 && <>
      <div className="rua-lista">{listaConsumiveis.map(it => (
        <Fragment key={it.id}>
        <div className={`rua-poco rua-linha gang-bag-row${usando?.id === it.id ? ' is-ativo' : ''}`}>
          <span className="rua-linha__icone"><GanguesIcone arte={arteDoId(it.id)} emoji={it.icone} /></span>
          <span className="rua-linha__texto"><strong>{t(it.nome)}</strong><small>{textoEfeitoItem(t, it)}</small></span>
          <b className="rua-linha__qtd">×{it.qtd}</b>
          {podeUsar(it) && time.length > 0 && <button data-nav-inicio={it.id === primeiroUsavel ? '' : undefined} className={`gk-botao rua-mini gang-bag-usar${usando?.id === it.id ? ' is-ativo' : ''}`} onClick={() => setUsando(u => u?.id === it.id ? null : it)}>{t('games.gangues.bag.usar')}</button>}
        </div>
        {usando?.id === it.id && <div className="rua-poco gang-bag-alvos">
        <small className="rua__rotulo">{t('games.gangues.bag.usar_em', { item: t(usando.nome) })}</small>
        {time.map(m => {
          const ehStatus = usando.tipo === 'cura_status'
          const cheio = ehStatus ? !temStatus(m, usando.status) : usando.tipo === 'cura_pm' ? m.pm >= m.pmMax : m.pv >= m.pvMax
          return <button key={m.id} className="gk-botao gang-bag-alvo" disabled={cheio} onClick={() => usarEm(usando, m.id)}>
            <strong>{m.nome}</strong>
            <em>{ehStatus ? (m.statuses.map(s => GANGUES_STATUS[s.id]?.icone).join(' ') || '—') : usando.tipo === 'cura_pm' ? `${m.pm}/${m.pmMax} PM` : `${m.pv}/${m.pvMax} PV`}</em>
          </button>
        })}
        </div>}
        </Fragment>
      ))}</div>
      {aba !== 'material' && <p className="rua__nota">{t('games.gangues.bag.nota_combate')}</p>}
    </>}
    {aba === 'equip' && <GanguesBagEquip store={store} t={t} onFeito={msg => { setFeito(msg); setTimeout(() => setFeito(null), 2800) }} />}
    {aba === 'cartas' && <>
      <div className="rua-lista">{cartas.map(c => (
        <div key={c.id} className="rua-poco rua-linha gang-bag-row">
          <span className="rua-linha__icone"><GanguesCartaArte moldura={arteCarta(c.slot)} rosto={getGanguesEnemyPortraitById(c.enemyId)} /></span>
          <span className="rua-linha__texto"><strong>{nomeCarta(t, c)}</strong><small>{t(`games.gangues.equip.slots.${c.slot}`)} · {textoCarta(t, c)}</small></span>
          <b className="rua-linha__qtd">×{store.inventario[c.id]}</b>
        </div>
      ))}</div>
      <p className="rua__nota">{t('games.gangues.bag.nota_cartas')}</p>
    </>}
    <div className="rua-acoes"><button className="gk-botao is-principal" onClick={onClose}>{t('games.gangues.cena.fechar')}</button></div>
  </div>
}
