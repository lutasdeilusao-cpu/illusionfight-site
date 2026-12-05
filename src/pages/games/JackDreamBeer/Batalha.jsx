import { arteJack } from './arte'
import { CONFRONTOS, TRECHOS, encontroAtual, trechoAtual } from './combate'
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

function coordenada(distancia, trecho) {
  return 15 + 217 * (distancia - trecho.inicio) / (trecho.fim - trecho.inicio)
}

export function Batalha({ batalha, velocidade, t, agir }) {
  const { rota, vida, vidaMax, vidaRival, passo, ultimo, distancia } = batalha
  const encontro = encontroAtual(batalha)
  const trecho = trechoAtual(rota, distancia)
  const lutando = vidaRival != null
  const golpeando = Boolean(ultimo?.dano)
  const distanciaInteira = Math.floor(distancia)
  const jackMundo = coordenada(distancia, trecho)
  const camera = Math.min(150, Math.max(0, jackMundo - 42))
  const posicaoJack = jackMundo - camera
  const rivais = CONFRONTOS[rota]
  const adversarios = rivais.slice(batalha.etapa, batalha.etapa + 2)
    .filter(alvo => alvo.inicio >= trecho.inicio && alvo.inicio < trecho.fim)
    .map(alvo => {
      const rivalMundo = coordenada(alvo.inicio, trecho)
      const aprox = Math.min(19, (rivalMundo - jackMundo) * .32)
      return {
        ...alvo,
        x: Math.max(posicaoJack + 11, rivalMundo - camera - aprox),
        animacao: alvo !== encontro || !lutando ? 'passo' : ultimo?.recebeu ? 'golpe' : 'parado',
      }
    })
    .filter(alvo => alvo.x <= 107)
  if (ultimo?.derrotado) {
    adversarios.unshift({ ...rivais[batalha.etapa - 1], x: posicaoJack + 11, animacao: 'cair' })
  }
  const acaoJack = golpeando ? 'golpe' : lutando ? 'guarda' : 'passo'
  return (
    <section className="jdb-luta jdb-travessia" aria-labelledby="jdb-luta-titulo">
      <header className="jdb-luta-topo">
        <h2 id="jdb-luta-titulo">{t(trecho.nome)}</h2>
        <span>{distanciaInteira}%</span>
      </header>
      <figure key={trecho.arte} className="jdb-luta-palco" data-transporte={!!trecho.transporte}
        style={{ '--jdb-passo-tempo': `${1000 / velocidade}ms` }}>
        <img className="jdb-luta-cenario" src={arteJack(trecho.arte)} alt=""
          style={trecho.transporte ? undefined : { left: `${-camera}%` }} />
        <div className="jdb-luta-fichas">
          <FichaLuta nome="Jack" vida={vida} maxima={vidaMax} lado="jack" />
          {lutando && <FichaLuta nome={t(encontro.rival)} vida={vidaRival} maxima={encontro.vida} lado="rival" />}
        </div>
        {trecho.transporte ? (
          <figcaption className="jdb-chegada"><img src={arteJack('nav-viagem')} alt="" />{t('destinoViaduto')}</figcaption>
        ) : (
          <>
            <div className="jdb-percurso-jack" style={{ left: `${posicaoJack}%` }}>
              <div key={golpeando ? passo : acaoJack} className="jdb-percurso-sprite" data-acao={acaoJack}
                style={{ backgroundImage: `url("${arteJack('jack-percurso')}")` }} />
            </div>
            {adversarios.map(alvo => (
              <div key={alvo.inicio} className="jdb-percurso-rival" data-rival={alvo.rival}
                style={{ left: `${alvo.x}%`, '--jdb-escala': alvo.escala }}>
                <div key={alvo.animacao === 'golpe' ? passo : alvo.animacao}
                  className="jdb-percurso-rival-sprite" data-acao={alvo.animacao}
                  style={{ backgroundImage: `url("${arteJack(`rival-${alvo.rival}`)}")` }} />
              </div>
            ))}
            {ultimo?.dano > 0 && <span key={`dano-${passo}`} className="jdb-luta-dano" style={{ left: `${posicaoJack + 12}%` }} aria-hidden="true">−{ultimo.dano}</span>}
            {ultimo?.gole > 0 && <span key={`gole-${passo}`} className="jdb-luta-dano jdb-luta-cura" style={{ left: `${posicaoJack}%` }} aria-hidden="true">+{ultimo.gole}</span>}
            {ultimo?.especial && <span key={`esp-${passo}`} className="jdb-luta-especial" style={{ left: `${posicaoJack + 10}%` }} aria-hidden="true">✶</span>}
            {ultimo?.recebeu > 0 && <span key={`ferida-${passo}`} className="jdb-luta-dano" style={{ left: `${posicaoJack}%` }} aria-hidden="true">−{ultimo.recebeu}</span>}
          </>
        )}
      </figure>
      <div className="jdb-percurso-estado">
        <progress max={100} value={distanciaInteira} aria-label={t('progressoPercurso')} />
        <ol className="jdb-travessia-trechos" aria-label={t('trechosPercurso')}>
          {TRECHOS[rota].map(item => (
            <li key={item.nome} aria-current={item.nome === trecho.nome ? 'step' : undefined}>
              <img src={arteJack(item.transporte ? 'nav-viagem' : item.inicio < trecho.inicio ? 'estado-vitoria' : 'nav-atividades')} alt="" />
              <span>{t(item.nome)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="jdb-luta-golpes">
        <button type="button" className="jdb-medalha jdb-medalha-g" data-jdb-atalho="x" aria-label={`${t('gole')} (Q / X)`}
          disabled={(batalha.goles ?? 0) >= 3 || vida >= vidaMax} onClick={() => agir('gole')}>
          <img src={arteJack('icone-garrafa') ?? arteJack('acao-curar')} alt="" />
          <small>{3 - (batalha.goles ?? 0)}</small>
        </button>
        <div className="jdb-luta-carga" aria-label={t('especial')}>
          {Array.from({ length: batalha.cargaMax ?? 4 }, (_, i) => <span key={i} data-cheio={i < (batalha.carga ?? 0)} />)}
        </div>
        <button type="button" className="jdb-medalha jdb-medalha-g" data-jdb-atalho="y" aria-label={`${t('especial')} (E / Y)`}
          disabled={!lutando || (batalha.carga ?? 0) < (batalha.cargaMax ?? 4) || batalha.especial} onClick={() => agir('especial')}>
          <img src={arteJack('acao-contra')} alt="" />
        </button>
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
      <img className="jdb-preview-capa-arte" src={arteJack(trechoAtual(rota, venceu ? 100 : resultado.distancia ?? 0).arte)} alt="" />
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
