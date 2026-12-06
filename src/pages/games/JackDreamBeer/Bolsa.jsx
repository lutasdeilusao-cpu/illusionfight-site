import { useState } from 'react'
import { arteJack } from './arte'
import { FolhaMembro, RetratoMembro } from './Batalha'
import { atributosMembro, equipados, efeitosDoClima, itemAtivo, restricaoDoItem, vidaDisponivel } from './bando'
import { DadosDoItem, XpMembro } from './Progresso'
import { ESPACOS, ESPOLIOS, ITENS, MELHORIA_MAX, custoMelhoria } from './world'
import { IconeMoeda } from './IconeCerveja'
import './Bolsa.css'

const ICONE_ESPACO = { arma: 'acao-golpear', cabeca: 'retrato-jack', casaco: 'acao-guardar', acessorio: 'nav-bolsa' }

export default function Bolsa({ estado, t, descricao, agir }) {
  const [membroEscolhido, setMembroEscolhido] = useState('jack')
  const [selecionado, setSelecionado] = useState(null)
  const membros = Object.keys(estado.bando?.membros ?? { jack: null })
  const membro = membros.includes(membroEscolhido) ? membroEscolhido : (membros[0] ?? 'jack')
  const corpo = equipados(estado, membro)
  const melhorias = estado.bando ? estado.bando.membros[membro]?.melhorias : estado.melhorias
  const meus = Object.keys(estado.itens).filter(id => ITENS[id])
  const item = selecionado && meus.includes(selecionado) ? selecionado : null
  const equipamento = item && ITENS[item].espaco
  const ativo = id => itemAtivo(estado, id, membro)
  const restricao = equipamento ? restricaoDoItem(estado, membro, item) : null
  const permitido = equipamento && !restricao
  const atributos = atributosMembro(estado, membro)
  const fx = efeitosDoClima(estado, membro)
  const espolio = ESPOLIOS.map(id => [id, estado.espolio?.[id] ?? 0]).filter(([, n]) => n > 0)
  const recursos = Object.entries(estado.saldo).filter(([id, valor]) => id === 'cerveja' || valor > 0)

  return (
    <section className="jdb-maleta" aria-labelledby="jdb-maleta-t">
      <h2 id="jdb-maleta-t" className="jdb-sr">{t('bolsa')}</h2>
      <div className="jdb-maleta-corpo" data-membro={membro} aria-label={t(`membro-${membro}`)}>
        {membro === 'jack'
          ? <img className="jdb-maleta-jack" src={arteJack('luta-jack') ?? arteJack('jack-idle')} alt="" />
          : <FolhaMembro id={membro} acao="guarda" />}
        {ESPACOS.map(espaco => {
          const id = membro === 'jack' && espaco === 'arma' && !corpo.arma && estado.flags.bengala ? 'bengala' : corpo[espaco]
          const acionavel = id && id !== 'bengala'
          const Espaco = acionavel ? 'button' : 'span'
          return (
            <Espaco key={espaco} type={acionavel ? 'button' : undefined} className="jdb-maleta-espaco" data-espaco={espaco} data-vazio={!id}
              aria-label={`${t(`espaco-${espaco}`)}: ${id ? t(id === 'bengala' ? 'nomeBengala' : id) : t('vazio')}`}
              onClick={acionavel ? () => setSelecionado(id) : undefined}>
              <img src={arteJack(id ? `icone-${id}` : ICONE_ESPACO[espaco])} alt="" />
              {id && melhorias?.[id] > 0 && <b className="jdb-mais">+{melhorias[id]}</b>}
            </Espaco>
          )
        })}
      </div>
      {membros.length > 1 && (
        <div className="jdb-maleta-membros" role="group" aria-label={t('membrosDaMaleta')}>
          {membros.map(id => (
            <button key={id} type="button" data-membro={id} aria-pressed={id === membro} onClick={() => {
              if (id === membro) return
              setMembroEscolhido(id)
              setSelecionado(null)
            }}>
              <RetratoMembro id={id} />
              <span>{t(`membro-${id}`)}</span>
            </button>
          ))}
        </div>
      )}
      <XpMembro membro={estado.bando.membros[membro]} t={t} detalhado />
      <dl className="jdb-maleta-atributos">
        <div><dt><img src={arteJack('estado-vida')} alt={t('vida')} /></dt><dd>{vidaDisponivel(estado, membro, atributos.vida)}/{atributos.vida}</dd></div>
        <div><dt><img src={arteJack('acao-golpear')} alt={t('ataque')} /></dt><dd>{atributos.ataque}</dd></div>
        <div><dt><img src={arteJack('acao-guardar')} alt={t('defesa')} /></dt><dd>{atributos.defesa}</dd></div>
      </dl>
      <p className="jdb-maleta-clima">
        {t(fx.tempo)}{fx.emboscada ? ` · ${t('alertaNevoa')}` : ''}{fx.frio ? ` · ${t('alertaFrio')}` : ''}
        {fx.chuva && !ativo('capa') ? ` · ${t('alertaChuva')}` : ''}
      </p>
      <div className="jdb-maleta-itens" role="group" aria-label={t('equipamentosMaleta')}>
        {meus.map(id => (
          <button key={id} type="button" aria-pressed={item === id} aria-label={t(id)}
            data-ativo={ativo(id)} onClick={() => setSelecionado(id)}>
            <img src={arteJack(`icone-${id}`)} alt="" />
            {melhorias?.[id] > 0 && <b className="jdb-mais">+{melhorias[id]}</b>}
          </button>
        ))}
        {!meus.length && <p>{t('semEquipamento')}</p>}
      </div>
      {item && (
        <div className="jdb-balao jdb-maleta-detalhe">
          <img className="jdb-balao-retrato" src={arteJack(`icone-${item}`)} alt="" />
          <h2>{t(item)}</h2>
          <p>{descricao(item)}</p>
          <DadosDoItem id={item} t={t} restricao={restricao} />
          {equipamento && (
            <button type="button" className="jdb-preview-principal" disabled={!permitido} onClick={() => agir('equipar', item, membro)}>
              {t(ativo(item) ? 'retirarEquipamento' : 'equipar')}
            </button>
          )}
          {permitido && <Melhoria id={item} membro={membro} nivel={melhorias?.[item] ?? 0} estado={estado} t={t} agir={agir} />}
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
          <div key={id} title={t(id)}><dt><IconeMoeda moeda={id} t={t} /><span className="jdb-sr">{t(id)}</span></dt><dd>{valor}</dd></div>
        ))}
      </dl>
    </section>
  )
}

function Melhoria({ id, membro, nivel, estado, t, agir }) {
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
      <button type="button" disabled={!pode} onClick={() => agir('melhorar', id, membro)}>
        <img src={arteJack('acao-golpear')} alt="" />{t('melhorar')} +{nivel + 1}
      </button>
    </div>
  )
}
