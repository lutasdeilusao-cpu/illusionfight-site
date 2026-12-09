import { useLanguage } from '../../../../context/LanguageContext'
import './Carta.css'

const ARTE_MODS = import.meta.glob('../arte/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

function urlArte(nome) {
  return ARTE_MODS[`../arte/${nome}.webp`] || null
}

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

export const ATRIBUTOS_ORDEM = [
  'potencia',
  'agilidade',
  'resistencia',
  'protecao',
  'poder_elemental',
  'poder_mental',
  'nivel_xama',
  'fator_caos',
  'energia',
]

const ATRIB_CURTO = {
  potencia: 'Potência',
  agilidade: 'Agilidade',
  resistencia: 'Resist.',
  protecao: 'Proteção',
  poder_elemental: 'Elemental',
  poder_mental: 'Mental',
  nivel_xama: 'Xamã',
  fator_caos: 'Caos',
  energia: 'Energia',
}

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
  return `${String(id).padStart(3, '0')}/030`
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

  const retratoUrl = urlArte(`retrato-${String(idNum).padStart(2, '0')}`)
  const moldeUrl = urlArte(`molde-${familia}`)
  const gemaUrl = urlArte(`gema-${raridade}`)

  return (
    <div
      className={`${classes} is-elem-${elemPrincipal} is-fam-${familia} is-rar-${raridade}`}
      aria-label={carta.nome}
    >
      <div className="st-carta-fundo" aria-hidden="true" />

      {retratoUrl && (
        <div className="st-carta-retrato-wrap" aria-hidden="true">
          <img className="st-carta-retrato" src={retratoUrl} alt="" draggable={false} />
        </div>
      )}

      {moldeUrl && (
        <img className="st-carta-molde" src={moldeUrl} alt="" draggable={false} aria-hidden="true" />
      )}

      {gemaUrl && (
        <img className="st-carta-gema" src={gemaUrl} alt="" draggable={false} aria-hidden="true" />
      )}

      <div className="st-carta-num" aria-hidden="true">
        {formatarNumero(idNum)}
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
              <span className="st-carta-cel-nome">{tt(`cf.atrib_curto_${k}`) || ATRIB_CURTO[k]}</span>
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
