import { useEffect, useState } from 'react'
import { ATALHOS_APOSTA, PACKS_LOJA, REPETIDA_FICHAS, calcularLimitesAposta, infoResgate, obterExtrato, proximoDepositoInfo } from '../carteira'
import { MESAS_CASSINO, mesaDesbloqueada, prepararDeckParaMesa, selecionarMelhorDeck } from '../nivel'
import { isSwitch } from '../config'
import useControle from '../useControle'
import Carta, { AberturaPack } from '../Carta'
import CartaZoom from '../CartaZoom'
import { PilhaFichas, RetratoComFala } from '../MesaCartas'
import ArteImg from './ArteImg'
import TelaBase from './TelaBase'

export function TelaTutorial({ onFechar, tt }) {
  const passos = [
    { titulo: tt('cf.tut_1_titulo'), texto: tt('cf.tut_1_texto') },
    { titulo: tt('cf.tut_2_titulo'), texto: tt('cf.tut_2_texto') },
    { titulo: tt('cf.tut_3_titulo'), texto: tt('cf.tut_3_texto') },
  ]
  const [passo, setPasso] = useState(0)
  // foco: 0 = Pular, 1 = Anterior (se >0), 2 = Próximo/Concluir
  const [foco, setFoco] = useState(2)
  const ultimo = passo === passos.length - 1

  function avancar() {
    if (ultimo) onFechar()
    else setPasso(p => p + 1)
  }

  function voltarPasso() {
    if (passo > 0) setPasso(p => p - 1)
  }

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') { onFechar(); return }
      const botoes = passo > 0 ? [0, 1, 2] : [0, 2]
      const pos = botoes.indexOf(foco)
      if (acao === 'esquerda' || acao === 'cima') {
        setFoco(botoes[(pos - 1 + botoes.length) % botoes.length])
      } else if (acao === 'direita' || acao === 'baixo') {
        setFoco(botoes[(pos + 1) % botoes.length])
      } else if (acao === 'confirmar') {
        if (foco === 0) onFechar()
        else if (foco === 1) voltarPasso()
        else avancar()
      }
    },
  })

  return (
    <TelaBase
      titulo={`${tt('cf.menu_como_jogar')} (${passo + 1}/${passos.length})`}
      controleExterno
      modo={modo}
      mostrarVoltar
      onVoltar={onFechar}
      tt={tt}
      rodape={(
        <>
          <button
            type="button"
            className={`cf-btn cf-btn-sec${foco === 0 && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(0)) : undefined}
            onClick={onFechar}
          >
            {tt('cf.pular')}
          </button>
          {passo > 0 && (
            <button
              type="button"
              className={`cf-btn cf-btn-sec${foco === 1 && focoAtivo ? ' is-foco' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => setFoco(1)) : undefined}
              onClick={voltarPasso}
            >
              {tt('cf.anterior')}
            </button>
          )}
          <button
            type="button"
            className={`cf-btn${foco === 2 && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(2)) : undefined}
            onClick={avancar}
          >
            {ultimo ? tt('cf.entendi') : tt('cf.proximo')}
          </button>
        </>
      )}
    >
      <div className="st-moldura-painel">
        <h3 className="st-tut-titulo">{passos[passo].titulo}</h3>
        <p className="cf-texto">{passos[passo].texto}</p>
      </div>
    </TelaBase>
  )
}

export function TelaOpcoes({
  opcoes,
  onAlterar,
  onVoltar,
  onRever,
  onTrocarSlot,
  onTutorial,
  onCreditos,
  temSlot = false,
  onResetarSlot,
  tt,
}) {
  const toggles = [
    { chave: 'sfx', label: tt('cf.op_sfx') },
    { chave: 'musica', label: tt('cf.op_musica') },
    { chave: 'reduzirMovimento', label: tt('cf.op_reduzir_mov') },
    { chave: 'giroRapido', label: tt('cf.op_giro_rapido') },
  ]
  const atalhos = [
    ...(onTrocarSlot ? [{ id: 'slots', label: tt('cf.op_trocar_slot'), acao: onTrocarSlot }] : []),
    ...(onRever ? [{ id: 'rever', label: tt('cf.op_rever_historia'), acao: onRever }] : []),
    ...(onTutorial ? [{ id: 'tutorial', label: tt('cf.menu_como_jogar'), acao: onTutorial }] : []),
    ...(onCreditos ? [{ id: 'creditos', label: tt('cf.menu_creditos'), acao: onCreditos }] : []),
  ]
  const acoesSlot = temSlot ? ['tutoriais', 'campanhas', 'conquistas'] : []
  const [foco, setFoco] = useState(0)
  const [confirmar, setConfirmar] = useState(null)
  const [aviso, setAviso] = useState(null)
  const idxVoltar = toggles.length + atalhos.length + acoesSlot.length

  function alternar(chave) {
    onAlterar({ ...opcoes, [chave]: !opcoes[chave] })
  }

  function acionarReset(alvo) {
    if (alvo === 'tutoriais') {
      onResetarSlot?.(alvo)
      setConfirmar(null)
      setAviso(tt('cf.op_reset_feito'))
      return
    }
    if (confirmar === alvo) {
      onResetarSlot?.(alvo)
      setConfirmar(null)
      setAviso(tt('cf.op_reset_feito'))
    } else {
      setConfirmar(alvo)
      setAviso(null)
    }
  }

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') {
        if (confirmar) { setConfirmar(null); return }
        onVoltar()
        return
      }
      if (acao === 'cima') setFoco(f => (f - 1 + idxVoltar + 1) % (idxVoltar + 1))
      else if (acao === 'baixo') setFoco(f => (f + 1) % (idxVoltar + 1))
      else if (acao === 'confirmar' || acao === 'esquerda' || acao === 'direita') {
        if (foco === idxVoltar) {
          if (acao === 'confirmar') onVoltar()
        } else if (foco < toggles.length) {
          alternar(toggles[foco].chave)
        } else if (foco < toggles.length + atalhos.length) {
          if (acao === 'confirmar') atalhos[foco - toggles.length].acao()
        } else if (acao === 'confirmar') {
          acionarReset(acoesSlot[foco - toggles.length - atalhos.length])
        }
      }
    },
  })

  return (
    <TelaBase
      titulo={tt('cf.menu_opcoes')}
      lista
      controleExterno
      modo={modo}
      mostrarVoltar
      onVoltar={onVoltar}
      tt={tt}
      rodape={(
        <button
          type="button"
          className={`cf-btn cf-btn-sec st-shell-voltar${foco === idxVoltar && focoAtivo ? ' is-foco' : ''}`}
          onFocus={() => setFoco(idxVoltar)}
          onMouseEnter={modo === 'mouse' ? (() => setFoco(idxVoltar)) : undefined}
          onClick={onVoltar}
        >
          {tt('cf.voltar')}
        </button>
      )}
    >
      <div className="st-moldura-painel st-opcoes-lista">
        {toggles.map((item, idx) => (
          <button
            key={item.chave}
            type="button"
            className={`cf-btn st-opcao-btn${foco === idx && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
            onFocus={() => setFoco(idx)}
            onClick={() => alternar(item.chave)}
          >
            <span>{item.label}</span>
            <b>{opcoes[item.chave] ? tt('cf.ligado') : tt('cf.desligado')}</b>
          </button>
        ))}

        {atalhos.map((item, i) => {
          const idx = toggles.length + i
          return (
            <button
              key={item.id}
              type="button"
              className={`cf-btn cf-btn-sec${foco === idx && focoAtivo ? ' is-foco' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
              onFocus={() => setFoco(idx)}
              onClick={item.acao}
            >
              {item.label}
            </button>
          )
        })}

        {acoesSlot.map((alvo, i) => {
          const idx = toggles.length + atalhos.length + i
          const pend = confirmar === alvo
          return (
            <button
              key={alvo}
              type="button"
              className={`cf-btn cf-btn-sec${pend ? ' is-confirmar' : ''}${foco === idx && focoAtivo ? ' is-foco' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
              onFocus={() => setFoco(idx)}
              onClick={() => acionarReset(alvo)}
            >
              {pend ? tt('cf.op_reset_confirmar') : tt(`cf.op_reset_${alvo}`)}
            </button>
          )
        })}

        {aviso && <p role="status" className="st-nota-rodape">{aviso}</p>}
        {isSwitch() && <p className="st-nota-rodape">{tt('cf.op_switch_nota')}</p>}
      </div>
    </TelaBase>
  )
}

export function TelaCreditos({ onVoltar, tt }) {
  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar' || acao === 'confirmar') onVoltar()
    },
  })

  return (
    <TelaBase
      titulo={tt('cf.menu_creditos')}
      controleExterno
      modo={modo}
      mostrarVoltar
      onVoltar={onVoltar}
      tt={tt}
      rodape={(
        <button
          type="button"
          className={`cf-btn cf-btn-sec st-shell-voltar${focoAtivo ? ' is-foco' : ''}`}
          onClick={onVoltar}
        >
          {tt('cf.voltar')}
        </button>
      )}
    >
      <div className="st-moldura-painel">
        <p className="st-destaque">{tt('cf.titulo')}</p>
        <p className="cf-texto">{tt('cf.creditos_criacao')}</p>
        <p className="cf-texto">{tt('cf.creditos_universo')}</p>
      </div>
    </TelaBase>
  )
}

export function TelaCarteira({ save, onResgate, onVoltar, tt }) {
  const diario = proximoDepositoInfo(save)
  const resgate = infoResgate(save)
  return (
    <TelaBase titulo={tt('cf.cass_carteira')} onVoltar={onVoltar} lista largo tt={tt} className="st-cassino st-carteira" fundo="salao_saguao_h">
      <div className="st-moldura-painel st-carteira-resumo">
        <strong className="st-destaque">{tt('cf.slot_fichas', { n: save.fichas })}</strong>
        <p>{tt('cf.cass_diario', { dia: diario.sequenciaAtual })}</p>
        <button type="button" className="cf-btn" disabled={!resgate.disponivel} onClick={onResgate}>
          {tt('cf.cass_resgate', { n: resgate.restantesHoje })}
        </button>
      </div>
      <div className="st-moldura-painel">
        <h3 className="st-tut-titulo">{tt('cf.cass_extrato')}</h3>
        <ul className="st-cassino-lista">
          {obterExtrato(save).map(item => (
            <li key={item.id}>{tt(`cf.cass_mov_${item.tipo}`)} {item.valor > 0 ? '+' : ''}{item.valor}</li>
          ))}
        </ul>
      </div>
    </TelaBase>
  )
}

export function TelaLoja({ save, onComprar, onVoltar, tt }) {
  const [resultado, setResultado] = useState(null)
  if (resultado) return <AberturaPack compra={resultado} tt={tt} onFechar={() => setResultado(null)} />
  const chances = pesos => Object.entries(pesos).map(([tier, pct]) => (
    `${tt(`cf.cass_tier_${tier}`)} ${pct}%`
  )).join(' · ')
  return (
    <TelaBase titulo={tt('cf.menu_loja')} onVoltar={onVoltar} lista largo tt={tt} className="st-cassino st-loja">
      <div className="st-cassino-resumo">
        <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
        <p>{tt('cf.cass_garantia', { n: save.carteira.packsSemEvento })}</p>
        {save.carteira.packsSemEvento >= 9 && <p>{tt('cf.cass_garantia_proxima')}</p>}
        <p>{tt('cf.cass_repetidas', REPETIDA_FICHAS)}</p>
      </div>
      <div className="st-cassino-grade">
        {Object.values(PACKS_LOJA).map(pack => (
          <section key={pack.id} className="st-moldura-painel st-loja-card">
            <ArteImg nome={`ui/pack_${pack.id}_fechado`} className="st-loja-pack-arte" decorativa />
            <button type="button" className="cf-btn st-cassino-pack" disabled={save.fichas < pack.preco}
              onClick={() => {
                const compra = onComprar(pack.id)
                if (compra.ok) setResultado({ ...compra, id: pack.id, saldoInicial: save.fichas - pack.preco })
              }}>
              <span>{tt(`cf.cass_pack_${pack.id}`)}</span>
              <span className="st-cassino-pack-detalhes">{tt('cf.cass_pack_detalhes', pack)}</span>
            </button>
            <p>{tt('cf.cass_chance', { n: pack.chancesUltima ? pack.qtd - 1 : pack.qtd, chances: chances(pack.chances) })}</p>
            {pack.chancesUltima && <p>{tt('cf.cass_ultima', { chances: chances(pack.chancesUltima) })}</p>}
          </section>
        ))}
      </div>
    </TelaBase>
  )
}

export function TelaMesas({ save, onMesa, onCarteira, onVoltar, tt }) {
  return (
    <TelaBase
      titulo={tt('cf.cass_mesa')}
      onVoltar={onVoltar}
      lista
      largo
      tt={tt}
      className="st-cassino st-mesas"
      rodape={(
        <>
          {save.fichas < 50 && (
            <button type="button" className="cf-btn" onClick={onCarteira}>{tt('cf.cass_carteira')}</button>
          )}
          <button type="button" className="cf-btn cf-btn-sec st-shell-voltar" onClick={onVoltar}>
            {tt('cf.voltar')}
          </button>
        </>
      )}
    >
      <strong className="st-destaque">{tt('cf.slot_fichas', { n: save.fichas })}</strong>
      <div className="st-cassino-grade">
        {MESAS_CASSINO.map(mesa => {
          const { min, livre, podeApostar } = calcularLimitesAposta(save.fichas, mesa)
          const liberada = mesaDesbloqueada(mesa, save)
          const disponivel = liberada && (livre || podeApostar)
          return (
            <section key={mesa.id} className="st-mesa-card">
              <ArteImg nome={`mesa_${mesa.id}`} fallbackNome="cenas/cena_varanda" className="st-mesa-previa" decorativa />
              <button type="button" className="cf-btn st-cassino-mesa" disabled={!disponivel} onClick={() => onMesa(mesa)}>
                {tt(`cf.cass_mesa_${mesa.id}`)}
                {!disponivel && (
                  <span className="st-cassino-mesa-estado">
                    <span aria-hidden="true">🔒</span> {tt('cf.cass_mesa_travada')}
                  </span>
                )}
              </button>
              {mesa.travada ? <p>{tt('cf.cass_breve')}</p> : !livre && (
                <p>{tt(mesa.tetoNivel == null ? 'cf.cass_entrada_sem_teto' : 'cf.cass_entrada', { min, teto: mesa.tetoNivel, n: mesa.tamDeck })}
                  {!liberada && <> · {tt(mesa.requisitoTipo === 'trofeu' ? 'cf.e4_mesa_requisito' : 'cf.cass_clube_requisito')}</>}
                  {!podeApostar && <> · {tt('cf.cass_sem_saldo')}</>}
                </p>
              )}
            </section>
          )
        })}
      </div>
    </TelaBase>
  )
}

export function TelaDeck({ cartas, mesa, onJogar, onVoltar, tt }) {
  const [zoom, setZoom] = useState(null)
  const [selecionadas, setSelecionadas] = useState(() => selecionarMelhorDeck(cartas, mesa))
  const tamanho = Math.min(mesa.tamDeck, cartas.length >= 5 ? 5 : 3)

  useEffect(() => {
    setSelecionadas(selecionarMelhorDeck(cartas, mesa))
  }, [cartas, mesa])

  const deck = prepararDeckParaMesa(selecionadas, selecionadas.length === tamanho ? mesa : { ...mesa, somaMax: null })
  const niveladas = deck.filter(c => c.nivelada)
  const pronto = deck.length === tamanho && deck.length >= 3

  const controleZoom = useControle({
    ativo: zoom !== null,
    onAcao: acao => {
      if (['voltar', 'inspecionar'].includes(acao)) setZoom(null)
      else if (['esquerda', 'direita', 'anterior', 'proximo'].includes(acao)) {
        const delta = ['esquerda', 'anterior'].includes(acao) ? -1 : 1
        setZoom(i => (i + delta + cartas.length) % cartas.length)
      } else if (acao === 'confirmar') {
        alternar(cartas[zoom])
        setZoom(null)
      }
    },
  })

  function alternar(carta) {
    setSelecionadas(atuais => atuais.includes(carta)
      ? atuais.filter(c => c !== carta)
      : atuais.length < tamanho ? [...atuais, carta] : atuais)
  }

  return (
    <TelaBase
      lista
      largo
      onVoltar={onVoltar}
      tt={tt}
      className="st-deck"
      focoInicial=".st-deck-jogar"
      controleExterno={zoom !== null}
      modo={controleZoom.modo}
      onInspecionar={botao => {
        const i = cartas.findIndex(carta => String(carta.id) === botao.dataset.carta)
        if (i >= 0) setZoom(i)
      }}
      extras={zoom !== null && (
        <CartaZoom cartas={cartas} indice={zoom} focoAtivo={controleZoom.focoAtivo}
          onTrocar={setZoom} onFechar={() => setZoom(null)}
          onEscolher={carta => { alternar(carta); setZoom(null) }} />
      )}
      topo={(
        <div className="st-deck-topo">
          <button type="button" className="cf-btn cf-btn-sec st-deck-voltar" onClick={onVoltar}>
            {tt('cf.voltar')}
          </button>
          <div className="st-moldura-placa">
            <h2 className="st-shell-titulo">{tt('cf.cass_deck', { atual: deck.length, total: tamanho })}</h2>
          </div>
        </div>
      )}
      rodape={(
        <div className="st-deck-rodape-wrap">
          {niveladas.length > 0 && (
            <p className="st-deck-aviso">{niveladas.map(c => `${c.nome} ${c.nivelOriginal}→${c.nivel}`).join(' · ')}</p>
          )}
          <button type="button" className="cf-btn st-deck-jogar" disabled={!pronto}
            onClick={() => onJogar(selecionadas)}>
            {tt('cf.jogar')} ({deck.length}/{tamanho})
          </button>
        </div>
      )}
    >
      <div className="st-deck-grade">
        {cartas.map(carta => {
          const i = selecionadas.indexOf(carta)
          return (
            <button type="button" key={carta.id} className="st-deck-item" data-carta={carta.id} aria-pressed={i >= 0}
              aria-label={`${carta.nome} · ${tt('cf.cass_nivel', { n: carta.nivel })}`}
              onClick={() => alternar(carta)}>
              <Carta carta={carta} tamanho="mini" selecionada={i >= 0} />
              {i >= 0 && <span className="st-deck-ordem">{i + 1}</span>}
            </button>
          )
        })}
      </div>
    </TelaBase>
  )
}

const ARTE_FICHAS = { 25: 'caveira', 50: 'raio', 100: 'katana', 250: 'machado', 500: 'coroa' }

export function TelaAposta({ save, mesa, carta, desafios, onApostar, onVoltar, onSemSaldo, dica = null, onAgirAposta, tt }) {
  const limites = calcularLimitesAposta(save.fichas, mesa)
  const [valor, setValor] = useState(limites.min)
  const v = Math.min(valor, limites.max)
  const opcoes = [...new Set([limites.min, ...ATALHOS_APOSTA, limites.max])]
    .filter(n => n >= limites.min && n <= limites.max).sort((a, b) => a - b)

  function mudarValor(novo) {
    onAgirAposta?.()
    setValor(novo)
  }

  return (
    <TelaBase
      titulo={tt('cf.cass_aposta')}
      onVoltar={limites.podeApostar ? onVoltar : onSemSaldo}
      tt={tt}
      className="st-cassino st-aposta"
      fundo={mesa.id === 'treino' ? 'cenas/cena_varanda' : `mesa_${mesa.id}`}
      extras={dica}
      rodape={(
        <>
          {limites.podeApostar && (
            <button type="button" className="cf-btn" onClick={() => { onAgirAposta?.(); onApostar(v) }}>
              {tt('cf.cass_confirmar_aposta', { n: v, pote: v * 2 })}
            </button>
          )}
          <button type="button" className="cf-btn cf-btn-sec st-shell-voltar"
            onClick={limites.podeApostar ? onVoltar : onSemSaldo}>
            {tt('cf.voltar')}
          </button>
        </>
      )}
    >
      <div className="st-moldura-painel st-aposta-painel">
        <strong className="st-destaque">{carta.nome}</strong>
        <p className="st-aposta-desafios">{desafios.join(' · ')}</p>
        <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
        {limites.podeApostar ? (
          <>
            <div className="cf-acoes st-aposta-opcoes">
              {opcoes.map(n => (
                <button type="button" className="cf-btn cf-btn-sec st-aposta-btn" key={n}
                  aria-pressed={n === v} onClick={() => mudarValor(n)}>
                  {ARTE_FICHAS[n] && <ArteImg nome={`ui/ficha_${n}_${ARTE_FICHAS[n]}`} className="st-aposta-ficha" decorativa />}
                  <span>{n}</span>
                </button>
              ))}
            </div>
            <div className="cf-acoes st-aposta-ajuste">
              <button type="button" className="cf-btn cf-btn-sec" aria-label={tt('cf.cass_diminuir')}
                disabled={v <= limites.min} onClick={() => mudarValor(v - 1)}>−</button>
              <button type="button" className="cf-btn cf-btn-sec" aria-label={tt('cf.cass_aumentar')}
                disabled={v >= limites.max} onClick={() => mudarValor(v + 1)}>+</button>
            </div>
          </>
        ) : <p role="status">{tt('cf.cass_sem_saldo')}</p>}
      </div>
    </TelaBase>
  )
}

export function TelaBlefe({ acao, valor, extra, podeAumentar, podePagar, fala, rival, fundo, reduzirMovimento, onEscolher, tt }) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <TelaBase
      titulo={tt('cf.e4_blefe')}
      onVoltar={() => setConfirmando(atual => !atual)}
      focoInicial={confirmando ? '.st-blefe-cancelar' : '.st-blefe-pagar'}
      fundo={fundo}
      largo
      tt={tt}
      className="st-cassino st-blefe"
      rodape={(
        <div className="cf-acoes st-blefe-acoes">
          {confirmando ? <>
            <button type="button" className="cf-btn st-blefe-cancelar" onClick={() => setConfirmando(false)}>{tt('cf.cancelar')}</button>
            <button type="button" className="cf-btn cf-btn-sec" onClick={() => onEscolher('correr')}>{tt('cf.e4_correr')}</button>
          </> : <>
          <button type="button" className="cf-btn st-blefe-pagar" disabled={!podePagar} onClick={() => onEscolher('pagar')}>
            {tt('cf.e4_pagar')}
          </button>
          <button type="button" className="cf-btn" disabled={!podeAumentar} onClick={() => onEscolher('aumentar')}>
            {tt('cf.e4_aumentar', { extra })}
          </button>
          <button type="button" className="cf-btn cf-btn-sec" onClick={() => setConfirmando(true)}>
            {tt('cf.e4_correr')}
          </button>
          </>}
        </div>
      )}
    >
      <div className="st-blefe-cena">
        <RetratoComFala rival={rival} fala={fala} expressao={acao === 'aumentar' ? 'rindo' : 'serio'} tt={tt} />
        <section className="st-blefe-aposta">
          <PilhaFichas valor={valor} reduzida={reduzirMovimento} />
          <strong>{tt('cf.e4_blefe_mesa', { valor })}</strong>
          {confirmando && <p role="status">{tt('cf.blefe_confirmar_correr', { n: valor })}</p>}
          {acao === 'aumentar' && <p>{tt('cf.e4_blefe_ia', { extra })}</p>}
        </section>
      </div>
    </TelaBase>
  )
}
