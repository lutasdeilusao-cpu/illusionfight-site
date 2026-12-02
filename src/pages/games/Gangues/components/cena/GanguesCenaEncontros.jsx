import { useState } from 'react'
import { getGanguesEnemyPortraitById } from '../../data/ganguesEnemyPortraits.js'
import { pontosPreviewPoi } from '../../data/ganguesEncontros.js'
import { nivelRealDePontos } from '../../data/ganguesDificuldade.js'
import GanguesDropLista from '../GanguesDropLista'
import GanguesRetratoImg from '../GanguesRetratoImg'
import GanguesDialogoEncontro from './GanguesDialogoEncontro'

// A carta da treta: quem é, a fala, o bando e o que derruba — num cartão só,
// com encarar embaixo. Encarou, a luta abre direto.
export function TretaVS({ poi, bando, fala, nivelTropa, avisoOff, onOcultarAviso, onSim, onNao, t, territorioId, contadoresDrop }) {
  const [verDrop, setVerDrop] = useState(false)
  const enemyDrop = poi.enemy || poi.liderFixo || poi.revezamento?.pool?.[0] || null
  const nome = poi.ehChefe ? t(`games.gangues.story.bosses.${poi.boss}.nome`) : t(`${poi.i18n}.nome`)
  const falaRaw = fala ?? (poi.ehChefe ? t(`games.gangues.story.bosses.${poi.boss}.fala`, { suaGangue: t('games.gangues.report.your_gang') }) : t(`${poi.i18n}.fala`))
  const falaShow = Array.isArray(falaRaw) ? falaRaw[0] : falaRaw
  // Aviso só com a tropa 2+ níveis abaixo; `nivelRec` é orçamento de pontos, convertido pro nível real.
  const nivelRecReal = poi.nivelRec ? nivelRealDePontos(pontosPreviewPoi(poi, territorioId) ?? poi.nivelRec) : null
  const abaixo = !avisoOff && nivelRecReal && Number.isFinite(nivelTropa) && (nivelRecReal - nivelTropa) >= 2
  return <GanguesDialogoEncontro
    variante="treta"
    retrato={getGanguesEnemyPortraitById(poi.enemy)}
    nome={nome}
    tag={poi.ehChefe ? t('games.gangues.story.boss_tag') : t('games.gangues.cena.tipo.treta')}
    falas={[falaShow]}
    onClose={onNao}
    fecharLabel={t('games.gangues.cena.treta_nao')}
    escolhas={[
      { id: 'nao', label: t('games.gangues.cena.treta_nao'), onClick: onNao },
      { id: 'sim', label: t(abaixo ? 'games.gangues.cena.treta_sim_risco' : 'games.gangues.cena.treta_sim'), variante: 'go', onClick: () => onSim() },
    ]}
  >
    {bando?.length > 0 && <div className="gang-cena-bando">
      <small>{t('games.gangues.cena.bando_titulo', { n: bando.length })}</small>
      <ul>{bando.map((c, i) => <BandoMembro key={`${c.id}-${i}`} c={c} t={t} />)}</ul>
    </div>}
    {poi.rinhaInfinita
      ? <p className="gang-drop-bloco-nota">{t('games.gangues.drop.rinha_sem')}</p>
      : enemyDrop && <div className="gang-drop-bloco">
        <button type="button" className="gang-drop-toggle" onClick={() => setVerDrop(v => !v)}>{t(verDrop ? 'games.gangues.drop.esconder' : 'games.gangues.drop.ver')}</button>
        {verDrop && <>
          <small>{t('games.gangues.drop.de', { inimigo: t(`games.gangues.enemy_names.${enemyDrop}`) })}</small>
          <GanguesDropLista enemyId={enemyDrop} contadores={contadoresDrop} t={t} />
          <p>{t('games.gangues.drop.bando_nota')}</p>
        </>}
      </div>}
    {abaixo && <div className="gang-cena-vs-aviso">⚠ {t('games.gangues.cena.nivel_rec_baixo', { rec: nivelRecReal, atual: nivelTropa })}<button type="button" className="gang-cena-vs-aviso-off" onClick={onOcultarAviso}>{t('games.gangues.cena.nivel_rec_ocultar')}</button></div>}
  </GanguesDialogoEncontro>
}

// Um inimigo do bando na carta: a cara (ou a inicial), o nome e o nível real da ficha.
function BandoMembro({ c, t }) {
  const nome = t(`games.gangues.enemy_names.${c.id}`)
  return <li>
    <span className="gang-cena-bando-foto"><GanguesRetratoImg src={getGanguesEnemyPortraitById(c.id)} alt="" fallback={(nome || '?')[0]} /></span>
    <b>{nome}</b>
    <em>{t('games.gangues.cena.bando_nivel', { n: nivelRealDePontos(c.pts) })}</em>
  </li>
}
