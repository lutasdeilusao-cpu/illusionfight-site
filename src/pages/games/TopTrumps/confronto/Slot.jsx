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
import './Slot.css'

const DIGITO_MODS = import.meta.glob('../arte/digito-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const DIGITO_URLS = Array.from({ length: 10 }, (_, d) => DIGITO_MODS[`../arte/digito-${d}.webp`] || null)

const CICLOS = 7
const TIRA_DIGITOS = Array.from({ length: CICLOS * 10 }, (_, i) => i % 10)

// Tempos de parada em cascata (ms): dezena J -> unidade J (desaceleração extra) -> dezena IA -> unidade IA
const TEMPOS_MS = {
  jDez: 950,
  jUni: 1500,
  iaDez: 1850,
  iaUni: 2350,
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
          style={{ '--slot-pos': pos, '--slot-dur': `${duracaoMs}ms` }}
        >
          {TIRA_DIGITOS.map((d, i) => (
            <span key={i} className="slot-digito">
              {DIGITO_URLS[d] ? (
                <img className="slot-digito-img" src={DIGITO_URLS[d]} alt="" draggable={false} />
              ) : (
                d
              )}
            </span>
          ))}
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

export default function Slot({ item, nomes, explicacao = '', onFim }) {
  const { tt } = useLanguage()
  const reduzido = useMemo(() => prefereMovimentoReduzido(), [])
  const [girando, setGirando] = useState(reduzido)
  const [imediato, setImediato] = useState(reduzido)
  const [travados, setTravados] = useState(() => (
    reduzido
      ? { jDez: true, jUni: true, iaDez: true, iaUni: true }
      : { jDez: false, jUni: false, iaDez: false, iaUni: false }
  ))

  const acabou = travados.jDez && travados.jUni && travados.iaDez && travados.iaUni
  const btnFimRef = useRef(null)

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

  // Teclado: Enter / Espaço pula o giro
  useEffect(() => {
    if (acabou) return
    function onKeyDown(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        pular()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [acabou, pular])

  // Gamepad: botão A (índice 0) pula o giro
  useEffect(() => {
    if (acabou || typeof navigator === 'undefined' || !navigator.getGamepads) return
    let ativo = true
    let anterior = false
    let raf = 0

    // Lê estado inicial para não pular se o botão A já veio pressionado da tela anterior
    const padsInit = navigator.getGamepads()
    for (let i = 0; i < padsInit.length; i++) {
      if (padsInit[i]?.buttons?.[0]?.pressed) anterior = true
    }

    function checar() {
      if (!ativo) return
      const pads = navigator.getGamepads()
      let apertado = false
      for (let i = 0; i < pads.length; i++) {
        if (pads[i]?.buttons?.[0]?.pressed) {
          apertado = true
          break
        }
      }
      if (apertado && !anterior) {
        pular()
        return
      }
      anterior = apertado
      raf = requestAnimationFrame(checar)
    }

    raf = requestAnimationFrame(checar)
    return () => {
      ativo = false
      cancelAnimationFrame(raf)
    }
  }, [acabou, pular])

  // Foca o botão "Ver resultado" quando terminar
  useEffect(() => {
    if (acabou) btnFimRef.current?.focus()
  }, [acabou])

  const vJ = item.vJ[0]
  const vIA = item.vIA[0]
  const estadoJ = acabou ? (item.r === 1 ? 'vencedor' : item.r === 0 ? 'empate' : 'perdedor') : ''
  const estadoIA = acabou ? (item.r === -1 ? 'vencedor' : item.r === 0 ? 'empate' : 'perdedor') : ''

  return (
    <div className="slot-wrap">
      <div
        className={`slot-palco${acabou ? ' is-acabou' : ''}`}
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
          extraUni={false}
          estadoResultado={estadoIA}
          labelResultado={tt('cf.resultado')}
          labelGirando={tt('cf.girando')}
          labelFaixa={tt('cf.faixa')}
        />
      </div>

      {acabou && explicacao && (
        <p className="slot-explicacao" role="status" aria-live="polite">
          {explicacao}
        </p>
      )}

      <div className="cf-acoes">
        {acabou ? (
          <button ref={btnFimRef} className="cf-btn" onClick={onFim}>
            {tt('cf.ver_resultado')}
          </button>
        ) : (
          <button className="cf-btn cf-btn-sec" onClick={pular}>
            {tt('cf.pular')}
          </button>
        )}
      </div>
    </div>
  )
}
