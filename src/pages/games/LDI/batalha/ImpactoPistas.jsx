import guardaJogador from './sprites/protagonista-soco.webp'
import guardaRobo from './sprites/bot-neoguide-soco.webp'
import golpesJogador from './sprites/protagonista-golpes.webp'
import golpesRobo from './sprites/bot-neoguide-golpes.webp'
import './impactoPistas.css'

const QUADROS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%']
const PARTICULAS = [
  [-35, -24, -35], [-12, -43, 25], [16, -37, 55], [39, -17, -18],
  [30, 14, 56], [-26, 19, -28], [4, 32, 32],
  [-57, -9, -18], [61, 3, 35], [25, -53, -67], [-33, -44, 58], [45, 32, -38],
]

function quadro(atlas, coluna = 0, linha = 0, linhas = 3) {
  return {
    backgroundImage: `url("${atlas}")`,
    backgroundSize: `300% ${100 * linhas}%`,
    backgroundPosition: `${coluna * 50}% ${linha * 100 / (linhas - 1)}%`,
  }
}

function pose(atlas, celular = 0) {
  return { backgroundImage: `url("${atlas}")`, backgroundPosition: QUADROS[celular], backgroundSize: '200% 200%' }
}

function etapa(tempo) {
  if (tempo < 0 || tempo >= 0.28) return -1
  return tempo < 0.04 ? 0 : tempo < 0.16 ? 1 : 2
}

export function Faiscas({ tipo, y, icone }) {
  return (
    <span className={`lp-faiscas lp-faiscas--${tipo}${icone ? ' lp-explosao-nota' : ''}`}
      style={icone ? { '--lp-impacto-y': `${y}%` } : undefined} aria-hidden="true">
      {icone && <><span className="lp-onda" /><img src={icone} alt="" /></>}
      {(icone ? PARTICULAS : PARTICULAS.slice(0, 7)).map(([x, y, rotacao]) => (
        <i key={x} style={{ '--dx': `${x}px`, '--dy': `${y}px`, '--giro': `${rotacao}deg` }} />
      ))}
    </span>
  )
}

const PALAVRA = { soco: 'POW!', cruzado: 'KRAK!', chute: 'THWACK!', defesa: 'CLANG!', dano: 'BAM!' }

export function Impacto({ aviso }) {
  return (
    <div className={`lp-impacto lp-impacto--${aviso.efeito}`} data-potencia={Boolean(aviso.energizado)} aria-hidden="true">
      <Faiscas tipo={aviso.efeito} />
      <strong>{PALAVRA[aviso.efeito]}</strong>
      {aviso.dano > 0 && <b>−{aviso.dano}</b>}
    </div>
  )
}

export function Lutadores({ partida }) {
  const { tempo, ataque, danoJogador, danoRobo, defesas, cenaPoder } = partida
  const ofensiva = etapa(tempo - (ataque?.hora ?? -Infinity))
  const ferida = etapa(tempo - danoJogador)
  const danoBot = etapa(tempo - danoRobo)
  const ataqueBot = defesas.find(n => tempo >= n.hora - 0.16 && tempo < n.hora + 0.23)
  const etapaBot = ataqueBot ? (tempo < ataqueBot.hora ? 0 : tempo < ataqueBot.hora + 0.11 ? 1 : 2) : -1
  const tipo = ataque?.tipo
  let jogador = pose(guardaJogador)
  let robo = pose(guardaRobo)
  if (cenaPoder) jogador = quadro(golpesJogador, 0, 1)
  else if (ferida >= 0 && danoJogador >= (ataque?.hora ?? -Infinity)) jogador = quadro(golpesJogador, ferida, 2)
  else if (ofensiva >= 0) {
    jogador = tipo === 'soco'
      ? pose(guardaJogador, ofensiva + 1)
      : quadro(golpesJogador, ofensiva, tipo === 'chute' ? 0 : 1)
  }
  if (danoBot >= 0) robo = quadro(golpesRobo, danoBot, 0, 2)
  else if (etapaBot >= 0) {
    robo = ataqueBot.rajada || ataqueBot.id % 2 === 0
      ? quadro(golpesRobo, etapaBot, 1, 2)
      : pose(guardaRobo, etapaBot + 1)
  }
  return (
    <div className="lp-lutadores" aria-hidden="true">
      <div className="lp-sprite" data-quadro={ofensiva >= 0 ? ofensiva + 1 : 0} data-golpe={ofensiva === 1 ? tipo : undefined} style={jogador} />
      <div className="lp-sprite" data-quadro={etapaBot >= 0 ? etapaBot + 1 : 0} style={robo} />
    </div>
  )
}
