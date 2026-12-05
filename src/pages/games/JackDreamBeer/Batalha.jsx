import { useEffect, useRef, useState } from 'react'
import { arteJack } from './arte'
import { sfx } from './Som'
import { ESPOLIO_DO_RIVAL, ROTAS } from './world'
import { CARGA_ESPECIAL, CONFRONTOS, GOLE, TRECHOS, encontroAtual, trechoAtual } from './combate'
import { XpMembro } from './Progresso'
import './Batalha.css'

const ARTES_MEMBRO = { jack: 'jack-percurso', kim: 'kim-diabo-percurso', nina: 'nina-percurso' }

export function RetratoMembro({ id }) {
  const retrato = arteJack(`retrato-${id}`)
  return (
    <span className="jdb-retrato-membro" data-folha={!retrato}>
      <img src={retrato ?? arteJack(ARTES_MEMBRO[id])} alt="" />
    </span>
  )
}

export function FolhaMembro({ id, acao }) {
  return (
    <div className="jdb-percurso-sprite" data-acao={acao}>
      <img src={arteJack(ARTES_MEMBRO[id])} alt="" />
    </div>
  )
}

function MedidorVida({ vida, maxima, nome }) {
  return <meter min={0} max={maxima} value={vida} aria-label={nome} />
}

function FichaMembro({ membro, progresso, t, selecionar, selecionado }) {
  const { id, vida, vidaMax, carga, cargaMax, ko } = membro
  const nome = t(`membro-${id}`)
  return (
    <div className="jdb-luta-ficha jdb-luta-membro" data-membro={id} data-ko={ko} data-selecionado={selecionado}>
      {selecionar ? (
        <button type="button" className="jdb-luta-alvo" aria-label={nome} aria-describedby="jdb-alvo-atual" aria-pressed={selecionado}
          disabled={ko} onClick={selecionar}><RetratoMembro id={id} /></button>
      ) : <RetratoMembro id={id} />}
      <div className="jdb-luta-medidores">
        <strong>{nome}</strong>
        <XpMembro membro={progresso ?? membro} t={t} />
        <MedidorVida vida={vida} maxima={vidaMax} nome={`${nome} · ${t('vida')}`} />
        <span className="jdb-luta-vida">{vida}/{vidaMax}</span>
        <span className="jdb-luta-cargas" role="meter" aria-label={`${nome} · ${t('cargaMembro')}`}
          aria-valuemin={0} aria-valuemax={cargaMax} aria-valuenow={carga}>
          {Array.from({ length: cargaMax }, (_, i) => <i key={i} data-cheio={i < carga} />)}
        </span>
      </div>
    </div>
  )
}

function posicionar(x, escala) {
  return elemento => {
    if (!elemento) return
    elemento.style.setProperty('--jdb-x', `${x}%`)
    if (escala != null) elemento.style.setProperty('--jdb-escala', escala)
  }
}

function Efeito({ tipo, x }) {
  return <span className="jdb-fx-impacto" data-efeito={tipo} ref={x == null ? undefined : posicionar(x)} aria-hidden="true" />
}

function Combatente({ membro, atacou, especial, parado, passo, posicao, cura, ferida }) {
  const acao = membro.ko ? 'ko' : atacou ? especial ? 'forte' : 'golpe' : parado ? 'guarda' : 'passo'
  return (
    <div className="jdb-percurso-membro" data-membro={membro.id} data-faixa={membro.faixa} ref={posicionar(posicao)}>
      <FolhaMembro key={atacou ? passo : acao} id={membro.id} acao={acao} />
      {ferida > 0 && <Efeito key={`ferida-${passo}`} tipo="ferida" />}
      {cura > 0 && <Efeito key={`cura-${passo}`} tipo="cura" />}
      {ferida > 0 && <span key={`dano-${passo}`} className="jdb-luta-dano jdb-luta-ferida" aria-hidden="true">−{ferida}</span>}
      {cura > 0 && <span key={`gole-${passo}`} className="jdb-luta-dano jdb-luta-cura" aria-hidden="true">+{cura}</span>}
    </div>
  )
}

function coordenada(distancia, trecho) {
  return 15 + 217 * (distancia - trecho.inicio) / (trecho.fim - trecho.inicio)
}

export function Batalha({ batalha, membros, velocidade, t, agir }) {
  const { rota, vidaRival, passo, ultimo, distancia } = batalha
  const [alvoEscolhido, setAlvoEscolhido] = useState(null)
  const combatentes = batalha.combatentes ?? [{
    id: 'jack', faixa: 'frente', vida: batalha.vida, vidaMax: batalha.vidaMax, ko: batalha.vida <= 0,
    carga: batalha.carga ?? 0, cargaMax: batalha.cargaMax ?? CARGA_ESPECIAL,
  }]
  const emBando = combatentes.length > 1
  const alvo = emBando ? combatentes.find(membro => membro.id === alvoEscolhido && !membro.ko) : null
  const candidatos = alvo ? [alvo] : combatentes.filter(membro => !membro.ko)
  const gole = typeof ultimo?.gole === 'number' ? { id: 'jack', cura: ultimo.gole } : ultimo?.gole
  const atacantes = ultimo?.dano > 0 ? ultimo.participantes ?? [ultimo.atacante ?? 'jack'] : []
  const combo = Boolean(ultimo?.combo)
  const encontro = encontroAtual(batalha)
  const trecho = trechoAtual(rota, distancia)
  const lutando = vidaRival != null && !!encontro
  // no passo da chegada a posição ainda está andando: só entra em guarda depois, e aí trava a posição
  const parado = lutando && ultimo != null
  const distanciaInteira = Math.floor(distancia)
  const frenteMundo = coordenada(distancia, trecho)
  const camera = Math.min(150, Math.max(0, frenteMundo - 42))
  const posicaoFrente = Math.max(8 + (combatentes.length - 1) * 9, frenteMundo - camera)
  const rivais = CONFRONTOS[rota]
  const caiu = ultimo?.derrotado ? rivais[batalha.etapa - 1] : null
  const adversarios = rivais.slice(batalha.etapa, batalha.etapa + 2)
    .filter(alvo => alvo.inicio >= trecho.inicio && alvo.inicio < trecho.fim)
    .map(alvo => {
      const rivalMundo = coordenada(alvo.inicio, trecho)
      const aprox = Math.min(19, (rivalMundo - frenteMundo) * .32)
      return {
        ...alvo,
        x: Math.max(posicaoFrente + 11, rivalMundo - camera - aprox),
        animacao: alvo.inicio !== encontro?.inicio || !parado ? 'passo'
          : ultimo.recebeu ? 'golpe' : ultimo.dano ? 'atingido' : 'parado',
      }
    })
    .filter(alvo => alvo.x <= 107)
  if (caiu) {
    adversarios.unshift({ ...caiu, x: posicaoFrente + 11, animacao: 'cair' })
  }
  // som de cada troca (só quando a luta está na tela)
  const ouvido = useRef(passo)
  useEffect(() => {
    if (ouvido.current === passo || !ultimo) return
    ouvido.current = passo
    if (ultimo.gole) return sfx.gole()
    if (ultimo.especial) sfx.especial()
    else if (ultimo.dano) sfx.soco()
    if (ultimo.recebeu) setTimeout(sfx.ferido, 160)
    if (ultimo.derrotado) setTimeout(sfx.queda, 120)
  }, [passo, ultimo])
  const largou = caiu && ESPOLIO_DO_RIVAL[caiu.rival] && (batalha.espolio?.[ESPOLIO_DO_RIVAL[caiu.rival]] ?? 0) > 0
    ? ESPOLIO_DO_RIVAL[caiu.rival] : null
  useEffect(() => { if (largou) setTimeout(sfx.espolio, 380) }, [largou, passo])
  const xRival = adversarios.find(a => a.animacao !== 'passo')?.x ?? posicaoFrente + 11
  const alvoFerido = ultimo?.alvoJack ?? 'jack'
  const alvoRotulo = alvo ? ` · ${t(`membro-${alvo.id}`)}` : ''
  const golesRestantes = GOLE.maximo - (batalha.goles ?? 0)
  return (
    <section className="jdb-luta jdb-travessia" aria-labelledby="jdb-luta-titulo">
      <header className="jdb-luta-topo">
        <h2 id="jdb-luta-titulo">{t(trecho.nome)}</h2>
        <span>{distanciaInteira}%</span>
      </header>
      <figure key={trecho.arte} className="jdb-luta-palco" data-transporte={!!trecho.transporte} data-parado={parado}
        data-tremor={combo || ultimo?.especial ? 'forte' : ultimo?.recebeu ? 'leve' : undefined} data-passo={passo % 2}
        ref={elemento => elemento?.style.setProperty('--jdb-passo-tempo', `${1000 / velocidade}ms`)}>
        <img className="jdb-luta-cenario" src={arteJack(trecho.arte)} alt=""
          ref={trecho.transporte ? undefined : posicionar(-camera)} />
        <div className="jdb-luta-fichas">
          {!emBando && <FichaMembro membro={combatentes[0]} progresso={membros?.[combatentes[0].id]} t={t} />}
          {lutando && (
            <div className="jdb-luta-ficha" data-lado="rival">
              <div><strong>{t(encontro.rival)}</strong><span>{vidaRival}/{encontro.vida}</span></div>
              <MedidorVida vida={vidaRival} maxima={encontro.vida} nome={t(encontro.rival)} />
            </div>
          )}
        </div>
        {trecho.transporte ? (
          <figcaption className="jdb-chegada"><img src={arteJack('nav-viagem')} alt="" />{t('destinoViaduto')}</figcaption>
        ) : (
          <>
            {combatentes.map(membro => (
              <Combatente key={membro.id} membro={membro} atacou={atacantes.includes(membro.id)} especial={ultimo?.especial}
                parado={parado} passo={passo} posicao={posicaoFrente} cura={gole?.id === membro.id ? gole.cura : 0}
                ferida={alvoFerido === membro.id ? ultimo?.recebeu : 0} />
            ))}
            {adversarios.map(rival => (
              <div key={rival.inicio} className="jdb-percurso-rival" data-rival={rival.rival} ref={posicionar(rival.x, rival.escala)}>
                <div key={['golpe', 'atingido'].includes(rival.animacao) ? passo : rival.animacao}
                  className="jdb-percurso-rival-sprite" data-acao={rival.animacao}>
                  <img src={arteJack(`rival-${rival.rival}`)} alt="" />
                </div>
              </div>
            ))}
            {ultimo?.dano > 0 && (
              <Efeito key={`fx-${passo}`} tipo={combo ? 'bando' : ultimo.especial ? 'especial' : 'impacto'} x={xRival - 3} />
            )}
            {largou && <img key={`esp-${passo}`} className="jdb-fx-espolio" src={arteJack(`espolio-${largou}`)} alt="" ref={posicionar(xRival)} />}
            {(combo || ultimo?.especial) && <span key={`flash-${passo}`} className="jdb-fx-flash" data-bando={combo} aria-hidden="true" />}
            {combo && <span className="jdb-luta-combo" role="status">{t('golpeDoBando')}</span>}
            {ultimo?.dano > 0 && <span key={`dano-${passo}`} className="jdb-luta-dano jdb-luta-acerto" ref={posicionar(xRival)} aria-hidden="true">−{ultimo.dano}</span>}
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
      {emBando && (
        <div className="jdb-luta-bando" role="group" aria-label={t('alvoDoBando')}>
          {combatentes.map(membro => (
            <FichaMembro key={membro.id} membro={membro} progresso={membros?.[membro.id]} t={t} selecionado={alvo?.id === membro.id}
              selecionar={() => setAlvoEscolhido(alvo?.id === membro.id ? null : membro.id)} />
          ))}
        </div>
      )}
      {emBando && <p id="jdb-alvo-atual" className="jdb-luta-alvo-atual" role="status">
        {alvo ? t('alvoSelecionado').replace('{membro}', t(`membro-${alvo.id}`)) : t('alvoAutomatico')}
      </p>}
      <div className="jdb-luta-golpes">
        <button type="button" className="jdb-medalha jdb-medalha-g" data-jdb-atalho="x" aria-label={`${t('gole')}${alvoRotulo} (Q / X)`}
          disabled={golesRestantes <= 0 || !!batalha.comando || !candidatos.some(membro => membro.vida < membro.vidaMax)}
          onClick={() => agir('gole', alvo?.id)}>
          <img src={arteJack('icone-garrafa') ?? arteJack('acao-curar')} alt="" />
          <small>{golesRestantes}</small>
        </button>
        <button type="button" className="jdb-medalha jdb-medalha-g" data-jdb-atalho="y" aria-label={`${t('especial')}${alvoRotulo} (E / Y)`}
          disabled={!lutando || !!batalha.comando || batalha.especial || !candidatos.some(membro => membro.carga >= membro.cargaMax)}
          onClick={() => agir('especial', alvo?.id)}>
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
      <p>{t(rota)} · {t('nivel')} {resultado.nivel ?? 1}</p>
      {resultado.xp > 0 && <p className="jdb-item-nivel">+{resultado.xp} XP</p>}
      {Object.keys(premio).length > 0 && (
        <div className="jdb-luta-premio">
          {Object.entries(premio).map(([id, total]) => (
            <span key={id}><img src={arteJack(`icone-${id}`)} alt="" /> +{total} {t(id)}</span>
          ))}
        </div>
      )}
      {resultado.espolio && Object.keys(resultado.espolio).length > 0 && (
        <div className="jdb-luta-premio jdb-luta-espolio" aria-label={t('espolio')}>
          {Object.entries(resultado.espolio).map(([id, total]) => (
            <span key={id}><img src={arteJack(`espolio-${id}`)} alt="" /> +{total} {t(id)}</span>
          ))}
        </div>
      )}
      {!venceu && rota !== 'ilha' && <p>{t('dicaFarm')}</p>}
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
