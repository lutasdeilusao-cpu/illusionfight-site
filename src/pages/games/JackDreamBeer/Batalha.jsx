import { arteJack } from './arte'
import { CONFRONTOS, encontroAtual } from './combate'
import { ROTAS } from './world'
import './Batalha.css'

function FichaLuta({ nome, vida, maxima, lado }) {
  return (
    <div className="jdb-luta-ficha" data-lado={lado}>
      <div><strong>{nome}</strong><span>{vida}/{maxima}</span></div>
      <meter min={0} max={maxima} value={vida} aria-label={nome} />
    </div>
  )
}

export function Batalha({ batalha, velocidade, t, agir }) {
  const { rota, vida, vidaMax, vidaRival, passo, ultimo, distancia } = batalha
  const encontro = encontroAtual(batalha)
  const lutando = vidaRival != null
  const golpeando = Boolean(ultimo?.dano)
  const distanciaInteira = Math.floor(distancia)
  const posicaoJack = 10 + distancia * 0.67
  const posicaoRival = 23 + (encontro?.inicio ?? distancia) * 0.67
  const rivalVisivel = encontro && (lutando || encontro.inicio - distancia <= 19)
  const nomeEstado = lutando ? t('emCombate') : t('aCaminho')
  const acaoJack = golpeando ? 'golpe' : lutando ? 'guarda' : 'passo'
  return (
    <section className="jdb-luta" aria-labelledby="jdb-luta-titulo">
      <header className="jdb-luta-topo">
        <h2 id="jdb-luta-titulo">{t(rota)}</h2>
        <span>{distanciaInteira}%</span>
      </header>
      <figure className="jdb-luta-palco" style={{ '--jdb-passo-tempo': `${1000 / velocidade}ms` }}>
        <img className="jdb-luta-cenario" src={arteJack(`luta-${rota}`)} alt=""
          style={{ objectPosition: `${distancia}% 68%` }} />
        <div className="jdb-luta-fichas">
          <FichaLuta nome="Jack" vida={vida} maxima={vidaMax} lado="jack" />
          {lutando && <FichaLuta nome={t(encontro.rival)} vida={vidaRival} maxima={encontro.vida} lado="rival" />}
        </div>
        <div className="jdb-percurso-jack" style={{ left: `${posicaoJack}%` }}>
          <div key={golpeando ? passo : acaoJack} className="jdb-percurso-sprite" data-acao={acaoJack}
            style={{ backgroundImage: `url("${arteJack('jack-percurso')}")` }} />
        </div>
        {rivalVisivel && (
          <img key={encontro.rival} className="jdb-luta-personagem" data-lado="rival"
            data-atacou={Boolean(ultimo?.recebeu)} style={{ left: `${posicaoRival}%` }}
            src={arteJack(`luta-${encontro.rival}`)} alt="" />
        )}
        {ultimo?.dano > 0 && <span key={`dano-${passo}`} className="jdb-luta-dano" style={{ left: `${posicaoJack + 13}%` }} aria-hidden="true">−{ultimo.dano}</span>}
        {ultimo?.recebeu > 0 && <span key={`ferida-${passo}`} className="jdb-luta-dano" style={{ left: `${posicaoJack}%` }} aria-hidden="true">−{ultimo.recebeu}</span>}
      </figure>
      <div className="jdb-percurso-estado">
        <progress max={100} value={distanciaInteira} aria-label={t('progressoPercurso')} />
        <span><img src={arteJack(lutando ? 'acao-golpear' : 'nav-viagem')} alt="" />{nomeEstado}</span>
      </div>
      <div className="jdb-preview-acoes">
        <button type="button" className="jdb-luta-recuar" onClick={() => agir('tela', batalha.origem)}>
          <img src={arteJack('nav-mapa')} alt="" />{t('deixarRodando')}
        </button>
        <button type="button" className="jdb-luta-recuar" onClick={() => agir('retirada')}>
          <img src={arteJack('acao-recuar')} alt="" />{t('recuar')}
        </button>
      </div>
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
      {!venceu && rota === 'ilha' && desfecho === 'derrota' && <p>{t('dicaCasaco')}</p>}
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
