import { arteJack } from './arte'
import { CONFRONTOS, intencaoRival } from './combate'
import { ROTAS } from './world'
import './Batalha.css'

const ACOES = {
  golpear: 'acao-golpear',
  guardar: 'acao-guardar',
  contraAtacar: 'acao-contra',
  recuperar: 'acao-curar',
}

function FichaLuta({ nome, vida, maxima, lado }) {
  return (
    <div className="jdb-luta-ficha" data-lado={lado}>
      <div><strong>{nome}</strong><span>{vida}/{maxima}</span></div>
      <meter min={0} max={maxima} value={vida} aria-label={nome} />
    </div>
  )
}

export function Batalha({ batalha, t, agir }) {
  const { rota, vida, vidaMax, vidaRival, turno, abertura, curas, ultimo } = batalha
  const rival = CONFRONTOS[rota]
  const intencao = intencaoRival(batalha)
  const descricao = {
    golpear: t('dicaGolpear'),
    guardar: t('dicaGuardar'),
    contraAtacar: t('dicaContraAtacar'),
    recuperar: t('dicaRecuperar'),
  }
  const anunciar = [
    ultimo?.dano ? `${t('causou')} ${ultimo.dano}` : '',
    ultimo?.recebeu ? `${t('recebeu')} ${ultimo.recebeu}` : '',
    ultimo?.curado ? `${t('restaurou')} ${ultimo.curado}` : '',
  ].filter(Boolean).join(' · ')
  return (
    <section className="jdb-luta" aria-labelledby="jdb-luta-titulo">
      <header className="jdb-luta-topo">
        <h2 id="jdb-luta-titulo">{t(rota)}</h2>
        <span>{t('turno')} {turno + 1}</span>
      </header>
      <figure className="jdb-luta-palco">
        <img className="jdb-luta-cenario" src={arteJack(`luta-${rota}`) ?? arteJack('marelia-noite')} alt="" />
        <div className="jdb-luta-fichas">
          <FichaLuta nome="Jack" vida={vida} maxima={vidaMax} lado="jack" />
          <FichaLuta nome={t(rival.inimigo)} vida={vidaRival} maxima={rival.vida} lado="rival" />
        </div>
        <img key={`jack-${turno}`} className="jdb-luta-personagem" data-lado="jack"
          data-atacou={!!ultimo?.dano} src={arteJack(ultimo?.dano ? 'luta-jack-golpe' : 'luta-jack') ?? arteJack('jack-idle')} alt="" />
        <img key={`rival-${turno}`} className="jdb-luta-personagem" data-lado="rival"
          data-atacou={!!ultimo?.recebeu} src={arteJack(`luta-${rival.inimigo}`)} alt="" />
        {ultimo?.dano > 0 && <span key={`dano-${turno}`} className="jdb-luta-dano" data-lado="rival" aria-hidden="true">−{ultimo.dano}</span>}
        {ultimo?.recebeu > 0 && <span key={`ferida-${turno}`} className="jdb-luta-dano" data-lado="jack" aria-hidden="true">−{ultimo.recebeu}</span>}
      </figure>
      <div className="jdb-luta-intencao" role="status">
        <strong>{t(intencao)}</strong>
        <span>{t(`aviso-${intencao}`)}</span>
        {anunciar && <small>{anunciar}</small>}
      </div>
      <div className="jdb-luta-acoes">
        {Object.entries(ACOES).map(([id, arte]) => (
          <button type="button" key={id} disabled={(id === 'contraAtacar' && !abertura) ||
            (id === 'recuperar' && (!curas || vida === vidaMax))}
            className={(id === 'guardar' && intencao === 'investida') || (id === 'contraAtacar' && abertura)
              ? 'jdb-preview-principal' : undefined}
            aria-description={descricao[id]} title={descricao[id]} onClick={() => agir('combate', id)}>
            <img src={arteJack(arte)} alt="" />
            <strong>{t(id)}{id === 'recuperar' ? ` · ${curas}` : ''}</strong>
          </button>
        ))}
      </div>
      <button type="button" className="jdb-luta-recuar" onClick={() => agir('combate', 'retirada')}><img src={arteJack('acao-recuar')} alt="" />{t('recuar')}</button>
    </section>
  )
}

export function ResultadoBatalha({ resultado, t, agir }) {
  const { rota, desfecho, premio } = resultado
  const venceu = desfecho === 'vitoria'
  return (
    <section className="jdb-luta-resultado jdb-preview-painel jdb-preview-conteudo">
      <img className="jdb-preview-capa-arte" src={arteJack(`luta-${rota}`)} alt="" />
      <h2><img src={arteJack(venceu ? 'estado-vitoria' : 'acao-recuar')} alt="" />{t(desfecho)}</h2>
      <p>{t(rota)}</p>
      {Object.keys(premio).length > 0 && (
        <div className="jdb-luta-premio">
          {Object.entries(premio).map(([id, total]) => (
            <span key={id}><img src={arteJack(`icone-${id}`)} alt="" /> +{total} {t(id)}</span>
          ))}
        </div>
      )}
      <p>{t(venceu ? (rota === 'ilha' ? 'vitoriaIlha' : 'rotaDominada') : 'insumosDevolvidos')}</p>
      <button type="button" className="jdb-preview-principal" onClick={() => agir('resultado')}>
        {t(venceu && rota === 'ilha' ? 'fimDetalhes' : 'continuar')}
      </button>
    </section>
  )
}

export function TipoExpedicao({ id, t, valores }) {
  const tipo = CONFRONTOS[id] ? 'confronto' : ['caisNoite', 'rotaOficina'].includes(id) ? 'exploracao' : 'entrega'
  const custo = ROTAS[id].custo
  return (
    <div className="jdb-tipo-expedicao">
      <img src={arteJack(tipo === 'confronto' ? 'acao-golpear' : tipo === 'entrega' ? 'nav-viagem' : 'nav-atividades')} alt="" />
      <span>{t(tipo)}</span>
      {Object.keys(custo).length > 0 && <span>− {valores(custo, t)}</span>}
    </div>
  )
}
