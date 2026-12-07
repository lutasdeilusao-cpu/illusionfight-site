import { useEffect, useRef, useState } from 'react'
import { arteJack } from './arte'
import { sfx } from './Som'
import { ITENS_CURA, ROTAS } from './world'
import { CONFRONTOS, TRECHOS, SEGUNDOS_POR_PASSO, podeComandarCombate, trechoAtual } from './combate'
import { AlternarCura, IconeCura, TutorialCura } from './Cura'
import { IconeMoeda } from './IconeCerveja'
import { XpMembro } from './Progresso'
import './Batalha.css'
import { FAIXAS } from './bando'
import { marcasDoPalco } from './palco'

const ARTES_MEMBRO = { jack: 'jack-percurso', kim: 'kim-diabo-percurso', nina: 'nina-percurso' }

export function RetratoMembro({ id, ko = false, ferido = false, atacando = false, especial = false, danoRecente = false }) {
  const grade6x = arteJack(`retratos-${id}-6x`)
  if (grade6x) {
    const [col, row] = ko ? [2, 1]
      : danoRecente ? [0, 1]
      : especial ? [2, 0]
      : atacando ? [1, 0]
      : ferido ? [1, 1]
      : [0, 0]
    const estado = ko ? 'ko' : danoRecente ? 'dano' : especial ? 'especial' : atacando ? 'atacando' : ferido ? 'ferido' : 'neutro'
    return (
      <span
        className="jdb-retrato-membro jdb-retrato-6x"
        data-estado={estado}
        style={{
          backgroundImage: `url("${grade6x}")`,
          backgroundPosition: `${col * 50}% ${row * 100}%`,
        }}
        aria-hidden="true"
      />
    )
  }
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

function FichaMembro({ membro, progresso, t, ataque, danoRecente, selecionado, lutando, selecionar, automatica }) {
  const { id, vida, vidaMax, carga, cargaMax, ko } = membro
  const nome = t(`membro-${id}`)
  const ferido = !ko && vidaMax > 0 && vida / vidaMax <= 0.35
  const atacando = Boolean(ataque)
  const especial = Boolean(ataque?.especial) || (cargaMax > 0 && carga >= cargaMax)
  const Elemento = automatica ? 'div' : 'button'
  const controle = automatica ? {} : { type: 'button', 'aria-pressed': selecionado,
    onClick: () => selecionar(selecionado ? null : id) }
  return (
    <Elemento {...controle} className="jdb-luta-ficha jdb-luta-membro" data-membro={id} data-ko={ko}
      data-ferido={ferido || undefined} data-especial={especial || undefined} data-dano={danoRecente || undefined}
      aria-label={`${nome} · ${ko ? t('nocauteado') : `${t('vida')} ${vida}/${vidaMax}`}`}>
      <span className="jdb-luta-retrato">
        <RetratoMembro id={id} ko={ko} ferido={ferido} atacando={atacando} especial={especial} danoRecente={danoRecente} />
        <strong>{nome}</strong>
      </span>
      <MedidorVida vida={vida} maxima={vidaMax} nome={`${nome} · ${t('vida')}`} />
      <span className="jdb-luta-condicao">
        <span className="jdb-luta-vida">{vida}/{vidaMax}</span>
        <span>{t(ko ? 'nocauteado' : lutando ? 'lutando' : 'aCaminho')}</span>
      </span>
      <span className="jdb-luta-cargas" role="meter" aria-label={`${nome} · ${t('cargaMembro')}`}
        aria-valuemin={0} aria-valuemax={cargaMax} aria-valuenow={carga}>
        {Array.from({ length: cargaMax }, (_, i) => <i key={i} data-cheio={i < carga} />)}
      </span>
      <XpMembro membro={progresso ?? membro} t={t} />
    </Elemento>
  )
}

function posicionar(x, escala) {
  return elemento => {
    if (!elemento) return
    elemento.style.setProperty('--jdb-x', `${x}%`)
    if (escala != null) elemento.style.setProperty('--jdb-escala', escala)
  }
}

const VFX_ESPECIAL = {
  jack: 'vfx-poder-jack',
  kim: 'vfx-poder-kim',
  nina: 'vfx-poder-nina',
}

function Impacto({ dano, cura, tipo, atacante, passo, sangue }) {
  if (!(dano || cura)) return null
  const vfxNome = tipo === 'combo' || tipo === 'bando' ? 'vfx-combo-triplo'
    : tipo === 'forte' || tipo === 'especial' ? (VFX_ESPECIAL[atacante] ?? 'vfx-poder-jack')
    : 'vfx-impacto-forte'
  const vfxSrc = dano > 0 ? arteJack(vfxNome) : null
  return (
    <span className="jdb-efeitos-alvo" aria-hidden="true">
      {vfxSrc && <span key={`vfx-${passo}`} className="jdb-fx-vfx" style={{ backgroundImage: `url("${vfxSrc}")` }} />}
      <span key={`fx-${passo}`} className="jdb-fx-impacto" data-efeito={tipo} />
      {sangue && dano > 0 && <span key={`sangue-${passo}`} className="jdb-fx-sangue" />}
      {dano > 0 && <span key={`dano-${passo}`} className="jdb-luta-dano" data-efeito={tipo}>−{dano}</span>}
      {cura > 0 && <span key={`cura-${passo}`} className="jdb-luta-dano jdb-luta-cura">+{cura}</span>}
    </span>
  )
}

function Combatente({ membro, golpe, lutando, passo, lugar, cura, ferida, sangue, t }) {
  const acao = membro.ko ? 'ko' : golpe ? golpe.especial ? 'forte' : 'golpe' : lutando ? 'guarda' : 'passo'
  return (
    <div className="jdb-percurso-membro" data-membro={membro.id} data-faixa={lugar.faixa}
      data-alvo={lugar.alvo} ref={posicionar(lugar.x)}>
      <FolhaMembro key={golpe ? passo : acao} id={membro.id} acao={acao} />
      <div className="jdb-vida-no-palco">
        <MedidorVida vida={membro.vida} maxima={membro.vidaMax} nome={`${t(`membro-${membro.id}`)} · ${t('vida')}`} />
      </div>
      <Impacto dano={ferida} cura={cura} tipo={cura ? 'cura' : 'ferida'} passo={passo} sangue={sangue} />
    </div>
  )
}

function Rival({ inimigo, golpe, acertos, chegou, entrada, combo, espolio, passo, t }) {
  const caiu = !inimigo.vida
  const acao = caiu ? 'cair' : golpe ? 'golpe' : acertos.length ? 'atingido' : chegou ? 'andando' : 'parado'
  const dano = acertos.reduce((total, acerto) => total + acerto.dano, 0)
  const acertoEspecial = acertos.find(acerto => acerto.especial)
  const efeito = combo ? 'bando' : acertoEspecial ? 'especial' : 'impacto'
  const atacante = acertoEspecial?.atacante ?? acertos[0]?.atacante
  return (
    <div className="jdb-percurso-rival" data-rival={inimigo.rival} data-inimigo={inimigo.id}
      data-alvo={inimigo.alvo} data-faixa={inimigo.faixa} data-chegou={chegou} data-entrada={entrada} data-caiu={caiu}
      ref={posicionar(inimigo.x, inimigo.escala)}>
      <div key={golpe || dano ? passo : acao} className="jdb-percurso-rival-sprite" data-acao={acao}>
        <img src={arteJack(`rival-${inimigo.rival}`)} alt="" />
      </div>
      <div className="jdb-vida-no-palco">
        <MedidorVida vida={inimigo.vida} maxima={inimigo.vidaMax} nome={`${t(inimigo.rival)} · ${t('vida')}`} />
      </div>
      <Impacto dano={dano} tipo={efeito} atacante={atacante} passo={passo} sangue />
      {espolio && <img className="jdb-fx-espolio" src={arteJack(`espolio-${espolio}`)} alt="" />}
    </div>
  )
}

function lugaresNasFaixas(atores, centro) {
  const ocupacao = {}
  const totais = {}
  for (const ator of atores) totais[ator.faixa] = (totais[ator.faixa] ?? 0) + 1
  return atores.map(ator => {
    const indice = ocupacao[ator.faixa] ?? 0
    ocupacao[ator.faixa] = indice + 1
    // Bando solto, sem fila nem escada: o do meio vai mais à frente e o de trás fica recuado
    const recuo = { frente: 5, meio: -3, tras: 13 }[ator.faixa] ?? 0
    const espaco = 16
    const largura = (totais[ator.faixa] - 1) * espaco
    const ajuste = atores.length === 1 ? 0 : recuo
    const inicio = centro - ajuste - largura / 2
    return { ...ator, x: inicio + indice * espaco }
  })
}

export function Batalha({ batalha, membros, velocidade, estoque, curaAuto, nivelBando, tutorialCuraVisto, t, agir,
  automatica = false, navegacao, resumo }) {
  const { rota, passo, ultimo, distancia, combatentes, inimigos } = batalha
  const [alvoEscolhido, setAlvoEscolhido] = useState(null)
  const [inimigosAoMontar] = useState(() => new Set(inimigos.map(inimigo => inimigo.id)))
  const alvo = combatentes.find(membro => membro.id === alvoEscolhido)
  const [eventoAoMontar] = useState(() => ultimo)
  const evento = ultimo === eventoAoMontar ? null : ultimo
  const cura = evento?.cura
  const golpes = evento?.golpes ?? []
  const { trecho, x: posicaoBando, camera, saindo } = marcasDoPalco(batalha)
  const restantes = inimigos.filter(inimigo => inimigo.vida > 0)
  const lutando = restantes.length > 0
  const emCombate = lutando || !!evento?.derrotado
  const principal = inimigos[0]
  // Fora da luta cada membro volta para a própria faixa: ninguém anda em cima do outro
  const faixaDeOrigem = Object.fromEntries(combatentes.map((membro, i) => [membro.id, FAIXAS[i % FAIXAS.length]]))
  const aliadosNoPalco = lugaresNasFaixas(combatentes.map(membro => {
    const ataque = golpes.find(golpe => golpe.atacante === membro.id)
    const feridas = golpes.filter(golpe => golpe.alvo === membro.id)
    const adversario = restantes.find(inimigo => inimigo.id === membro.alvo)
    return {
      id: membro.id, membro, ataque, alvo: ataque?.alvo ?? membro.alvo,
      faixa: !emCombate ? faixaDeOrigem[membro.id]
        : ataque?.faixa ?? feridas.find(golpe => golpe.atacante)?.faixa ?? adversario?.faixa ?? membro.faixa,
      sangue: feridas.some(golpe => golpe.atacante),
      ferida: feridas.reduce((total, golpe) => total + golpe.dano, 0),
    }
  }), posicaoBando)
  const rivaisNoPalco = inimigos
    .filter(inimigo => inimigo.vida > 0 || golpes.some(golpe => golpe.alvo === inimigo.id))
    .map(inimigo => {
      const acerto = golpes.find(golpe => golpe.alvo === inimigo.id)
      const aliado = aliadosNoPalco.find(lugar => lugar.id === (acerto?.atacante ?? inimigo.alvo))
      return { ...inimigo, faixa: acerto?.faixa ?? inimigo.faixa, x: (aliado?.x ?? posicaoBando) + 13 }
    })
  const combo = Boolean(evento?.combo)

  const instanteImpacto = Math.min(480, SEGUNDOS_POR_PASSO * 200 / velocidade)
  const ouvido = useRef(ultimo)
  useEffect(() => {
    if (!ultimo || ouvido.current === ultimo) return undefined
    ouvido.current = ultimo
    if (ultimo.cura) { sfx.cura(); return undefined }
    const sons = []
    if (ultimo.especial || ultimo.dano) sons.push(setTimeout(ultimo.especial ? sfx.especial : sfx.soco, instanteImpacto))
    if (ultimo.recebeu) sons.push(setTimeout(sfx.ferido, instanteImpacto))
    if (ultimo.golpes?.some(golpe => golpe.queda)) sons.push(setTimeout(sfx.queda, instanteImpacto + 120))
    if (ultimo.espolio) sons.push(setTimeout(sfx.espolio, instanteImpacto + 240))
    return () => sons.forEach(clearTimeout)
  }, [ultimo, instanteImpacto])

  const nomeAlvo = alvo ? t(`membro-${alvo.id}`) : ''
  const podeUsar = (tipo, item) => podeComandarCombate(batalha, { tipo, id: alvo?.id, item }, estoque)
  const chegou = lutando && batalha.aproximando === true
  const chaveReacao = principal ? `falaJack-${principal.rival}` : ''
  const textoReacao = principal ? (t(chaveReacao) !== chaveReacao ? t(chaveReacao) : t('falaJack-padrao')) : ''
  return (
    <section className="jdb-luta jdb-travessia" aria-labelledby="jdb-luta-titulo" data-automatica={automatica}>
      <div className="jdb-luta-cena">
        {navegacao}
        <header className="jdb-luta-topo">
          <h2 id="jdb-luta-titulo">{t(trecho.nome)}</h2>
          <span>{Math.floor(distancia)}%</span>
        </header>
        <div className="jdb-luta-moldura">
          <figure key={trecho.inicio} className="jdb-luta-palco" data-transporte={!!trecho.transporte} data-lutando={(lutando && !chegou) || undefined} data-saindo={saindo || undefined}
            data-tremor={combo || evento?.especial ? 'forte' : evento?.recebeu ? 'leve' : undefined} data-passo={passo % 2}
            ref={elemento => elemento?.style.setProperty('--jdb-passo-tempo', `${SEGUNDOS_POR_PASSO * 1000 / velocidade}ms`)}>
            <img className="jdb-luta-cenario" src={arteJack(trecho.arte)} alt=""
              ref={trecho.transporte ? undefined : posicionar(-camera)} />
            {trecho.transporte ? (
              <figcaption className="jdb-chegada"><img src={arteJack('nav-viagem')} alt="" />{t('destinoViaduto')}</figcaption>
            ) : (
              <>
                <div className="jdb-luta-chao" aria-hidden="true" ref={posicionar(-camera)} />
                <figcaption className="jdb-luta-setor" aria-hidden="true">{t(trecho.nome)}</figcaption>
                {!!inimigos.length && <div className="jdb-encontro">
                  <strong>{t(principal.rival)}</strong>
                  <span>{t('inimigosRestantes').replace('{vivos}', restantes.length).replace('{total}', inimigos.length)}</span>
                </div>}
                {principal && !inimigosAoMontar.has(principal.id) && (
                  <div key={principal.id} className="jdb-fala-jack" role="status">
                    <span>“{textoReacao}”</span>
                  </div>
                )}
                {aliadosNoPalco.map(lugar => (
                  <Combatente key={lugar.id} membro={lugar.membro} golpe={lugar.ataque} lugar={lugar}
                    lutando={emCombate && !chegou} passo={passo} t={t} ferida={lugar.ferida} sangue={lugar.sangue}
                    cura={cura?.id === lugar.id ? cura.cura : 0} />
                ))}
                {rivaisNoPalco.map((inimigo, i) => (
                  <Rival key={inimigo.id} inimigo={inimigo} chegou={chegou} combo={combo} passo={passo} t={t}
                    entrada={!inimigosAoMontar.has(inimigo.id) || chegou}
                    espolio={i === 0 ? evento?.espolio : null} golpe={golpes.find(golpe => golpe.atacante === inimigo.id)}
                    acertos={golpes.filter(golpe => golpe.alvo === inimigo.id)} />
                ))}
                {(combo || evento?.especial) && <span key={`flash-${passo}`} className="jdb-fx-flash" data-bando={combo} aria-hidden="true" />}
                {combo && <span className="jdb-luta-combo" role="status">{t('golpeDoBando')}</span>}
              </>
            )}
          </figure>
          {resumo}
        </div>
        <div className="jdb-percurso-estado">
          <progress max={100} value={distancia} aria-label={t('progressoPercurso')} />
          <ol className="jdb-travessia-trechos" aria-label={t('trechosPercurso')}>
            {TRECHOS[rota].map(item => (
              <li key={item.nome} aria-current={item.nome === trecho.nome ? 'step' : undefined}>
                <img src={arteJack(item.transporte ? 'nav-viagem' : item.inicio < trecho.inicio ? 'estado-vitoria' : 'nav-atividades')} alt="" />
                <span>{t(item.nome)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="jdb-luta-rodape">
        <div className="jdb-luta-bando">
          {combatentes.map(membro => {
            const lugar = aliadosNoPalco.find(item => item.id === membro.id)
            return (
              <FichaMembro key={membro.id} membro={membro} progresso={membros?.[membro.id]} t={t}
                ataque={lugar?.ataque} danoRecente={(lugar?.ferida ?? 0) > 0}
                selecionado={alvo?.id === membro.id} lutando={lutando} selecionar={setAlvoEscolhido} automatica={automatica} />
            )
          })}
        </div>
        {!automatica && <div className="jdb-luta-controles">
          {alvo ? (
            <div className="jdb-luta-acoes-membro" role="group" aria-label={t('acoesDoMembro').replace('{membro}', nomeAlvo)}>
              {Object.entries(ITENS_CURA).filter(([id, item]) => nivelBando >= item.nivelMin || estoque[id] > 0)
                .map(([id, item]) => (
                  <button key={id} type="button" className="jdb-luta-acao-membro" data-cura-item={id}
                    disabled={!podeUsar('cura', id)} onClick={() => agir('cura', alvo.id, id)}>
                    <IconeCura id={id} />
                    <span>{t(id)} <small>+{(alvo.ko && item.reanima ? item.reanima : item.cura) * 100}% · ×{estoque[id]}</small></span>
                  </button>
                ))}
              <button type="button" className="jdb-luta-acao-membro" data-jdb-atalho="y"
                aria-label={`${t('especial')} · ${nomeAlvo} (E / Y)`}
                disabled={!podeUsar('especial')} onClick={() => agir('especial', alvo.id)}>
                <img src={arteJack('acao-contra')} alt="" />{t('especial')}
              </button>
            </div>
          ) : !tutorialCuraVisto && <TutorialCura t={t} agir={agir} />}
          <div className="jdb-preview-acoes">
            <AlternarCura ativa={curaAuto} t={t} agir={agir} />
            <button type="button" className="jdb-luta-recuar" onClick={() => agir('tela', batalha.origem)}>
              <img src={arteJack('nav-mapa')} alt="" />{t('deixarRodando')}
            </button>
            <button type="button" className="jdb-luta-recuar" onClick={() => agir('retirada')}>
              <img src={arteJack('acao-recuar')} alt="" />{t('recuar')}
            </button>
          </div>
        </div>}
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
            <span key={id}><IconeMoeda moeda={id} t={t} /> +{total} {t(id)}</span>
          ))}
        </div>
      )}
      {resultado.espolio && Object.keys(resultado.espolio).length > 0 && (
        <div className="jdb-luta-premio jdb-luta-espolio" aria-label={t('espolio')}>
          {Object.entries(resultado.espolio).map(([id, total]) => (
            <span key={id}>{id === 'escura' ? <IconeMoeda moeda={id} t={t} />
              : <img src={arteJack(`espolio-${id}`)} alt="" />} +{total} {t(id)}</span>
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
