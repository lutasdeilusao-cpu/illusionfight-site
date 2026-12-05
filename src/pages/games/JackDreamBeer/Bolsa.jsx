import { useState } from 'react'
import { arteJack } from './arte'
import { atributosJack, equipados, efeitosDoClima, itemAtivo } from './combate'
import { ESPACOS, ESPOLIOS, ITENS, MELHORIA_MAX, custoMelhoria } from './world'
import './Bolsa.css'

const ICONE_ESPACO = { arma: 'acao-golpear', cabeca: 'retrato-jack', casaco: 'acao-guardar', acessorio: 'nav-bolsa' }

// Maleta do Jack: quatro espaços no corpo, itens comprados embaixo, atributos e o que o clima faz agora.
export default function Bolsa({ estado, t, descricao, agir }) {
  const [selecionado, setSelecionado] = useState(null)
  const corpo = equipados(estado)
  const meus = Object.keys(estado.itens).filter(id => ITENS[id])
  const item = selecionado && estado.itens[selecionado] ? selecionado : null
  const atributos = atributosJack(estado)
  const fx = efeitosDoClima(estado)
  const espolio = ESPOLIOS.map(id => [id, estado.espolio?.[id] ?? 0]).filter(([, n]) => n > 0)
  const recursos = Object.entries(estado.saldo).filter(([id, valor]) => id === 'cerveja' || valor > 0)

  return (
    <section className="jdb-maleta" aria-labelledby="jdb-maleta-t">
      <h2 id="jdb-maleta-t" className="jdb-sr">{t('bolsa')}</h2>
      <div className="jdb-maleta-corpo">
        <img className="jdb-maleta-jack" src={arteJack('luta-jack') ?? arteJack('jack-idle')} alt="Jack" />
        {ESPACOS.map(espaco => {
          const id = espaco === 'arma' && !corpo.arma && estado.flags.bengala ? 'bengala' : corpo[espaco]
          return (
            <button key={espaco} type="button" className="jdb-maleta-espaco" data-espaco={espaco} data-vazio={!id}
              aria-label={`${t(`espaco-${espaco}`)}: ${id ? t(id === 'bengala' ? 'nomeBengala' : id) : t('vazio')}`}
              onClick={() => id && id !== 'bengala' && setSelecionado(id)}>
              <img src={arteJack(id ? `icone-${id}` : ICONE_ESPACO[espaco])} alt="" />
              {id && estado.melhorias?.[id] > 0 && <b className="jdb-mais">+{estado.melhorias[id]}</b>}
            </button>
          )
        })}
      </div>
      <dl className="jdb-maleta-atributos">
        <div><dt><img src={arteJack('estado-vida')} alt={t('vida')} /></dt><dd>{atributos.vida}</dd></div>
        <div><dt><img src={arteJack('acao-golpear')} alt={t('ataque')} /></dt><dd>{atributos.ataque}</dd></div>
        <div><dt><img src={arteJack('acao-guardar')} alt={t('defesa')} /></dt><dd>{atributos.defesa}</dd></div>
        <div><dt><img src={arteJack('acao-curar')} alt={t('gole')} /></dt><dd>+{atributos.cura}</dd></div>
      </dl>
      <p className="jdb-maleta-clima">
        {t(fx.tempo)}{fx.emboscada ? ` · ${t('alertaNevoa')}` : ''}{fx.frio ? ` · ${t('alertaFrio')}` : ''}
        {fx.chuva && !itemAtivo(estado, 'capa') ? ` · ${t('alertaChuva')}` : ''}
      </p>
      <div className="jdb-maleta-itens" role="list">
        {meus.map(id => (
          <button key={id} type="button" role="listitem" aria-pressed={item === id} aria-label={t(id)}
            data-ativo={itemAtivo(estado, id)} onClick={() => setSelecionado(id)}>
            <img src={arteJack(`icone-${id}`)} alt="" />
            {estado.melhorias?.[id] > 0 && <b className="jdb-mais">+{estado.melhorias[id]}</b>}
          </button>
        ))}
        {!meus.length && <p>{t('semEquipamento')}</p>}
      </div>
      {item && (
        <div className="jdb-balao jdb-maleta-detalhe">
          <img className="jdb-balao-retrato" src={arteJack(`icone-${item}`)} alt="" />
          <h2>{t(item)}</h2>
          <p>{descricao(item)}</p>
          {ITENS[item]?.espaco && (
            <button type="button" className="jdb-preview-principal" onClick={() => agir('equipar', item)}>
              {t(itemAtivo(estado, item) ? 'retirarEquipamento' : 'equipar')}
            </button>
          )}
          {ITENS[item]?.espaco && <Melhoria id={item} estado={estado} t={t} agir={agir} />}
        </div>
      )}
      <section className="jdb-maleta-espolio" aria-label={t('espolio')}>
        <h3>{t('espolio')}</h3>
        {espolio.length ? espolio.map(([id, n]) => (
          <span key={id} title={t(id)}><img src={arteJack(`espolio-${id}`)} alt={t(id)} />{n}</span>
        )) : <p>{t('semEspolio')}</p>}
      </section>
      <dl aria-label={t('recursos')} className="jdb-maleta-estoque">
        {recursos.map(([id, valor]) => (
          <div key={id}><dt><img src={arteJack(`icone-${id}`)} alt={t(id)} /></dt><dd>{valor}</dd></div>
        ))}
      </dl>
    </section>
  )
}

function Melhoria({ id, estado, t, agir }) {
  const nivel = estado.melhorias?.[id] ?? 0
  if (nivel >= MELHORIA_MAX) return <p className="jdb-melhoria-max">+{nivel} · {t('melhoriaMax')}</p>
  const custo = custoMelhoria(id, nivel)
  const bolso = { ...estado.saldo, ...(estado.espolio ?? {}) }
  const pode = Object.entries(custo).every(([m, n]) => (bolso[m] ?? 0) >= n)
  return (
    <div className="jdb-melhoria">
      <div className="jdb-melhoria-custo">
        {Object.entries(custo).map(([m, n]) => (
          <span key={m} data-falta={(bolso[m] ?? 0) < n}>
            <img src={arteJack(ESPOLIOS.includes(m) ? `espolio-${m}` : `icone-${m}`)} alt={t(m)} title={t(m)} />{bolso[m] ?? 0}/{n}
          </span>
        ))}
      </div>
      <button type="button" disabled={!pode} onClick={() => agir('melhorar', id)}>
        <img src={arteJack('acao-golpear')} alt="" />{t('melhorar')} +{nivel + 1}
      </button>
    </div>
  )
}
