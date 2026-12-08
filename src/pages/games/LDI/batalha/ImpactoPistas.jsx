import guardaJogador from './sprites/protagonista-soco.webp'
import guardaRobo from './sprites/bot-neoguide-soco.webp'
import golpesJogador from './sprites/protagonista-golpes.webp'
import golpesRobo from './sprites/bot-neoguide-golpes.webp'
import conjuracao from './sprites/conjuracao.webp'
import magias from './sprites/magias.webp'
import superPower from './sprites/tag-super.webp'
import hyperCombo from './sprites/tag-hyper.webp'
import hitCombo from './sprites/tag-hit.webp'
import nocaute from './sprites/tag-ko.webp'
import pow from './sprites/tag-pow.webp'
import krak from './sprites/tag-krak.webp'
import thwack from './sprites/tag-thwack.webp'
import clang from './sprites/tag-clang.webp'
import bam from './sprites/tag-bam.webp'
import perfect from './sprites/tag-perfect.webp'
import saco from './sprites/elenco-saco.webp'
import storm from './sprites/elenco-storm.webp'
import lutadora from './sprites/elenco-lutadora.webp'
import revanche from './sprites/elenco-storm-revanche.webp'
import ghost from './sprites/elenco-ghost.webp'
import iron from './sprites/elenco-iron.webp'
import sombra from './sprites/elenco-sombra.webp'
import chefe from './sprites/elenco-null.webp'
import zelador from './sprites/elenco-zelador.webp'
import vera from './sprites/elenco-vera.webp'
import gerente from './sprites/elenco-gerente.webp'
import vigia from './sprites/elenco-vigia.webp'
import sentinela from './sprites/elenco-sentinela.webp'
import navalha from './sprites/elenco-navalha.webp'
import r16 from './sprites/elenco-patch.webp'
import r17 from './sprites/elenco-prensa.webp'
import r18 from './sprites/elenco-recuperador.webp'
import r19 from './sprites/elenco-droneronda.webp'
import r20 from './sprites/elenco-pupilo.webp'
import r21 from './sprites/elenco-brutamontes.webp'
import r22 from './sprites/elenco-parceira.webp'
import r23 from './sprites/elenco-rainha.webp'
import r24 from './sprites/elenco-icecabine.webp'
import r25 from './sprites/elenco-palito.webp'
import r26 from './sprites/elenco-agulha.webp'
import r27 from './sprites/elenco-mascate.webp'
import r28 from './sprites/elenco-fiscal.webp'
import r29 from './sprites/elenco-cobrador.webp'
import r30 from './sprites/elenco-arremate.webp'
import r31 from './sprites/elenco-valvula.webp'
import r32 from './sprites/elenco-radiotres.webp'
import r33 from './sprites/elenco-portadora.webp'
import r34 from './sprites/elenco-cortasinal.webp'
import chefe2 from './sprites/elenco-null-2.webp'
import chefe3 from './sprites/elenco-null-3.webp'
import './impactoPistas.css'
import { RivalCaindo, RivalEntrando, introDe, introJogador, quemEntra } from './KoQueda'

const RIVAIS = { 1: saco, 2: storm, 3: lutadora, 4: revanche, 5: ghost, 6: iron, 7: sombra, 8: chefe, 9: guardaRobo, 10: zelador, 11: vera, 12: gerente, 13: vigia, 14: sentinela, 15: navalha, 16: r16, 17: r17, 18: r18, 19: r19, 20: r20, 21: r21, 22: r22, 23: r23, 24: r24, 25: r25, 26: r26, 27: r27, 28: r28, 29: r29, 30: r30, 31: r31, 32: r32, 33: r33, 34: r34, '8-2': chefe2, '8-3': chefe3 }
// NULL_ENTITY tem 3 fases, uma por round: cada uma com a sua arte, maior e mais monstruosa
export const CHEFE = 8
export const faseDoChefe = (id, round) => (id === CHEFE ? Math.min(3, Math.max(1, round || 1)) : 1)
const atlasDe = (id, fase = 1) => (fase > 1 ? RIVAIS[`${id}-${fase}`] : RIVAIS[id])

const CARTELAS = {
  super: [superPower, 'SUPER POWER'],
  hyper: [hyperCombo, 'HYPER COMBO'],
  hit: [hitCombo, 'HIT COMBO'],
  ko: [nocaute, 'K.O.'],
  soco: [pow, 'POW!'],
  cruzado: [krak, 'KRAK!'],
  chute: [thwack, 'THWACK!'],
  defesa: [clang, 'CLANG!'],
  dano: [bam, 'BAM!'],
  perfeito: [perfect, 'PERFECT!'],
}

export function precarregarImpacto(inimigo) {
  for (const arte of [RIVAIS[inimigo], ...(inimigo === CHEFE ? [chefe2, chefe3] : []), conjuracao, magias, ...Object.values(CARTELAS).map(([src]) => src)]) {
    new Image().src = arte
  }
}

export function Cartela({ tipo }) {
  const [arte, legenda] = CARTELAS[tipo]
  return <img className={`lp-cartela lp-cartela--${tipo}`} src={arte} alt={legenda} draggable={false} />
}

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

export function Oponente({ id, fase = 1 }) {
  const atlas = atlasDe(id, fase)
  const estilo = id === 9 ? pose(atlas) : quadro(atlas, 0, 0, 2)
  return <span className="lp-etapa__retrato" aria-hidden="true" style={estilo} />
}

function etapa(tempo) {
  if (tempo < 0 || tempo >= 0.28) return -1
  return tempo < 0.04 ? 0 : tempo < 0.16 ? 1 : 2
}

export function Faiscas({ tipo, y, icone, arte }) {
  return (
    <span className={`lp-faiscas lp-faiscas--${tipo}${icone ? ' lp-explosao-nota' : ''}`}
      style={icone ? { '--lp-impacto-y': `${y}%` } : undefined} aria-hidden="true">
      {arte && <img className="lp-vfx" src={arte} alt="" />}
      {icone && <><span className="lp-onda" /><img src={icone} alt="" /></>}
      {(icone ? PARTICULAS : PARTICULAS.slice(0, 7)).map(([x, y, rotacao]) => (
        <i key={x} style={{ '--dx': `${x}px`, '--dy': `${y}px`, '--giro': `${rotacao}deg` }} />
      ))}
    </span>
  )
}

export function Impacto({ aviso }) {
  return (
    <div className={`lp-impacto lp-impacto--${aviso.efeito}`} data-potencia={Boolean(aviso.energizado)} aria-hidden="true">
      <Faiscas tipo={aviso.efeito} />
      <Cartela tipo={aviso.efeito} />
      {aviso.fase === 'verde' && <Cartela tipo="perfeito" />}
      {aviso.dano > 0 && <b>−{aviso.dano}</b>}
    </div>
  )
}

const VOO_MAGIA = 0.22

function Magias({ ataque, rajada, tempo, barreira, cenaPoder }) {
  const tempoGolpe = tempo - (ataque?.hora ?? -Infinity)
  const faseRival = rajada ? (tempo - rajada.hora) : Infinity
  const emVoo = faseRival >= -VOO_MAGIA && faseRival < 0
  const colisao = faseRival >= 0 && faseRival < 0.17
  const mostrarEscudo = (colisao && rajada.bloqueada) || barreira
  return (
    <>
      {cenaPoder && !barreira && (
        <span className="lp-magia lp-magia--carga" data-magia="carga" style={quadro(magias, 0, 0, 2)} />
      )}
      {!cenaPoder && ataque?.energizado && tempoGolpe >= 0 && tempoGolpe < 0.28 && (
        <span className="lp-magia lp-magia--jogador" data-magia="jogador"
          style={{
            ...quadro(magias, tempoGolpe < 0.035 ? 0 : tempoGolpe < 0.18 ? 1 : 2, 0, 2),
            left: `${31 + 41 * Math.min(1, tempoGolpe / 0.18)}%`,
          }} />
      )}
      {!cenaPoder && emVoo && (
        <span className="lp-magia lp-magia--rival" data-magia="rival"
          style={{
            ...quadro(magias, faseRival < -0.18 ? 0 : 1, 1, 2),
            left: `${24 + 48 * (-faseRival / VOO_MAGIA)}%`,
          }} />
      )}
      {mostrarEscudo && <span className="lp-magia lp-magia--escudo" data-magia="escudo" style={quadro(magias, 2, 1, 2)} />}
    </>
  )
}

export function Lutadores({ partida }) {
  const { tempo, ataque, danoJogador, danoRobo, defesas, cenaPoder } = partida
  const id = partida.ficha.inimigo
  const bot = id === 9
  const fase = faseDoChefe(id, partida.round)
  const atlas = atlasDe(id, fase)
  const ofensiva = etapa(tempo - (ataque?.hora ?? -Infinity))
  const ferida = etapa(tempo - danoJogador)
  const danoBot = etapa(tempo - danoRobo)
  const rajada = defesas.find(n => n.rajada && tempo >= n.hora - 0.32 && tempo < n.hora + 0.17)
  const ataqueBot = defesas.find(n => tempo >= n.hora - 0.16 && tempo < n.hora + 0.23)
  const etapaBot = ataqueBot ? (tempo < ataqueBot.hora ? 0 : tempo < ataqueBot.hora + 0.11 ? 1 : 2) : -1
  const tipo = ataque?.tipo
  let jogador = pose(guardaJogador)
  let rival = bot ? pose(atlas) : quadro(atlas, 0, 0, 2)
  if (cenaPoder) jogador = quadro(conjuracao, 0, 0, 2)
  else if (ferida >= 0 && danoJogador >= (ataque?.hora ?? -Infinity)) jogador = quadro(golpesJogador, ferida, 2)
  else if (ofensiva >= 0) {
    jogador = ataque.energizado ? quadro(conjuracao, ofensiva, 0, 2) : tipo === 'soco'
      ? pose(guardaJogador, ofensiva + 1)
      : quadro(golpesJogador, ofensiva, tipo === 'chute' ? 0 : 1)
  }
  if (danoBot >= 0) rival = bot
    ? quadro(golpesRobo, danoBot, 0, 2)
    : quadro(atlas, Math.min(danoBot, 1), 1, 2)
  else if (rajada) {
    const fase = tempo - rajada.hora
    rival = bot
      ? quadro(conjuracao, fase < -VOO_MAGIA ? 0 : fase < -0.15 ? 1 : 2, 1, 2)
      : quadro(atlas, 2, fase < -VOO_MAGIA ? 1 : 0, 2)
  } else if (etapaBot >= 0) {
    if (bot) rival = ataqueBot.id % 2 === 0
      ? quadro(golpesRobo, etapaBot, 1, 2)
      : pose(guardaRobo, etapaBot + 1)
    else rival = quadro(atlas, etapaBot === 0 ? 1 : etapaBot === 1 ? 2 : 0, 0, 2)
  }
  // entrada estilo KOF: só no anúncio do 1º round (o que tem VS), depois do VS
  const entra = partida.resultado ? null : quemEntra(partida.anuncio)
  const introSrc = entra === 'rival' ? introDe(id, fase) : null
  const introJog = entra === 'jogador' ? introJogador(id) : null
  const auraJogador = Boolean(cenaPoder || tempo < partida.poderAte)
  const auraRival = defesas.some(n => n.rajada && tempo >= n.hora - 0.8 && tempo < n.hora + 0.3)
  return (
    <div className="lp-lutadores" data-inimigo={id} aria-hidden="true">
      {introJog
        ? <div className="lp-sprite" data-entrada="jogador" style={{ backgroundImage: `url("${introJog}")` }} />
        : <div className="lp-sprite" data-aura={auraJogador || undefined} data-conjura={Boolean(cenaPoder)} data-quadro={ofensiva >= 0 ? ofensiva + 1 : 0} data-golpe={ofensiva === 1 ? tipo : undefined} style={jogador} />}
      {partida.resultado === 'vitoria'
        ? <RivalCaindo id={id} fase={fase} pose={rival} quadro={etapaBot >= 0 ? etapaBot + 1 : 0} />
        : introSrc ? <RivalEntrando src={introSrc} />
        : <div className="lp-sprite lp-sprite--rival" data-fase={fase > 1 ? fase : undefined} data-aura={auraRival || undefined} data-quadro={etapaBot >= 0 ? etapaBot + 1 : 0} style={rival} />}
      {/* aura de poder: elemento próprio ATRÁS do lutador (depois dos sprites no DOM pra não mexer no :first-child) */}
      {auraJogador && <span className="lp-aura lp-aura--jogador" />}
      {auraRival && <span className="lp-aura lp-aura--rival" />}
      <Magias ataque={ataque} rajada={rajada} tempo={tempo} cenaPoder={cenaPoder}
        barreira={partida.poderAtivo === 'barreira' && tempo < partida.poderAte} />
    </div>
  )
}
