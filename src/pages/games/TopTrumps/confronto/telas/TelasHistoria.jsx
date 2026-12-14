import { PilhaFichas } from '../MesaCartas'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cartasDaCopa, COPAS, PAGINAS_ALBUM, POOL_POR_TIER, RETRATOS_RIVAIS } from '../catalogo'
import { CONFIG_TORRES, MODIFICADORES_KRONOS, MODIFICADORES_REPLAY, embaralhar, progressoConquista, resolverDesafio, vencedorDoTurno } from '../regras'
import { nomeDesafio } from '../explicacao'
import { saldoCofre } from '../carteira'
import { isSwitch } from '../config'
import conquistas from '../conteudo/conquistas.json'
import { roteiroDe } from './CenaDialogo'
import { ATRIBUTOS_ORDEM } from '../Carta'
import ArteImg from './ArteImg'
import TelaBase from './TelaBase'

const TOTAL_CLASSICO = 5
const valorClassico = ({ min, max }) => Math.round((min + max) / 2)

export function TelaClassico({ onFechar, tt }) {
  const [baralho] = useState(() => embaralhar(POOL_POR_TIER.free).slice(0, TOTAL_CLASSICO * 2))
  const [rodada, setRodada] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [placar, setPlacar] = useState([])
  const terminou = rodada === TOTAL_CLASSICO
  const jogador = baralho[rodada]
  const paje = baralho[TOTAL_CLASSICO + rodada]
  const vencedor = r => tt(r > 0 ? 'cf.voce' : r < 0 ? 'cf.hist_paje' : 'cf.empate')

  function comparar(atributo) {
    const a = valorClassico(jogador.atributos[atributo])
    const b = valorClassico(paje.atributos[atributo])
    const r = resolverDesafio({ tipo: 'maior' }, a, b)
    setResultado({ a, b, r, atributo })
    setPlacar([...placar, r])
  }

  function continuar() {
    setResultado(null)
    setRodada(rodada + 1)
  }

  return (
    <TelaBase
      titulo={tt('cf.hist_classico')}
      onVoltar={onFechar}
      rotuloVoltar={tt('cf.pular')}
      largo
      tt={tt}
      className="st-cassino st-classico"
    >
      <p className="st-classico-hud">
        {tt('cf.hist_placar', { a: placar.filter(r => r === 1).length, b: placar.filter(r => r === -1).length })}
        {!terminou && <> · {tt('cf.turno_hud', { atual: rodada + 1, total: TOTAL_CLASSICO })}</>}
      </p>
      {terminou ? (
        <div className="st-moldura-painel">
          <p role="status">{vencedorDoTurno(placar) === 0 ? tt('cf.empate') : tt('cf.hist_resultado', { quem: vencedor(vencedorDoTurno(placar)) })}</p>
          <button type="button" className="cf-btn" onClick={onFechar}>{tt('cf.proximo')}</button>
        </div>
      ) : (
        <div className="st-classico-duelo">
          <div className="st-classico-cartas">
            <ArteImg nome="cenas/cena_varanda" className="st-classico-fundo" decorativa />
            <ArteImg nome="poses/paje_cartas" fallbackNome="retrato-20" className="st-classico-paje" decorativa />
            <figure>
              <ArteImg key={jogador.id} nome={`retrato-${String(jogador.id).padStart(2, '0')}`}
                fallbackNome="verso" className="st-classico-carta" decorativa />
              <figcaption>{jogador.nome}</figcaption>
            </figure>
            <figure>
              <ArteImg key={resultado ? paje.id : 'verso'} nome={resultado ? `retrato-${String(paje.id).padStart(2, '0')}` : 'verso'}
                fallbackNome="verso" className="st-classico-carta" decorativa />
              <figcaption>{resultado ? paje.nome : tt('cf.hist_paje')}</figcaption>
            </figure>
          </div>
          {resultado ? (
            <div className="st-moldura-painel st-classico-resultado">
              <p role="status">{tt(`cf.atrib_${resultado.atributo}`)} · {resultado.a} × {resultado.b} · {vencedor(resultado.r)}</p>
              <button type="button" className="cf-btn" onClick={continuar}>{tt('cf.proximo')}</button>
            </div>
          ) : (
            <div className="st-classico-atributos">
              {ATRIBUTOS_ORDEM.map(atributo => (
                <button key={atributo} type="button" className="cf-btn cf-btn-sec" onClick={() => comparar(atributo)}>
                  <span>{tt(`cf.atrib_curto_${atributo}`)}</span>
                  <strong>{valorClassico(jogador.atributos[atributo])}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </TelaBase>
  )
}

const ATALHOS_PRINCIPAIS = [
  ['mesas', 'cf.cass_mesa'],
  ['torres', 'cf.e4_torres'],
  ['copas', 'cf.e4_copas'],
  ['loja', 'cf.menu_loja'],
  ['colecao', 'cf.e4_colecao'],
  ['opcoes', 'cf.menu_opcoes'],
]

const ATALHOS_SERVICOS = [
  ['carteira', 'cf.cass_carteira'],
  ['cofre', 'cf.e4_cofre'],
  ['trofeus', 'cf.e4_trofeus'],
  ['conquistas', 'cf.e4_conquistas'],
]

export function TelaMapa({ save, destinoAnterior, mesaRapida, onJogarAgora, onDestino, onVoltar, onSair, tt, coleta, reduzir }) {
  return (
    <TelaBase
      titulo={tt('cf.hist_saguao')}
      onVoltar={onVoltar}
      lista
      largo
      tt={tt}
      className="st-cassino st-mapa"
      focoInicial={destinoAnterior ? `[data-destino="${destinoAnterior}"]` : ".st-saguao-jogar"}
      topoDireita={save && (
        <button type="button" className="cf-btn cf-btn-sec st-saguao-saldo" onClick={() => onDestino('carteira')}>
          {tt('cf.slot_fichas', { n: save.fichas })}
        </button>
      )}
      rodape={(
        <>
          <button type="button" className="cf-btn cf-btn-sec st-shell-voltar" onClick={onVoltar}>
            {tt('cf.voltar')}
          </button>
          {!isSwitch() && onSair && (
            <button type="button" className="cf-btn cf-btn-sec st-shell-voltar" onClick={onSair}>
              {tt('cf.menu_sair')}
            </button>
          )}
        </>
      )}
    >
      <div className="st-mapa-layout">
        <div className="st-mapa-vista" aria-live="polite">
          <ArteImg nome="salao_saguao_v" fallbackNome="cenarios/bg_saguao_ilusoes_1080x1920"
            className="st-mapa-fundo is-vertical" decorativa />
          <ArteImg nome="salao_saguao_h" fallbackNome="cenarios/bg_saguao_ilusoes_1920x1080"
            className="st-mapa-fundo is-horizontal" decorativa />
          <strong className="st-mapa-legenda">{tt('cf.hist_saguao')}</strong>
        </div>

        <div className="st-mapa-destinos">
          {Boolean(coleta) && (
            <p className={`st-e4-coleta${reduzir ? ' is-sem-movimento' : ''}`} role="status">
              <ArteImg nome="ui/ficha_25_caveira" decorativa />{tt('cf.e4_coletou', { n: coleta })}
            </p>
          )}

          {onJogarAgora && (
            <button type="button" className="cf-btn st-saguao-jogar" onClick={onJogarAgora}>
              <span>{tt('cf.saguao_jogar_agora')}</span>
              {mesaRapida && <small>{tt(`cf.cass_mesa_${mesaRapida.id}`)}</small>}
            </button>
          )}

          <div className="st-mapa-grade">
            {ATALHOS_PRINCIPAIS.map(([id, rotulo]) => (
              <button key={id} type="button" data-destino={id} className="cf-btn cf-btn-sec" onClick={() => onDestino(id)}>
                {tt(rotulo)}
              </button>
            ))}
          </div>

          <div className="st-mapa-extras">
            {ATALHOS_SERVICOS.map(([id, rotulo]) => (
              <button key={id} type="button" data-destino={id} className="cf-btn cf-btn-sec st-mapa-extra-btn" onClick={() => onDestino(id)}>
                {tt(rotulo)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </TelaBase>
  )
}

function NomeRival({ id, tt }) {
  return id ? tt(`cf.hist_rival_${id}`) : tt('cf.voce')
}

function RetratoRival({ id }) {
  return <ArteImg nome={`rivais/${id}`} fallbackNome={`retrato-${String(RETRATOS_RIVAIS[id]).padStart(2, '0')}`} decorativa />
}

function rotuloModificador(mod, tt) {
  if (!mod || mod === 'padrao') return tt('cf.mod_padrao')
  if (mod === 'faixa_dobrada') return tt('cf.mod_faixa_dobrada')
  return nomeDesafio({ tipo: mod, alvo: '?' }, tt)
}

export function TelaCampanhas({ tela, torres, save, idioma, selecionada, elemento, onVoltar, onJogar, tt }) {
  const [id, setId] = useState(selecionada ?? (tela === 'torres' ? 'torre_rua' : 'nivel50'))
  const [ranking, setRanking] = useState(null)
  const [dif, setDif] = useState(false)
  const [modReplay, setModReplay] = useState('padrao')
  const coluna = useRef(null)
  const torre = tela === 'torres'
  const config = torre ? CONFIG_TORRES[id] : COPAS[id]
  const itens = torre ? torres : COPAS
  const registro = save.progresso[tela][id]
  const nome = chave => torre ? (torres[chave].nome[idioma] ?? torres[chave].nome.pt) : tt(`cf.e4_copa_${chave}`)
  const fase = registro?.fase ?? 0
  useLayoutEffect(() => {
    const lista = coluna.current
    const andar = lista?.querySelector('[aria-current="step"]')
    if (!lista || !andar) return
    lista.scrollTop = andar.offsetTop - lista.offsetTop - (lista.clientHeight - andar.offsetHeight) / 2
  }, [id, fase])
  const platina = !!save.progresso.trofeus.platina
  const completo = torre && fase >= torres[id].andares.length
  const entrada = torre || !registro?.ativa ? config.taxa : 0
  const rival = torre ? torres[id].andares[fase]?.desafiante : registro?.ativa ? registro.chave[fase][0][1] : config.chave[0]
  const elegiveis = torre ? [] : cartasDaCopa(id, registro?.ativa ? registro.elemento : elemento)
  const totalDeck = torre ? config.tamanho : elegiveis.filter(c => save.cartasIds.includes(c.id)).length
  const podeJogar = save.fichas >= entrada && totalDeck >= 3
  const destaque = torre ? id : `arena_${id}`
  const historico = Object.entries(save.progresso.copas)
    .flatMap(([copa, r]) => (r.historico ?? []).map(partida => ({ ...partida, copa })))
    .filter(r => ranking === 'geral' || ranking === r.copa)
    .sort((a, b) => b.pontos - a.pontos || a.data.localeCompare(b.data))

  return (
    <TelaBase titulo={tt(`cf.e4_${tela}`)} onVoltar={onVoltar} lista largo tt={tt} className="st-cassino st-e4">
      <nav className="st-e4-seletor st-e4-campanhas" aria-label={tt(`cf.e4_${tela}`)}>
        {Object.keys(itens).map(chave => (
          <button key={chave} type="button" className="cf-btn cf-btn-sec"
            aria-pressed={chave === id} onClick={() => { setId(chave); setRanking(null); setDif(false); setModReplay('padrao') }}>
            {nome(chave)}
          </button>
        ))}
      </nav>
      <div className="st-e4-layout">
        <section className="st-e4-palco" aria-label={nome(id)}>
          <ArteImg key={destaque} nome={destaque} className="st-e4-fundo" decorativa />
          {torre ? (
            <ol className="st-e4-torre" ref={coluna}>
              {[...torres[id].andares].reverse().map(andar => (
                <li key={andar.andar} aria-current={fase === andar.andar - 1 ? 'step' : undefined}
                  className={fase >= andar.andar ? 'is-vencido' : ''}>
                  <span>{andar.andar}</span><RetratoRival id={andar.desafiante} />
                  <span><NomeRival id={andar.desafiante} tt={tt} /></span>
                  {fase >= andar.andar && <span aria-label={tt('cf.e4_vencido')}>✓</span>}
                </li>
              ))}
            </ol>
          ) : (
            <div className="st-e4-chave">
              {(registro?.chave ?? (id === 'campeao' ? [[[null, config.chave[0]]]] : [
                [[null, config.chave[0]], [config.chave[1], config.chave[2]], [config.chave[3], config.chave[4]], [config.chave[5], config.chave[6]]],
                [], [],
              ])).map((rodada, i) => (
                <section key={i} aria-current={registro?.ativa && fase === i ? 'step' : undefined}>
                  <h3>{tt('cf.e4_copa_rodada', { n: i + 1 })}</h3>
                  <ol>{rodada.map(([a, b], n) => <li key={n}><NomeRival id={a} tt={tt} /> × <NomeRival id={b} tt={tt} /></li>)}</ol>
                </section>
              ))}
            </div>
          )}
        </section>
        <section className="st-e4-info">
          <h3>{nome(id)}</h3>
          <p>{tt('cf.slot_fichas', { n: save.fichas })}</p>
          <p>{tt('cf.e4_inscricao', { n: entrada })}</p>
          {torre ? <p>{tt('cf.e4_torre_regras', { deck: config.tamanho, teto: config.teto ?? tt('cf.e4_sem_teto') })}</p> :
            <p>{tt(`cf.e4_regra_${id}`, { elemento: tt(`cf.e4_elem_${registro?.ativa ? registro.elemento ?? elemento : elemento}`) })}</p>}
          {torre && id === 'torre_kronos' && !completo && <p>{rotuloModificador(MODIFICADORES_KRONOS[fase], tt)}</p>}
          {torre && (platina || completo || (registro?.recorde ?? 0) >= torres[id].andares.length) && (!fase || completo) && (
            <button type="button" className="cf-btn cf-btn-sec st-e4-modificador"
              onClick={() => setModReplay(m => MODIFICADORES_REPLAY[(MODIFICADORES_REPLAY.indexOf(m) + 1) % MODIFICADORES_REPLAY.length])}>
              {tt('cf.mod_escolher', { mod: rotuloModificador(modReplay, tt) })}
            </button>
          )}
          {totalDeck < 3 && <p>{tt('cf.e4_sem_cartas')}</p>}
          {save.fichas < entrada && <p>{tt('cf.cass_sem_saldo')}</p>}
          {rival && <p><NomeRival id={rival} tt={tt} /></p>}
          {(platina || (!torre && (save.progresso.contadores.copa_primeira || 0) > 0)) && !registro?.ativa && (!torre || completo || !fase && registro?.dificil === undefined) && (
            <button type="button" className="cf-btn cf-btn-sec" aria-pressed={dif} onClick={() => setDif(!dif)}>
              {tt('cf.e4_dificil')}
            </button>
          )}
          {!completo ? (
            <button type="button" className="cf-btn" disabled={!podeJogar}
              onClick={() => onJogar(tela, id, registro?.dificil ?? dif, false, modReplay)}>
              {tt(entrada ? 'cf.e4_inscrever' : 'cf.continuar')}
            </button>
          ) : (
            <button type="button" className="cf-btn" disabled={!podeJogar} onClick={() => onJogar(tela, id, dif, true, modReplay)}>
              {tt('cf.e4_rejogar')}
            </button>
          )}
          {!torre && (
            <div className="st-e4-seletor">
              <button type="button" className="cf-btn cf-btn-sec" aria-pressed={ranking === id} onClick={() => setRanking(id)}>
                {tt('cf.e4_ranking_copa')}
              </button>
              <button type="button" className="cf-btn cf-btn-sec" aria-pressed={ranking === 'geral'} onClick={() => setRanking('geral')}>
                {tt('cf.e4_ranking_geral')}
              </button>
            </div>
          )}
          {ranking && (historico.length ? (
            <>
              <p>{tt('cf.e4_ranking_pontos', { n: historico.reduce((soma, item) => soma + item.pontos, 0) })}</p>
              <ol className="st-e4-ranking">{historico.map((r, i) => <li key={i}>
                {tt('cf.e4_ranking_linha', { copa: nome(r.copa), lugar: r.lugar, pontos: r.pontos })} · {new Date(r.data).toLocaleDateString(idioma)}
              </li>)}</ol>
            </>
          ) : <p>{tt('cf.e4_ranking_vazio')}</p>)}
        </section>
      </div>
    </TelaBase>
  )
}

function MoedasCofre({ coleta, reduzir, tt }) {
  if (!coleta) return null
  return (
    <div className="st-cofre-coleta" role="status">
      <PilhaFichas valor={coleta} reduzida={reduzir} />
      <strong>{tt('cf.e4_coletou', { n: coleta })}</strong>
    </div>
  )
}

export function TelaCofre({ save, coleta, onColetar, onVoltar, tt }) {
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const info = saldoCofre(save, agora)
  return (
    <TelaBase titulo={tt('cf.e4_cofre')} onVoltar={onVoltar} largo tt={tt} className="st-cassino st-e4 st-cofre">
      <div className="st-e4-layout">
        <div className="st-cofre-palco">
          <ArteImg nome="cofre" className="st-cofre-arte" decorativa />
          <MoedasCofre key={save.progresso.cofreDesde} coleta={coleta} reduzir={save.opcoes.reduzirMovimento} tt={tt} />
        </div>
        <section className="st-moldura-painel st-e4-info">
          <p>{tt('cf.e4_cofre_taxa', { taxa: info.taxa, teto: info.teto, nivel: info.nivel })}</p>
          <p>{tt('cf.e4_cofre_pronto', { n: info.valor })}</p>
          <p>{tt('cf.slot_fichas', { n: save.fichas })}</p>
          <button type="button" className="cf-btn" disabled={!info.valor} onClick={() => { onColetar(); setAgora(Date.now()) }}>
            {tt('cf.e4_coletar')}
          </button>
        </section>
      </div>
    </TelaBase>
  )
}

const traduza = (texto, idioma) => texto?.[idioma] ?? texto?.pt

export function TelaAcervo({ tela, save, idioma, onVoltar, onReplay, tt }) {
  const [pagina, setPagina] = useState('banda')
  const [filtro, setFiltro] = useState('todas')
  const p = save.progresso
  const platina = !!p.trofeus.platina
  const total = Object.keys(p.conquistas).length
  const base = PAGINAS_ALBUM[pagina]
  const obtidas = base.filter(c => save.cartasIds.includes(c.id)).length
  const nomeTrofeu = id => CONFIG_TORRES[id] ? traduza(roteiroDe('torres').torres[id].nome, idioma)
    : tt(id === 'platina' ? 'cf.e4_platina' : `cf.e4_copa_${id}`)
  return (
    <TelaBase
      titulo={tt(`cf.e4_${tela}`)}
      onVoltar={onVoltar}
      lista
      largo
      tt={tt}
      className={`st-cassino st-e4 st-e4-acervo${platina ? ' is-platina' : ''}`}
    >
      {tela === 'colecao' && (
        <>
          <nav className="st-e4-seletor" aria-label={tt('cf.e4_colecao')}>
            {Object.keys(PAGINAS_ALBUM).map(id => (
              <button key={id} type="button" className="cf-btn cf-btn-sec"
                aria-pressed={pagina === id} onClick={() => setPagina(id)}>
                {tt(`cf.e4_album_${id}`)}
              </button>
            ))}
          </nav>
          <section key={pagina} className={`st-e4-palco st-e4-album${p.album[pagina] ? ' is-completo' : ''}${save.opcoes.reduzirMovimento ? ' is-sem-movimento' : ''}`}>
            <ArteImg nome="album" className="st-e4-fundo" decorativa />
            <p>{tt('cf.colecao_resumo', { obtidas, total: base.length })}</p>
            {p.album[pagina] && <p className="st-e4-premio">{tt('cf.e4_album_premio', { n: 250 })}</p>}
            <ul className="st-e4-cartas">
              {base.map(c => {
                const tem = save.cartasIds.includes(c.id)
                return (
                  <li key={c.id} className={tem ? '' : 'is-faltante'}>
                    <ArteImg nome={`retrato-${String(c.id).padStart(2, '0')}`} fallbackNome="verso" decorativa />
                    <span>{tem ? c.nome : tt('cf.e4_carta_faltante', { n: c.id })}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        </>
      )}
      {tela === 'trofeus' && (
        <section className="st-e4-palco st-e4-estante">
          <ArteImg nome="sala_trofeus" className="st-e4-fundo" decorativa />
          <ul>{[...Object.keys(CONFIG_TORRES), ...Object.keys(COPAS), 'platina'].map(id => {
            const data = p.trofeus[id]
            return (
              <li key={id} className={data ? '' : 'is-faltante'}>
                <div className="st-trofeu-pedestal"><ArteImg nome={`trofeu_${id}`} decorativa /></div>
                <strong>{nomeTrofeu(id)}</strong>
                {data && <time dateTime={data}>{new Date(data).toLocaleDateString(idioma)}</time>}
              </li>
            )
          })}</ul>
        </section>
      )}
      {tela === 'conquistas' && (
        <>
          <p>{tt('cf.e4_progresso', { n: total, total: conquistas.length, pct: Math.floor(total * 100 / conquistas.length) })}</p>
          <div className="st-e4-seletor">
            {['todas', 'liberadas', 'faltando'].map(id => (
              <button key={id} type="button" className="cf-btn cf-btn-sec"
                aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
                {tt(`cf.e4_${id}`)}
              </button>
            ))}
          </div>
          {platina && (
            <div className="st-e4-seletor">
              <button type="button" className="cf-btn" onClick={() => onReplay('torres')}>{tt('cf.e4_replay_torres')}</button>
              <button type="button" className="cf-btn" onClick={() => onReplay('copas')}>{tt('cf.e4_replay_copas')}</button>
            </div>
          )}
          <ul className="st-e4-conquistas">
            {conquistas.filter(c => filtro === 'todas' || !!p.conquistas[c.id] === (filtro === 'liberadas')).map(c => {
              const ganhou = !!p.conquistas[c.id]
              const progresso = ganhou ? c.meta : Math.min(c.meta, progressoConquista(save, c.id, total))
              const oculta = c.oculta && !ganhou
              return (
                <li key={c.id}>
                  <strong className="st-conquista-titulo">
                    <ArteImg nome={`ui/conquista_${oculta ? 'oculta' : c.id}`} fallbackNome="trofeu_platina" decorativa />
                    {oculta ? tt('cf.e4_oculta') : traduza(c.nome, idioma)}
                  </strong>
                  <p>{traduza((oculta ? c.dica : null) ?? c.descricao, idioma)}</p>
                  <progress value={progresso} max={c.meta} aria-label={tt('cf.e4_meta', { n: progresso, total: c.meta })} />
                  <span>{tt('cf.e4_meta', { n: progresso, total: c.meta })} · {tt('cf.slot_fichas', { n: c.fichas })}</span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </TelaBase>
  )
}
