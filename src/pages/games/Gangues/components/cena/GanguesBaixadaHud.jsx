// Peças visuais da Baixada: a linha do trem (dentro do mundo) e a Barra de
// Respeito (no topo da tela). Só aparecem em cena que tem `trem` / `respeito`.

import { LAJE_BONUS_BASE } from '../../data/cenas/laje/index.js'
/** Os trilhos na faixa do trem, o apito piscando e o trem cruzando a tela. */
export function TremFaixa({ trem, fase, t }) {
  return (
    <div className={`gang-trem is-${fase}`} style={{ top: trem.y1, height: trem.y2 - trem.y1, '--passa': `${trem.passa}ms` }} aria-hidden="true">
      <i className="gang-trem__trilho" />
      {fase === 'apito' && <b className="gang-trem__apito">{t('games.gangues.cena.baixada.trem_apito')}</b>}
      {fase === 'passando' && <span className="gang-trem__vagoes"><i /><i /><i /><i /><i /></span>}
    </div>
  )
}

/** Quanto do respeito da Baixada a gangue já ganhou (a cadeia do folgado). */
export function BarraRespeito({ cena, prog, t }) {
  const lista = cena.respeito.pois
  const feitos = lista.filter(id => prog.resolvidos[id]).length
  const cheia = feitos >= lista.length
  return (
    <div className={`gang-respeito${cheia ? ' is-cheia' : ''}`}>
      <small>{t('games.gangues.cena.baixada.respeito_titulo')}</small>
      <span className="gang-respeito__barra">{lista.map((id, i) => <i key={id} className={i < feitos ? 'is-on' : ''} />)}</span>
      <em>{t(cheia ? 'games.gangues.cena.baixada.respeito_cheio' : 'games.gangues.cena.baixada.respeito_falta', { n: lista.length - feitos })}</em>
    </div>
  )
}

/** Barra de Alerta (Vila, `cena.alerta`): o quanto o bonde tá avisado —
 *  cada ponto soma +1 de ficha nos corpos das tretas daqui. */
export function BarraAlerta({ cena, n, t }) {
  const max = cena.alerta.max
  return (
    <div className={`gang-respeito gang-alerta${n >= max ? ' is-cheia' : ''}`}>
      <small>{t('games.gangues.cena.vila.alerta.titulo')}</small>
      <span className="gang-respeito__barra">{Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? 'is-on' : ''} />)}</span>
      <em>{t(n > 0 ? 'games.gangues.cena.vila.alerta.sobe' : 'games.gangues.cena.vila.alerta.calmo', { n })}</em>
    </div>
  )
}

/** Portão da escadaria (Morro, `cena.barreiras`): fecha a rua de lado a lado
 *  até a gangue negociar o aval no bairro de baixo. */
export function BarreiraFaixa({ b, t }) {
  return (
    <div className="gang-barreira" style={{ top: b.y1, height: b.y2 - b.y1 }}>
      <b>🔒 {t(`games.gangues.cena.morro.barreira.${b.id}`)}</b>
    </div>
  )
}

/** O Caderno do Contador (Alto, `cena.caderno`): cada um dos Cinco —
 *  comprado (verde), batido (vermelho) ou pendente. */
export function BarraCaderno({ cena, prog, flags, t }) {
  const estados = cena.caderno.ids.map(id => cena.caderno.estado(id, prog, flags))
  const comprados = estados.filter(e => e === 'comprado').length
  const batidos = estados.filter(e => e === 'batido').length
  return (
    <div className="gang-respeito gang-caderno">
      <small>{t('games.gangues.cena.alto.caderno.titulo')}</small>
      <span className="gang-respeito__barra">{estados.map((e, i) => <i key={i} className={e ? `is-${e}` : ''} />)}</span>
      <em>{t('games.gangues.cena.alto.caderno.resumo', { comprados, batidos })}</em>
    </div>
  )
}

/** As linhas do Retalho (Laje, `cena.linhas`): cada bairro de baixo —
 *  cortada (verde) ou ainda costurada (vermelho, deixa o Retalho mais forte). */
export function BarraLinhas({ cena, cenaProgresso, t }) {
  const cortadas = cena.linhas.lista.map(l => cena.linhas.cortada(l, cenaProgresso))
  const sobram = cortadas.filter(c => !c).length
  return (
    <div className="gang-respeito gang-caderno">
      <small>{t('games.gangues.cena.laje.linhas_titulo')}</small>
      <span className="gang-respeito__barra">{cortadas.map((c, i) => <i key={i} className={c ? 'is-comprado' : 'is-batido'} />)}</span>
      <em>{t(sobram ? 'games.gangues.cena.laje.linhas_sobram' : 'games.gangues.cena.laje.linhas_todas', { n: sobram, b: sobram + LAJE_BONUS_BASE })}</em>
    </div>
  )
}
