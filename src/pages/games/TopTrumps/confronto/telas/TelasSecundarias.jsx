import { useRef, useState } from 'react'
import { ATALHOS_APOSTA, PACKS_LOJA, REPETIDA_FICHAS, calcularLimitesAposta, infoResgate, obterExtrato, proximoDepositoInfo } from '../carteira'
import { MESAS_CASSINO, mesaDesbloqueada, prepararDeckParaMesa } from '../nivel'
// Telas secundárias do Super Trunfo LDI:
// Coleção, Loja de packs, Como jogar (tutorial curto com Pular), Opções e Créditos.
import { isSwitch } from '../config'
import useControle from '../useControle'
import { AberturaPack } from '../Carta'
import { PilhaFichas, RetratoComFala } from '../MesaCartas'
import ArteImg from './ArteImg'
import BarraDicas from './BarraDicas'

function SubtelaBase({ titulo, onVoltar, children, tt, extraAcoes = null, focoVoltar = true, onFocoVoltar, modo, focoAtivo }) {
  return (
    <div className="cf st-tela st-subtela">
      <div className="st-subtela-miolo">
        <header className="st-subtela-topo">
          <ArteImg nome="placa" className="st-topo-placa" decorativa />
          <h2 className="st-subtela-titulo">{titulo}</h2>
        </header>

        <div className="st-painel-arte">
          <ArteImg nome="painel" fallbackNome="placa" className="st-painel-fundo" decorativa />
          <div className="st-painel-conteudo">{children}</div>
        </div>

        <div className="st-subtela-rodape">
          {extraAcoes}
          <button
            type="button"
            className={`cf-btn cf-btn-sec st-btn-voltar${focoVoltar && focoAtivo ? ' is-foco' : ''}`}
            onFocus={onFocoVoltar}
            onMouseEnter={modo === 'mouse' ? (onFocoVoltar) : undefined}
            onClick={onVoltar}
          >
            {tt('cf.voltar')}
          </button>
        </div>
      </div>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}

export function TelaColecao({ totalCatalogo, cartasSave, onVoltar, tt }) {
  const [pagina, setPagina] = useState(0)
  return (
    <PainelCassino titulo={tt('cf.menu_colecao')} onVoltar={onVoltar} tt={tt}>
      <p>{tt('cf.colecao_resumo', { obtidas: cartasSave.length, total: totalCatalogo })}</p>
      <ul className="st-cassino-lista">
        {cartasSave.slice(pagina * 5, pagina * 5 + 5).map(c => (
          <li key={c.id}>{c.nome} · {tt(`cf.cass_tier_${c.tier}`)} · {tt('cf.cass_nivel', { n: c.nivel })}</li>
        ))}
      </ul>
      <div className="cf-acoes">
        <button type="button" className="cf-btn cf-btn-sec" disabled={pagina === 0}
          onClick={() => setPagina(pagina - 1)}>{tt('cf.anterior')}</button>
        <button type="button" className="cf-btn cf-btn-sec" disabled={(pagina + 1) * 5 >= cartasSave.length}
          onClick={() => setPagina(pagina + 1)}>{tt('cf.proximo')}</button>
      </div>
    </PainelCassino>
  )
}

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
    <div className="cf st-tela st-subtela">
      <div className="st-subtela-miolo">
        <header className="st-subtela-topo">
          <ArteImg nome="placa" className="st-topo-placa" decorativa />
          <h2 className="st-subtela-titulo">
            {tt('cf.menu_como_jogar')} ({passo + 1}/{passos.length})
          </h2>
        </header>

        <div className="st-painel-arte">
          <ArteImg nome="painel" fallbackNome="placa" className="st-painel-fundo" decorativa />
          <div className="st-painel-conteudo">
            <h3 className="st-tut-titulo">{passos[passo].titulo}</h3>
            <p className="cf-texto">{passos[passo].texto}</p>
          </div>
        </div>

        <div className="st-subtela-rodape">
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
        </div>
      </div>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}

export function TelaOpcoes({ opcoes, onAlterar, onVoltar, onRever, temSlot = false, onResetarSlot, tt }) {
  const itens = [
    { chave: 'sfx', label: tt('cf.op_sfx') },
    { chave: 'musica', label: tt('cf.op_musica') },
    { chave: 'reduzirMovimento', label: tt('cf.op_reduzir_mov') },
  ]
  const acoesSlot = temSlot ? ['tutoriais', 'campanhas', 'conquistas'] : []
  const [foco, setFoco] = useState(0)
  const [confirmar, setConfirmar] = useState(null)
  const [aviso, setAviso] = useState(null)
  const totalAntesVoltar = itens.length + 1 + acoesSlot.length
  const idxVoltar = totalAntesVoltar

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
        } else if (foco === itens.length) {
          if (acao === 'confirmar') onRever()
        } else if (foco > itens.length) {
          if (acao === 'confirmar') acionarReset(acoesSlot[foco - itens.length - 1])
        } else {
          alternar(itens[foco].chave)
        }
      }
    },
  })

  return (
    <SubtelaBase
      titulo={tt('cf.menu_opcoes')}
      onVoltar={onVoltar}
      tt={tt}
      modo={modo}
      focoAtivo={focoAtivo}
      focoVoltar={foco === idxVoltar}
      onFocoVoltar={() => setFoco(idxVoltar)}
    >
      <div className="st-opcoes-lista">
        {itens.map((item, idx) => (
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
        <button type="button" className={`cf-btn cf-btn-sec${foco === itens.length && focoAtivo ? ' is-foco' : ''}`}
          onMouseEnter={modo === 'mouse' ? (() => setFoco(itens.length)) : undefined}
          onFocus={() => setFoco(itens.length)} onClick={onRever}>{tt('cf.hist_rever')}</button>
        {acoesSlot.map((alvo, i) => {
          const idx = itens.length + 1 + i
          const pend = confirmar === alvo
          return (
            <button key={alvo} type="button"
              className={`cf-btn cf-btn-sec${pend ? ' is-confirmar' : ''}${foco === idx && focoAtivo ? ' is-foco' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
              onFocus={() => setFoco(idx)} onClick={() => acionarReset(alvo)}>
              {pend ? tt('cf.op_reset_confirmar') : tt(`cf.op_reset_${alvo}`)}
            </button>
          )
        })}
        {aviso && <p role="status" className="st-nota-rodape">{aviso}</p>}
      </div>
      {isSwitch() && <p className="st-nota-rodape">{tt('cf.op_switch_nota')}</p>}
    </SubtelaBase>
  )
}

export function TelaCreditos({ onVoltar, tt }) {
  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar' || acao === 'confirmar') onVoltar()
    },
  })

  return (
    <SubtelaBase titulo={tt('cf.menu_creditos')} onVoltar={onVoltar} tt={tt} modo={modo} focoAtivo={focoAtivo}>
      <p className="st-destaque">{tt('cf.titulo')}</p>
      <p className="cf-texto">{tt('cf.creditos_criacao')}</p>
      <p className="cf-texto">{tt('cf.creditos_universo')}</p>
    </SubtelaBase>
  )
}

export function PainelCassino({ titulo, children, onVoltar, tt, rotuloVoltar, fundo, className = '' }) {
  const painel = useRef(null)
  const { modo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') { onVoltar(); return }
      const botoes = [...(painel.current?.querySelectorAll('button:not(:disabled)') || [])]
      if (!botoes.length) return
      const atual = botoes.indexOf(document.activeElement)
      if (acao === 'confirmar') { botoes[Math.max(0, atual)].click(); return }
      if (acao === 'inspecionar') return
      const delta = ['cima', 'esquerda', 'anterior'].includes(acao) ? -1 : 1
      botoes[atual < 0 ? 0 : (atual + delta + botoes.length) % botoes.length].focus()
    },
  })
  return (
    <div className={`cf st-tela st-cassino ${className}`} data-modo={modo}>
      {fundo && <ArteImg nome={fundo} fallbackNome="mesa_rua" className="st-partida-fundo" decorativa />}
      <section ref={painel} className="st-cassino-miolo">
        <header className="st-subtela-topo">
          <ArteImg nome="placa" className="st-topo-placa" decorativa />
          <h2 className="st-subtela-titulo">{titulo}</h2>
        </header>
        <div className="st-cassino-conteudo">{children}</div>
        <button type="button" className="cf-btn cf-btn-sec" onClick={onVoltar}>{rotuloVoltar || tt('cf.voltar')}</button>
      </section>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}

export function TelaCarteira({ save, onResgate, onVoltar, tt }) {
  const diario = proximoDepositoInfo(save)
  const resgate = infoResgate(save)
  return (
    <PainelCassino titulo={tt('cf.cass_carteira')} onVoltar={onVoltar} tt={tt}>
      <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
      <p>{tt('cf.cass_diario', { dia: diario.sequenciaAtual })}</p>
      <button type="button" className="cf-btn" disabled={!resgate.disponivel} onClick={onResgate}>
        {tt('cf.cass_resgate', { n: resgate.restantesHoje })}
      </button>
      <h3>{tt('cf.cass_extrato')}</h3>
      <ul className="st-cassino-lista">
        {obterExtrato(save).map(item => (
          <li key={item.id}>{tt(`cf.cass_mov_${item.tipo}`)} {item.valor > 0 ? '+' : ''}{item.valor}</li>
        ))}
      </ul>
    </PainelCassino>
  )
}

export function TelaLoja({ save, onComprar, onVoltar, tt }) {
  const [resultado, setResultado] = useState(null)
  if (resultado) return <AberturaPack compra={resultado} tt={tt} onFechar={() => setResultado(null)} />
  const chances = pesos => Object.entries(pesos).map(([tier, pct]) => (
    `${tt(`cf.cass_tier_${tier}`)} ${pct}%`
  )).join(' · ')
  return (
    <PainelCassino titulo={tt('cf.menu_loja')} onVoltar={onVoltar} tt={tt} className="st-loja">
      <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
      <p>{tt('cf.cass_garantia', { n: save.carteira.packsSemEvento })}</p>
      {save.carteira.packsSemEvento >= 9 && <p>{tt('cf.cass_garantia_proxima')}</p>}
      <p>{tt('cf.cass_repetidas', REPETIDA_FICHAS)}</p>
      <div className="st-cassino-grade">
        {Object.values(PACKS_LOJA).map(pack => (
          <section key={pack.id}>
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
    </PainelCassino>
  )
}

export function TelaMesas({ save, onMesa, onCarteira, onVoltar, tt }) {
  return (
    <PainelCassino titulo={tt('cf.cass_mesa')} onVoltar={onVoltar} tt={tt} className="st-mesas">
      <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
      <div className="st-cassino-grade">
        {MESAS_CASSINO.map(mesa => {
          const { min, livre, podeApostar } = calcularLimitesAposta(save.fichas, mesa)
          const liberada = mesaDesbloqueada(mesa, save)
          const disponivel = liberada && (livre || podeApostar)
          return (
            <section key={mesa.id}>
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
      {save.fichas < 50 && (
        <button type="button" className="cf-btn cf-btn-sec" onClick={onCarteira}>{tt('cf.cass_carteira')}</button>
      )}
    </PainelCassino>
  )
}

export function TelaDeck({ cartas, mesa, onJogar, onVoltar, tt }) {
  const [selecionadas, setSelecionadas] = useState([])
  const [pagina, setPagina] = useState(0)
  const tamanho = Math.min(mesa.tamDeck, cartas.length >= 5 ? 5 : 3)
  const deck = prepararDeckParaMesa(selecionadas, selecionadas.length === tamanho ? mesa : { ...mesa, somaMax: null })
  const niveladas = deck.filter(c => c.nivelada)
  const total = Math.ceil(cartas.length / 5)
  function alternar(carta) {
    setSelecionadas(atuais => atuais.includes(carta)
      ? atuais.filter(c => c !== carta)
      : atuais.length < tamanho ? [...atuais, carta] : atuais)
  }
  return (
    <PainelCassino titulo={tt('cf.cass_deck', { atual: deck.length, total: tamanho })} onVoltar={onVoltar} tt={tt}>
      <div className="st-cassino-cartas">
        {cartas.slice(pagina * 5, pagina * 5 + 5).map(carta => (
          <button type="button" className="cf-btn" key={carta.id} aria-pressed={selecionadas.includes(carta)}
            onClick={() => alternar(carta)}>
            {selecionadas.includes(carta) ? '✓ ' : ''}{carta.nome} · {tt('cf.cass_nivel', { n: carta.nivel })}
          </button>
        ))}
      </div>
      <div className="cf-acoes">
        <button type="button" className="cf-btn cf-btn-sec" disabled={pagina === 0}
          onClick={() => setPagina(pagina - 1)}>{tt('cf.anterior')}</button>
        <button type="button" className="cf-btn cf-btn-sec" disabled={pagina + 1 >= total}
          onClick={() => setPagina(pagina + 1)}>{tt('cf.proximo')}</button>
      </div>
      {niveladas.map(c => (
        <p key={c.id}>{c.nome} · <del>{c.nivelOriginal}</del> → {tt('cf.cass_capada', { n: c.nivel })}</p>
      ))}
      <button type="button" className="cf-btn" disabled={deck.length !== tamanho || deck.length < 3}
        onClick={() => onJogar(selecionadas)}>{tt('cf.jogar')}</button>
    </PainelCassino>
  )
}

const ARTE_FICHAS = { 25: 'caveira', 50: 'raio', 100: 'katana', 250: 'machado', 500: 'coroa' }

export function TelaAposta({ save, mesa, carta, desafios, onApostar, onVoltar, onSemSaldo, tt }) {
  const limites = calcularLimitesAposta(save.fichas, mesa)
  const [valor, setValor] = useState(limites.min)
  const v = Math.min(valor, limites.max)
  const opcoes = [...new Set([limites.min, ...ATALHOS_APOSTA, limites.max])]
    .filter(n => n >= limites.min && n <= limites.max).sort((a, b) => a - b)
  return (
    <PainelCassino titulo={tt('cf.cass_aposta')} onVoltar={limites.podeApostar ? onVoltar : onSemSaldo} tt={tt}>
      <p>{carta.nome}</p>
      <p>{desafios.join(' · ')}</p>
      <strong>{tt('cf.slot_fichas', { n: save.fichas })}</strong>
      {limites.podeApostar ? (
        <>
          <div className="cf-acoes">
            {opcoes.map(n => (
              <button type="button" className="cf-btn cf-btn-sec" key={n}
                aria-pressed={n === v} onClick={() => setValor(n)}>
                {ARTE_FICHAS[n] && <ArteImg nome={`ui/ficha_${n}_${ARTE_FICHAS[n]}`} className="st-aposta-ficha" decorativa />}
                {n}
              </button>
            ))}
          </div>
          <div className="cf-acoes">
            <button type="button" className="cf-btn cf-btn-sec" aria-label={tt('cf.cass_diminuir')}
              disabled={v <= limites.min} onClick={() => setValor(v - 1)}>−</button>
            <button type="button" className="cf-btn cf-btn-sec" aria-label={tt('cf.cass_aumentar')}
              disabled={v >= limites.max} onClick={() => setValor(v + 1)}>+</button>
          </div>
          <button type="button" className="cf-btn" onClick={() => onApostar(v)}>
            {tt('cf.cass_confirmar_aposta', { n: v, pote: v * 2 })}
          </button>
        </>
      ) : <p role="status">{tt('cf.cass_sem_saldo')}</p>}
    </PainelCassino>
  )
}

export function TelaBlefe({ acao, valor, extra, podeAumentar, podePagar, fala, rival, fundo, reduzirMovimento, onEscolher, tt }) {
  return (
    <PainelCassino titulo={tt('cf.e4_blefe')} onVoltar={() => onEscolher('correr')} tt={tt} fundo={fundo} className="st-blefe">
      <div className="st-blefe-cena">
        <RetratoComFala rival={rival} fala={fala} expressao={acao === 'aumentar' ? 'rindo' : 'serio'} tt={tt} />
        <section className="st-blefe-aposta">
          <PilhaFichas valor={valor} reduzida={reduzirMovimento} />
          <strong>{tt('cf.e4_blefe_mesa', { valor })}</strong>
          {acao === 'aumentar' && <p>{tt('cf.e4_blefe_ia', { extra })}</p>}
        </section>
      </div>
      <div className="cf-acoes st-blefe-acoes">
        <button type="button" className="cf-btn" disabled={!podePagar} onClick={() => onEscolher('pagar')}>
          {tt('cf.e4_pagar')}
        </button>
        <button type="button" className="cf-btn" disabled={!podeAumentar} onClick={() => onEscolher('aumentar')}>
          {tt('cf.e4_aumentar', { extra })}
        </button>
        <button type="button" className="cf-btn" onClick={() => onEscolher('correr')}>
          {tt('cf.e4_correr')}
        </button>
      </div>
    </PainelCassino>
  )
}
