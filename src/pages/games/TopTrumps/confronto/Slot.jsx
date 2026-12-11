/**
 * Slot Machine do Super Trunfo LDI (substitui o mock Roleta.jsx).
 *
 * Peças de arte esperadas (substituir placeholders CSS quando chegarem):
 * - Gabinete (.slot-gabinete): moldura dourada/laca preta + alavanca lateral — 512×384 px (9-slice ou PNG/WebP transparente)
 * - Janela/vidro (.slot-vidro): reflexo + vinheta superior/inferior sobre os 3 dígitos — 256×384 px (PNG/WebP transparente)
 * - Tira do rolo (.slot-tira): faixa vertical contínua com dígitos 0–9 estilizados — 128×1280 px (10 células de 128×128 px)
 * - Lâmpadas (.slot-lampadas): sprite 2 estados (apagada / acesa) para o letreiro — 64×32 px (2 quadros de 32×32 px)
 * - Plaquinha de faixa (.slot-placa): etiqueta metálica acima do gabinete — 384×96 px (PNG/WebP transparente)
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import ArteImg from './telas/ArteImg'
import { urlArte } from './config'
import useControle from './useControle'
import './Slot.css'

const DIGITO_URLS = Array.from({ length: 10 }, (_, d) => urlArte(`digito-${d}`))
const SIMBOLOS = ['carta', 'coroa', 'diamante', 'ficha', 'kronos', 'moeda', 'raio', 'sete']
const RESERVAS_SIMBOLO = { carta: 'verso' }

const CICLOS = 7
const TIRA_DIGITOS = Array.from({ length: CICLOS * 10 }, (_, i) => i % 10)

// Tempos de parada em cascata (ms): dezena J -> unidade J (desaceleração extra) -> dezena IA -> unidade IA
const TEMPOS_MS = {
  jDez: 950,
  jUni: 1500,
  iaDez: 1850,
  iaUni: 3200,
}

const LAMPADAS = [0, 1, 2, 3, 4, 5, 6]

function formatarFaixa(f) {
  if (!f) return '—'
  return f.min === f.max ? `${f.min}` : `${f.min}–${f.max}`
}

function prefereMovimentoReduzido() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function Rolo({ digito, duracaoMs, extraLento, girando, imediato, travado, cicloFim }) {
  // Índice na tira: começa no ciclo 1 (índice 10..19) e para no cicloFim (ex.: 50..59)
  // Para centralizar o dígito na janela de 3 linhas, deslocamos -(idx - 1) células.
  const idxInicio = 10 + ((digito + 3) % 10)
  const idxFim = cicloFim * 10 + digito
  const pos = girando || imediato ? idxFim - 1 : idxInicio - 1

  const classes = [
    'slot-rolo',
    girando && !imediato ? 'is-girando' : '',
    extraLento ? 'is-extra' : '',
    imediato ? 'is-imediato' : '',
    travado ? 'is-travado' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className={classes} aria-hidden="true">
      <div className="slot-janela">
        <div
          className="slot-tira"
          style={{ '--slot-pos': pos, '--slot-inicio': idxInicio, '--slot-dur': `${duracaoMs}ms` }}
        >
          {TIRA_DIGITOS.map((d, i) => {
            const simbolo = i > idxInicio + 1 && i < idxFim - 1 && SIMBOLOS[i % SIMBOLOS.length]
            return (
              <span key={i} className="slot-digito">
                {simbolo
                  ? <ArteImg nome={`ui/slot_simbolo_${simbolo}`} fallbackNome={RESERVAS_SIMBOLO[simbolo] ?? `digito-${d}`}
                      className="slot-digito-img" decorativa />
                  : DIGITO_URLS[d]
                    ? <ArteImg nome={`digito-${d}`} className="slot-digito-img" decorativa />
                    : d}
              </span>
            )
          })}
        </div>
        <div className="slot-faixa-centro" />
        <div className="slot-vidro" />
      </div>
    </div>
  )
}

function Maquina({
  lado,
  titulo,
  nomeAtrib,
  faixa,
  valor,
  girando,
  imediato,
  travadoDez,
  travadoUni,
  durDez,
  durUni,
  extraUni,
  estadoResultado,
  labelResultado,
  labelGirando,
  labelFaixa,
}) {
  const dez = Math.floor(valor / 10)
  const uni = valor % 10
  const classes = [
    'slot-maquina',
    `is-${lado}`,
    estadoResultado ? `is-${estadoResultado}` : '',
  ].filter(Boolean).join(' ')

  return (
    <section className={classes} aria-label={`${titulo}: ${nomeAtrib}, ${labelFaixa} ${formatarFaixa(faixa)}`}>
      <div className="slot-gabinete">
        <div className="slot-lampadas" aria-hidden="true">
          {LAMPADAS.map(i => (
            <span key={i} className="slot-lampada" />
          ))}
        </div>

        <div className="slot-rolos" aria-label={travadoDez && travadoUni ? `${labelResultado} ${valor}` : labelGirando}>
          <Rolo
            digito={dez}
            duracaoMs={durDez}
            extraLento={false}
            girando={girando}
            imediato={imediato}
            travado={travadoDez}
            cicloFim={4}
          />
          <Rolo
            digito={uni}
            duracaoMs={durUni}
            extraLento={extraUni}
            girando={girando}
            imediato={imediato}
            travado={travadoUni}
            cicloFim={5}
          />
        </div>
      </div>

      <div className="slot-placa">
        <span className="slot-placa-dono">{titulo}</span>
        <span className="slot-placa-atrib">{nomeAtrib}</span>
        <span className="slot-placa-faixa">{formatarFaixa(faixa)}</span>
      </div>
    </section>
  )
}

function tocarEfeito(contexto, frequencias, duracao = .09) {
  frequencias.forEach((frequencia, i) => {
    const inicio = contexto.currentTime + i * .07
    const oscilador = contexto.createOscillator()
    const volume = contexto.createGain()
    oscilador.type = 'triangle'
    oscilador.frequency.value = frequencia
    volume.gain.setValueAtTime(.065, inicio)
    volume.gain.exponentialRampToValueAtTime(.001, inicio + duracao)
    oscilador.connect(volume).connect(contexto.destination)
    oscilador.start(inicio)
    oscilador.stop(inicio + duracao)
  })
}

export default function Slot({ item, nomes, sfx, explicacao = '', onFim, pausado = false, jackpot, reduzirMovimento }) {
  const { tt } = useLanguage()
  const reduzido = useMemo(() => reduzirMovimento || prefereMovimentoReduzido(), [reduzirMovimento])
  const [girando, setGirando] = useState(reduzido)
  const [imediato, setImediato] = useState(reduzido)
  const [travados, setTravados] = useState(() => (
    reduzido
      ? { jDez: true, jUni: true, iaDez: true, iaUni: true }
      : { jDez: false, jUni: false, iaDez: false, iaUni: false }
  ))

  const audio = useRef(null)
  useEffect(() => {
    if (!sfx || typeof AudioContext === 'undefined') return
    const contexto = new AudioContext()
    audio.current = contexto
    contexto.resume().catch(() => {})
    if (!reduzido) tocarEfeito(contexto, [110, 150])
    return () => {
      audio.current = null
      contexto.close().catch(() => {})
    }
  }, [sfx, reduzido])

  const acabou = travados.jDez && travados.jUni && travados.iaDez && travados.iaUni

  const pular = useCallback(() => {
    setImediato(true)
    setGirando(true)
    setTravados({ jDez: true, jUni: true, iaDez: true, iaUni: true })
  }, [])

  // Inicia o giro no próximo frame para disparar a transição GPU
  useEffect(() => {
    if (reduzido || imediato) return
    const raf = requestAnimationFrame(() => setGirando(true))
    const timers = [
      setTimeout(() => setTravados(t => ({ ...t, jDez: true })), TEMPOS_MS.jDez),
      setTimeout(() => setTravados(t => ({ ...t, jUni: true })), TEMPOS_MS.jUni),
      setTimeout(() => setTravados(t => ({ ...t, iaDez: true })), TEMPOS_MS.iaDez),
      setTimeout(() => setTravados(t => ({ ...t, iaUni: true })), TEMPOS_MS.iaUni),
    ]
    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
    }
  }, [reduzido, imediato])

  const { focoAtivo } = useControle({
    ativo: !pausado,
    onAcao: acao => {
      if (acao === 'confirmar') (acabou ? onFim : pular)()
    },
  })

  const efeito = acabou && (jackpot ? 'jackpot' : item.r > 0 ? 'vitoria' : item.r < 0 ? 'derrota' : '')
  const totalTravados = Object.values(travados).filter(Boolean).length
  useEffect(() => {
    if (!audio.current || totalTravados === 0) return
    const notas = efeito === 'jackpot' ? [392, 523, 659, 784]
      : efeito === 'vitoria' ? [330, 440, 554]
        : efeito === 'derrota' ? [160, 110] : [135 + totalTravados * 40]
    tocarEfeito(audio.current, notas)
  }, [totalTravados, efeito])

  const vJ = item.vJ[0]
  const vIA = item.vIA[0]
  const estadoJ = acabou ? (item.r === 1 ? 'vencedor' : item.r === 0 ? 'empate' : 'perdedor') : ''
  const estadoIA = acabou ? (item.r === -1 ? 'vencedor' : item.r === 0 ? 'empate' : 'perdedor') : ''

  return (
    <div className={`slot-wrap${efeito ? ` is-impacto is-${efeito}` : ''}${reduzido ? ' is-sem-movimento' : ''}`}>
      {efeito && <ArteImg nome={`vfx/vfx_${efeito}`} className="slot-impacto" decorativa />}
      {efeito === 'jackpot' && !reduzido && (
        <div className="slot-chuva" aria-hidden="true">
          {['slot_simbolo_moeda', 'ficha_25_caveira', 'slot_simbolo_coroa', 'ficha_500_coroa', 'slot_simbolo_diamante']
            .map(nome => <ArteImg key={nome} nome={`ui/${nome}`} decorativa />)}
        </div>
      )}
      <div
        className={`slot-palco${acabou ? ' is-acabou' : travados.iaDez ? ' is-antecipacao' : ''}`}
        onClick={!acabou ? pular : undefined}
      >
        <Maquina
          lado="jogador"
          titulo={tt('cf.voce')}
          nomeAtrib={nomes[item.kJ[0]]}
          faixa={item.fJ}
          valor={vJ}
          girando={girando}
          imediato={imediato}
          travadoDez={travados.jDez}
          travadoUni={travados.jUni}
          durDez={TEMPOS_MS.jDez}
          durUni={TEMPOS_MS.jUni}
          extraUni
          estadoResultado={estadoJ}
          labelResultado={tt('cf.resultado')}
          labelGirando={tt('cf.girando')}
          labelFaixa={tt('cf.faixa')}
        />

        <span className="slot-vs" aria-hidden="true">×</span>

        <Maquina
          lado="ia"
          titulo={tt('cf.ia')}
          nomeAtrib={nomes[item.kIA[0]]}
          faixa={item.fIA}
          valor={vIA}
          girando={girando}
          imediato={imediato}
          travadoDez={travados.iaDez}
          travadoUni={travados.iaUni}
          durDez={TEMPOS_MS.iaDez}
          durUni={TEMPOS_MS.iaUni}
          extraUni
          estadoResultado={estadoIA}
          labelResultado={tt('cf.resultado')}
          labelGirando={tt('cf.girando')}
          labelFaixa={tt('cf.faixa')}
        />
      </div>

      {acabou && jackpot && (
        <p className="slot-multiplicador" role="status">{tt('cf.slot_bonus_jackpot')}</p>
      )}
      {acabou && explicacao && (
        <p className="slot-explicacao" role="status" aria-live="polite">
          {explicacao}
        </p>
      )}

      <div className="cf-acoes">
        {acabou ? (
          <button className={`cf-btn${focoAtivo && !pausado ? ' is-foco' : ''}`} onClick={onFim}>
            {tt('cf.ver_resultado')}
          </button>
        ) : (
          <button className={`cf-btn cf-btn-sec${focoAtivo && !pausado ? ' is-foco' : ''}`} onClick={pular}>
            {tt('cf.pular')}
          </button>
        )}
      </div>
    </div>
  )
}


export function SaldoAnimado({ valor, reduzir, tt }) {
  const [exibido, setExibido] = useState(valor)
  const atual = useRef(valor)
  useEffect(() => {
    const anterior = atual.current
    if (anterior === valor) return
    if (reduzir || prefereMovimentoReduzido() || valor < anterior) {
      atual.current = valor
      setExibido(valor)
      return
    }
    const inicio = performance.now()
    let quadro
    function animar(agora) {
      const progresso = Math.min(1, (agora - inicio) / 680)
      atual.current = Math.round(anterior + (valor - anterior) * progresso)
      setExibido(atual.current)
      if (progresso < 1) quadro = requestAnimationFrame(animar)
    }
    quadro = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(quadro)
  }, [valor, reduzir])
  return <output>{tt('cf.slot_fichas', { n: exibido })}</output>
}
