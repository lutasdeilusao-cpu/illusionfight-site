import { useEffect, useRef, useState } from 'react'
import { SaldoAnimado } from './Slot'
import ArteImg from './telas/ArteImg'
import BarraDicas from './telas/BarraDicas'
import useControle from './useControle'
import { useLanguage } from '../../../../context/LanguageContext'
import './Carta.css'
import { CHAVES_ATRIBUTOS, calcularNivel } from './nivel'
import { TOTAL_CATALOGO } from './catalogo'
import { urlArte } from './config'

const FAMILIA_LENDAS = new Set([20, 29, 30])
const FAMILIA_VILOES = new Set([21, 22, 25, 26, 27])
const FAMILIA_ALIADOS = new Set([16, 17, 18, 23, 24])
const FAMILIA_DIGITAIS = new Set([19, 28])

export function familiaPorId(id) {
  if (FAMILIA_LENDAS.has(id)) return 'lendas'
  if (FAMILIA_VILOES.has(id)) return 'viloes'
  if (FAMILIA_ALIADOS.has(id)) return 'aliados'
  if (FAMILIA_DIGITAIS.has(id)) return 'digitais'
  return 'banda'
}

export function raridadePorTier(tier) {
  if (tier === 'elite') return 'elite'
  if (tier === 'evento') return 'evento'
  return 'comum'
}

export const ATRIBUTOS_ORDEM = CHAVES_ATRIBUTOS

const ELEM_ICONE = {
  fogo: '🔥',
  terra: '🪨',
  luz: '✨',
  agua: '💧',
  ar: '🌪️',
  trevas: '🌑',
  digital: '⚡',
  neutro: '⚪',
}

function formatarFaixa(f) {
  if (!f) return '—'
  return f.min === f.max ? `${f.min}` : `${f.min}–${f.max}`
}

function formatarNumero(id) {
  return `${String(id).padStart(3, '0')}/${TOTAL_CATALOGO}`
}

export default function Carta({
  carta,
  tamanho = 'grande',
  virada = false,
  gastos = [],
  sel = null,
  focoAtrib = null,
  onAtrib = null,
  selecionada = false,
  className = '',
}) {
  const { tt } = useLanguage()
  const classes = [
    'st-carta',
    `is-${tamanho}`,
    virada ? 'is-virada' : '',
    selecionada ? 'is-selecionada' : '',
    className,
  ].filter(Boolean).join(' ')

  if (virada) {
    const versoUrl = urlArte('verso')
    return (
      <div className={classes} aria-label={tt('cf.carta_virada')}>
        {versoUrl && <img className="st-carta-verso" src={versoUrl} alt="" draggable={false} />}
      </div>
    )
  }

  if (!carta) return null

  const idNum = Number(carta.id)
  const familia = familiaPorId(idNum)
  const raridade = raridadePorTier(carta.tier)
  const elemPrincipal = carta.elementos?.[0] || 'neutro'
  const elemBadges = (carta.elementos || ['neutro'])
    .slice(0, 2)
    .map(e => ELEM_ICONE[e] || '⚪')
    .join('')

  const retrato = `retrato-${String(idNum).padStart(2, '0')}`
  const moldeUrl = urlArte(`molde-${familia}`)
  const gemaUrl = urlArte(`gema-${raridade}`)

  return (
    <div
      className={`${classes} is-elem-${elemPrincipal} is-fam-${familia} is-rar-${raridade}`}
      aria-label={carta.nome}
    >
      <div className="st-carta-fundo" aria-hidden="true" />

      <div className="st-carta-retrato-wrap" aria-hidden="true">
        <ArteImg nome={retrato} fallbackNome="verso" className="st-carta-retrato" decorativa />
      </div>

      {moldeUrl && (
        <img className="st-carta-molde" src={moldeUrl} alt="" draggable={false} aria-hidden="true" />
      )}

      {gemaUrl && (
        <img className="st-carta-gema" src={gemaUrl} alt="" draggable={false} aria-hidden="true" />
      )}

      <div className="st-carta-num" aria-hidden="true">
        {formatarNumero(idNum)}
      </div>

      <div className="st-carta-nivel">
        {carta.nivelada && <><del>{carta.nivelOriginal}</del> → </>}
        {tt(carta.nivelada ? 'cf.cass_capada' : 'cf.cass_nivel', { n: carta.nivel ?? calcularNivel(carta) })}
      </div>

      <div className="st-carta-elem" aria-hidden="true">
        {elemBadges}
      </div>

      <div className="st-carta-nome" title={carta.nome}>
        <span>{carta.nome}</span>
      </div>

      <div className="st-carta-atribs">
        {ATRIBUTOS_ORDEM.map(k => {
          const gasto = gastos.includes(k)
          const ativo = sel === k
          const focado = focoAtrib === k && !gasto
          const celClass = [
            'st-carta-cel',
            onAtrib ? 'is-clicavel' : '',
            gasto ? 'is-gasto' : '',
            ativo ? 'is-sel' : '',
            focado ? 'is-foco' : '',
          ].filter(Boolean).join(' ')

          const conteudo = (
            <>
              <span className="st-carta-cel-nome">{tt(`cf.atrib_curto_${k}`)}</span>
              <strong className="st-carta-cel-faixa">{formatarFaixa(carta.atributos?.[k])}</strong>
            </>
          )

          if (onAtrib) {
            return (
              <button
                key={k}
                type="button"
                className={celClass}
                disabled={gasto}
                onClick={() => onAtrib(k)}
              >
                {conteudo}
              </button>
            )
          }

          return (
            <div key={k} className={celClass}>
              {conteudo}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function somPack(audio, etapa, raridade) {
  if (!audio) return
  const agora = audio.currentTime
  const nota = audio.createOscillator()
  const volume = audio.createGain()
  const frequencia = etapa === -1 ? 150 : { comum: 440, elite: 550, evento: 660 }[raridade]
  nota.type = etapa === -1 ? 'triangle' : 'sine'
  nota.frequency.setValueAtTime(frequencia, agora)
  nota.frequency.exponentialRampToValueAtTime(frequencia * (etapa === -1 ? .4 : 1.5), agora + .19)
  volume.gain.setValueAtTime(.001, agora)
  volume.gain.exponentialRampToValueAtTime(.1, agora + .02)
  volume.gain.exponentialRampToValueAtTime(.001, agora + .24)
  nota.connect(volume).connect(audio.destination)
  nota.start(agora)
  nota.stop(agora + .25)
}

export function AberturaPack({ compra, tt, onFechar }) {
  const { id, itens, saldoInicial, save } = compra
  const [etapa, setEtapa] = useState(-2)
  const toque = useRef(null)
  const audio = useRef(null)
  const saldoEl = useRef(null)
  const fichaEl = useRef(null)
  const reduzir = save.opcoes.reduzirMovimento || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const revelouTudo = etapa >= itens.length
  const saldo = saldoInicial + itens.slice(0, Math.max(0, etapa + 1))
    .reduce((total, item) => total + item.fichasGanhas, 0)

  useEffect(() => {
    if (revelouTudo) return
    const timer = setTimeout(() => setEtapa(e => e + 1), reduzir ? 120 : etapa === -2 ? 650 : etapa === -1 ? 960 : 1400)
    return () => clearTimeout(timer)
  }, [etapa, reduzir, revelouTudo])

  useEffect(() => {
    if (save.opcoes.sfx && typeof AudioContext !== 'undefined') {
      const contexto = new AudioContext()
      audio.current = contexto
      contexto.resume().catch(() => {})
    }
    return () => {
      clearTimeout(toque.current)
      audio.current?.close().catch(() => {})
      audio.current = null
    }
  }, [save.opcoes.sfx])

  useEffect(() => {
    if (etapa === -1 || (etapa >= 0 && !revelouTudo)) {
      somPack(audio.current, etapa, raridadePorTier(itens[etapa]?.carta.tier))
    }
  }, [etapa, itens, revelouTudo])

  useEffect(() => {
    if (reduzir || !fichaEl.current || !saldoEl.current) return
    const origem = fichaEl.current.getBoundingClientRect()
    const destino = saldoEl.current.getBoundingClientRect()
    const x = destino.x + (destino.width - origem.width) / 2 - origem.x
    const y = destino.y + (destino.height - origem.height) / 2 - origem.y
    const voos = [...fichaEl.current.children].map((ficha, i) => ficha.animate([
      { transform: 'translate(0, 0) scale(.75)', opacity: 0 },
      { transform: `translate(${(i - 1) * 35}px, -30px)`, opacity: 1, offset: .24 },
      { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 0 },
    ], { duration: 590, delay: 440 + i * 45, fill: 'both', easing: 'ease-out' }))
    return () => voos.forEach(animacao => animacao.cancel())
  }, [etapa, reduzir])

  const { modo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') onFechar()
      if (acao === 'confirmar') revelouTudo ? onFechar() : setEtapa(e => e + 1)
    },
  })

  function iniciarToque(evento) {
    if (evento.pointerType !== 'touch') return
    clearTimeout(toque.current)
    toque.current = setTimeout(onFechar, 650)
  }

  return (
    <div className={`cf st-tela st-pack-abertura${reduzir ? ' is-sem-movimento' : ''}`}
      onPointerDown={iniciarToque} onPointerUp={() => clearTimeout(toque.current)}
      onPointerCancel={() => clearTimeout(toque.current)} onPointerLeave={() => clearTimeout(toque.current)}>
      <ArteImg nome="cenarios/bg_saguao_ilusoes_1080x1920" className="st-pack-fundo is-vertical" decorativa />
      <ArteImg nome="cenarios/bg_saguao_ilusoes_1920x1080" className="st-pack-fundo is-horizontal" decorativa />
      <h2>{tt(`cf.cass_pack_${id}`)}</h2>
      <div className="st-pack-saldo" ref={saldoEl}><SaldoAnimado valor={saldo} reduzir={reduzir} tt={tt} /></div>
      {etapa < 0 ? (
        <div className={`st-pack-saquinho${etapa === -1 ? ' is-rasgado' : ''}`} key={etapa}>
          {etapa === -1 && !reduzir && urlArte(`ui/sprite_pack_${id}`)
            ? <ArteImg nome={`ui/sprite_pack_${id}`} className="st-pack-sprite" decorativa />
            : <ArteImg nome={`ui/pack_${id}_${etapa === -1 ? 'aberto' : 'fechado'}`} className="st-pack-unidade" decorativa />}
        </div>
      ) : (
        <div className={`st-pack-cartas${revelouTudo ? ' is-completo' : ''}`}>
          {itens.slice(0, etapa + 1).map(({ carta, repetida, fichasGanhas }, i) => (
            <div key={i} hidden={!revelouTudo && i !== etapa} className={`st-pack-revelacao is-${raridadePorTier(carta.tier)}`}>
              <ArteImg nome={`ui/brilho_${raridadePorTier(carta.tier)}`} className="st-pack-brilho" decorativa />
              <div className="st-pack-virada">
                <Carta tt={tt} virada className="st-pack-verso" />
                <Carta carta={carta} tt={tt} className="st-pack-frente" />
              </div>
              {repetida && (
                <span className="st-pack-repetida">
                  {tt('cf.cass_duplicata', { n: fichasGanhas })}
                  {i === etapa && !reduzir && (
                    <span className="st-pack-ficha" ref={fichaEl} aria-hidden="true">
                      {[0, 1, 2].map(n => <i key={n}><ArteImg nome="ui/ficha_25_caveira" decorativa /></i>)}
                    </span>
                  )}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      <button type="button" className="cf-btn is-foco" onClick={onFechar}>
        {tt(revelouTudo ? 'cf.entendi' : 'cf.pular')}
      </button>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}
