import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useReader } from '../../../../context/ReaderContext'
import { alternarMudo, estaMudo, ligarSom, precarregarMusica, pararMusica, somApanhou, somBatida, somBloqueio, somGolpe, somNocaute, somAbertura, pararAbertura, somQueda, locutor, prepararLocutor, prepararVozes, somPoder, somSuperSolta, somVoz, tocarMusica } from './som'
import { ALERTA, CENTRO_ALVO, cargaInimiga, criarNotas, DIAMETRO_NOTA, DUELOS, faseDaNota, limiteAdiantado, limiteAtrasado, MEIA_FAIXA, notaNoTempo, posicaoDaNota, reabrirPista, TOLERANCIA, VIDA } from './pistas'
import { ELENCO_VEIA } from './campanha'
import { LISTA_ADMIN } from './ficha'
import registro from './sprites/arena-registro.webp'
import academia from './sprites/elenco-arena-academia.webp'
import beco from './sprites/elenco-arena-beco.webp'
import ringue from './sprites/elenco-arena-ringue.webp'
import arenaNull from './sprites/elenco-arena-null.webp'
import { CHEFE, Cartela, Faiscas, Impacto, Lutadores, Oponente, faseDoChefe, precarregarImpacto } from './ImpactoPistas'
import somIcone from '../assets/ui/op-efeitos.webp'
import mudoIcone from '../assets/ui/op-mudo.webp'
import botao from './sprites/botao-fliperama.webp'
import medalhaAcesa from './sprites/round-acesa.webp'
import medalhaApagada from './sprites/round-apagada.webp'
import anuncioRound1 from './sprites/anuncio-round1.webp'
import anuncioRound2 from './sprites/anuncio-round2.webp'
import anuncioFinal from './sprites/anuncio-roundfinal.webp'
import anuncioLuta from './sprites/anuncio-luta.webp'
import seloVs from './sprites/anuncio-vs.webp'
import tagKo from './sprites/tag-ko.webp'
import vfxAcerto from './sprites/vfx-acerto.webp'
import vfxPerfeito from './sprites/vfx-perfeito.webp'
import vfxDefesa from './sprites/vfx-defesa.webp'
import vfxErro from './sprites/vfx-erro.webp'
import { logoDoJogo } from '../logo'
import retratoJogador from './sprites/retrato-ghost.webp'
import conta3 from './sprites/anuncio-3.webp'
import conta2 from './sprites/anuncio-2.webp'
import conta1 from './sprites/anuncio-1.webp'
import fimVitoria from './sprites/fim-vitoria.webp'
import fimDerrota from './sprites/fim-derrota.webp'
import fimTempo from './sprites/fim-tempo.webp'
import icoSoco from './sprites/nota2-soco.webp'
import icoChute from './sprites/nota2-chute.webp'
import icoDefesa from './sprites/nota2-defesa.webp'
import './pistas.css'
import './visualPistas.css'
import './redesignPistas.css'
import { PlacaKo, QUEDA_MS, precarregarQueda, precarregarEntrada, ENTRADA_TOTAL, quemEntra, KO_SLUGS } from './KoQueda'
import PainelVozes from './PainelVozes'
import { adicionarChuva, multiplicadorExtra, pertoDeExtra } from './chuvaPoder'
import { BOTOES_PISTAS, ROTULOS_PISTAS, useGamepadPistas } from './controlePistas'

// Rounds: melhor de 3. Cada round a música recomeça do início com uma sequência
// própria (round 1, 2 e 3 são diferentes, mas sempre as mesmas: dá pra decorar).
// O rival aguenta ~85% dos golpes do round; acabou a sequência sem nocaute, ganha
// quem tiver mais vida (em proporção). Vida volta cheia.
const VITORIAS_ROUND = 2
const FASES_CHEFE = 3
const ROUNDS = 3
const FRACAO_GOLPES_ROUND = 0.85
const ANUNCIO = { vs: 2400, entrada: ENTRADA_TOTAL, ko: 1500, titulo: 1300, conta: 600, luta: 700 } // ms de cada parte do cartão
const FOLGA_MUSICA = 0.8 // s entre o FIGHT! e a primeira nota aparecer no topo
const JANELA_JUNTAS = 0.07 // duas teclas em menos que isso = apertou junto
const ESPERA_TOQUE_MAX_MS = 150 // acima disso o timeStamp do evento não é confiável: ignora
// Registro de QA (só no servidor local): manda tecla/nota pro receptor em 127.0.0.1:5199
const REGISTRO = import.meta.env.DEV ? [] : null
function registrar(ev) {
  if (!REGISTRO) return
  REGISTRO.push({ ms: Math.round(performance.now()), ...ev })
  if (REGISTRO.length >= 20 || ev.tipo === 'fim') {
    const lote = REGISTRO.splice(0)
    fetch('http://127.0.0.1:5199', { method: 'POST', mode: 'no-cors', body: JSON.stringify(lote) }).catch(() => {})
  }
}
const notaCurta = n => n && { id: n.id, pista: n.pista, hora: +n.hora.toFixed(3), rajada: !!n.rajada, defesa: !!n.defesa, acorde: n.acorde, extraPoder: !!n.extraPoder }
const NOTAS_JUNTAS = 0.12 // notas com chegada mais perto que isso contam como acorde
const DANO_ATAQUE_PERDIDO = 0.6 // ataque perdido: o rival contra-ataca com 60% do golpe dele
// quanto do round dá pra errar antes de cair (fração das notas), por luta: o dano
// de cada erro sai disso, nunca de um número fixo (round mais longo = erro mais barato)
const TOLERANCIA_ERROS = [0.4, 0.35, 0.3, 0.27, 0.25, 0.22, 0.2, 0.18, 0.15]
const DANO_RAJADA = 0.5 // cada nota da rajada é uma parte do poder: a rajada inteira não pode levar a vida toda
const DANO_AFOBADO = 0.5 // martelar / duas teclas fora de acorde: aviso que dói, sem tirar meia vida
const DANO_JUNTAS = 0.25 // cada tecla a mais fora de acorde: daninho, e a tecla continua valendo
const ADIANTADO_SEM_MARTELO = 0.45 // s: toque antes da nota chegar na pista dela
const MARTELO_TOQUES = 3
const MARTELO_JANELA = 0.6
const ICONES = { soco: icoSoco, chute: icoChute, defesa: icoDefesa }

const ARENAS = { 1: academia, 2: beco, 3: academia, 4: ringue, 5: ringue, 6: ringue, 7: arenaNull, 8: arenaNull, 9: registro }
const arenaDe = id => ARENAS[id] ?? ARENAS[ELENCO_VEIA[id]?.arena]

const CARGA_MAX = 100
const MARCOS_PODER = [4, 5, 6]
const HYPER = MARCOS_PODER.at(-1)
const BATIDAS_HYPER = 2
const BATIDAS_PODER = 8
const DANO_BASE = 12

const CORTE_PODER_MS = 900
const CHAVE_NIVEL = 'ldi-pistas-progressao'
// no celular (toque) o dedo anda mais: notas 25% mais espaçadas
const FOLGA_CELULAR = 1.25
const folgaNotas = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? FOLGA_CELULAR : 1)
const CHAVE_RECORDES = 'ldi-pistas-recordes'

function lerNivel() {
  try { return Math.min(DUELOS.length, Math.max(1, parseInt(localStorage.getItem(CHAVE_NIVEL), 10) || 1)) }
  catch { return 1 }
}

function Medalhas({ ganhos, precisa }) {
  if (!precisa) return null
  return (
    <span className="lp-medalhas" aria-label={`${ganhos}/${precisa}`}>
      {Array.from({ length: precisa }, (_, i) => <img key={i} src={i < ganhos ? medalhaAcesa : medalhaApagada} alt="" />)}
    </span>
  )
}

// Locutor do cartão: "K.O.!" do round, "Round N" e "Fight!" casados com as peças do Anuncio.
// `pulado` = ms do começo do cartão que já passaram (o Pular da apresentação).
function falasDoAnuncio({ round, vencedor, vs, rounds }, pulado) {
  let ms = vs ? ANUNCIO.vs + ANUNCIO.entrada : 0
  if (vencedor) { if (ms >= pulado) locutor('ko', (ms - pulado) / 1000 + 0.05); ms += ANUNCIO.ko }
  const chave = round >= rounds && rounds > 1 ? 'roundfinal' : round === 2 ? 'round2' : 'round1'
  locutor(chave, (ms - pulado) / 1000 + 0.1)
  locutor('luta', (ms - pulado + ANUNCIO.titulo + 3 * ANUNCIO.conta) / 1000 + 0.05)
}

// Cartão entre rounds, montado pelo tempo que passou desde que abriu
function Anuncio({ anuncio, rounds, texto, apresentacao, onPular }) {
  let t = performance.now() - anuncio.inicio
  let peca
  // ordem KOF (Isaias, 08/12/2026): 1º a apresentação no palco (sem pista), 2º o VS, 3º round + luta
  if (anuncio.vs && t < ANUNCIO.entrada) {
    return <div className="lp-anuncio lp-anuncio--entrada">{onPular && <button type="button" className="lp-anuncio__pular" onClick={onPular}>Pular</button>}</div>
  }
  if (anuncio.vs) t -= ANUNCIO.entrada
  if (anuncio.vs && t < ANUNCIO.vs) {
    return (
      <div className="lp-anuncio lp-anuncio--vs" aria-live="assertive">
        {apresentacao}
        {onPular && <button type="button" className="lp-anuncio__pular" onClick={onPular}>Pular</button>}
      </div>
    )
  }
  if (anuncio.vs) t -= ANUNCIO.vs
  if (anuncio.vencedor && t < ANUNCIO.ko) peca = { chave: 'ko', el: <><img src={tagKo} alt="" /><strong>{texto(anuncio.vencedor === 'jogador' ? 'round_seu' : 'round_rival')}</strong></> }
  else {
    if (anuncio.vencedor) t -= ANUNCIO.ko
    if (t < ANUNCIO.titulo) {
      const arte = anuncio.round >= rounds && rounds > 1 ? anuncioFinal : anuncio.round === 2 ? anuncioRound2 : anuncioRound1
      peca = { chave: `r${anuncio.round}`, el: <img src={arte} alt={`Round ${anuncio.round}`} /> }
    } else if (t < ANUNCIO.titulo + 3 * ANUNCIO.conta) {
      const n = 3 - Math.floor((t - ANUNCIO.titulo) / ANUNCIO.conta)
      peca = { chave: `c${n}`, el: <img className="lp-anuncio__numero" src={[conta1, conta2, conta3][n - 1]} alt={String(n)} /> }
    } else peca = { chave: 'luta', el: <img src={anuncioLuta} alt="Fight!" /> }
  }
  return <div className="lp-anuncio" aria-live="assertive"><div key={peca.chave} className="lp-anuncio__peca">{peca.el}</div></div>
}

function Barra({ texto, vida, total, inimigo }) {
  const fracao = vida / total
  const critica = fracao > 0 && fracao <= 0.25
  return (
    <div className={`lp-vida${inimigo ? ' lp-vida--inimigo' : ''}`} data-critica={critica}>
      <span className="lp-vida__linha"><span>{texto}</span><b aria-hidden="true">{vida}/{total}</b></span>
      <div className="lp-hp" style={{ '--lp-hp': `${100 * fracao}%` }}>
        <progress value={vida} max={total} aria-label={texto} />
        <span className="lp-hp__interior" aria-hidden="true">
          <span className="lp-hp__rastro" />
          <span className="lp-hp__sangue" />
        </span>
      </div>
    </div>
  )
}

export default function PistasLab({
  ficha, vidaInicial = VIDA, vidaMaxima = VIDA, energiaInicial = 0,
  onResultado, onSair, podeBarreira = true, tutorial = false, admin = false,
}) {
  const campanha = Boolean(ficha)
  const { t, locale } = useLanguage()
  const { setReaderMode } = useReader()
  // admin (e ?livre no dev) testa tudo: os 9 duelos e os rivais de cada Veia
  // registro das teclas que falharam: admin, ou ?diag no dev
  const diag = admin || (import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('diag'))
  const LISTA = admin || (import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('livre')) ? LISTA_ADMIN : DUELOS
  const [nivelJogador, setNivelJogador] = useState(() => campanha ? 1 : LISTA !== DUELOS ? LISTA.length : lerNivel())
  const [nivel, setNivel] = useState(nivelJogador - 1)
  const [poder, setPoder] = useState('impulso')
  const [partida, setPartida] = useState(null)
  const [, setQuadro] = useState(0)
  const [mudo, setMudo] = useState(estaMudo)
  const raiz = useRef(null)
  // teclado/controle: menu do duelo e cartão de resultado abrem com o botão
  // principal selecionado (Lutar / Continuar); sem isso o Enter não faz nada
  useEffect(() => {
    const id = setInterval(() => {
      const r = raiz.current; if (!r) return
      const painel = r.querySelector('.lp-resultado__cartao, .lp-menu')
      // o Som e o Voltar ficam fora do painel mas fazem parte da navegação
      if (!painel || painel.contains(document.activeElement) || document.activeElement?.matches?.('.lp-som, .lp-voltar')) return
      painel.querySelector('.lp-primario')?.focus({ preventScroll: true })
    }, 300)
    return () => clearInterval(id)
  }, [])
  const estado = useRef(null)
  const curso = useRef(null)
  const dimensao = useRef(null)
  const duelo = ficha ?? LISTA[nivel]
  const barreiraLiberada = campanha ? podeBarreira : nivelJogador >= 2
  const texto = chave => t(`games.ldi.pistas.${chave}`)
  const recordes = (() => { try { return JSON.parse(localStorage.getItem(CHAVE_RECORDES)) || {} } catch { return {} } })()
  const adversario = t(`games.ldi.batalha.inimigos.${duelo.inimigo}.nome`)

  useEffect(() => {
    if (campanha) return
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [campanha, setReaderMode])

  useEffect(() => () => pararMusica(), [])

  useEffect(() => {
    precarregarImpacto(duelo.inimigo)
    precarregarQueda(duelo.inimigo)
    precarregarEntrada(duelo.inimigo)
  }, [duelo.inimigo])
  useEffect(() => { precarregarMusica(duelo.musica?.url) }, [duelo.musica?.url])

  useEffect(() => {
    if (!partida || !curso.current) return
    const pista = curso.current
    dimensao.current = pista.getBoundingClientRect()
    const observar = new ResizeObserver(([entrada]) => {
      dimensao.current = entrada.contentRect
    })
    observar.observe(pista)
    return () => observar.disconnect()
  }, [partida])

  function anotarRound(jogo, vencedor) {
    const base = jogo.inicioRound || { acertos: 0, erros: 0, melhor: 0 }
    jogo.relatorio = [...(jogo.relatorio || []), {
      round: jogo.round, vencedor,
      acertos: jogo.acertos - base.acertos, erros: jogo.erros - base.erros,
      notas: jogo.notas.filter(n => !n.pulada && (!n.extraPoder || n.acertada)).length,
      vida: Math.round(100 * jogo.vida / jogo.vidaRound),
    }]
  }

  // estrelas: perdeu = 0; venceu = 1; 85%+ de precisão = 2; 95%+ = 3. Recorde gravado por luta.
  function avaliar(jogo, resultado) {
    const total = jogo.acertos + jogo.erros
    const precisao = total ? jogo.acertos / total : 0
    const estrelas = resultado !== 'vitoria' ? 0 : precisao >= 0.95 ? 3 : precisao >= 0.85 ? 2 : 1
    const chave = campanha ? `c${jogo.ficha.inimigo}` : `n${jogo.indice}`
    let recordes = {}
    try { recordes = JSON.parse(localStorage.getItem(CHAVE_RECORDES)) || {} } catch { /* sem armazenamento */ }
    const antes = recordes[chave] || { estrelas: 0, precisao: 0 }
    const novo = estrelas > antes.estrelas || (estrelas === antes.estrelas && precisao > antes.precisao)
    if (novo) {
      recordes[chave] = { estrelas, precisao }
      try { localStorage.setItem(CHAVE_RECORDES, JSON.stringify(recordes)) } catch { /* sem armazenamento */ }
    }
    jogo.avaliacao = { estrelas, precisao, recorde: novo ? null : antes, novo: novo && total > 0 }
  }

  function encerrar(jogo, resultado) {
    if (jogo.rounds > 1 && jogo.relatorio?.length < jogo.round) anotarRound(jogo, resultado === 'vitoria' ? 'jogador' : 'rival')
    avaliar(jogo, resultado)
    jogo.resultado = resultado
    if (resultado === 'vitoria' || resultado === 'derrota') {
      const duracao = resultado === 'vitoria' ? QUEDA_MS : ANUNCIO.ko
      jogo.koFinalAte = performance.now() + duracao
      setTimeout(() => { if (estado.current === jogo) setQuadro(q => q + 1) }, duracao + 40)
    }
    registrar({ tipo: "fim", resultado, round: jogo.round, acertos: jogo.acertos, erros: jogo.erros })
    pararMusica()
    // locutor: "K.O.!" na hora e o veredito quando a queda/placa termina
    if (resultado === 'vitoria' || resultado === 'derrota') {
      locutor('ko', 0.05)
      const perfeito = resultado === 'vitoria' && jogo.vida >= (jogo.vidaRound ?? jogo.vida) && jogo.erros === 0
      locutor(perfeito ? 'perfeito' : resultado === 'vitoria' ? 'venceu' : 'perdeu', resultado === 'vitoria' ? QUEDA_MS / 1000 - 0.6 : ANUNCIO.ko / 1000)
    }
    if (resultado === 'vitoria') {
      somNocaute()
      somQueda({ rivalMetal: jogo.ficha.inimigo === 9 })
      if (!campanha && jogo.indice + 1 === jogo.nivelJogador && jogo.nivelJogador < DUELOS.length) {
        const novoNivel = jogo.nivelJogador + 1
        jogo.subiu = novoNivel
        setNivelJogador(novoNivel)
        try { localStorage.setItem(CHAVE_NIVEL, String(novoNivel)) } catch { /* armazenamento indisponível */ }
      }
    }
    setQuadro(q => q + 1)
  }

  // vida do rival por round: ~85% dos golpes da sequência (a ficha ainda escala: encontro, modo fácil)
  function vidaRivalDoRound(jogo) {
    const golpes = jogo.notas.filter(n => !n.defesa).length
    const escala = jogo.ficha.vida / (DUELOS[jogo.ficha.etapa]?.vida || jogo.ficha.vida)
    const fase = faseDoChefe(jogo.ficha.inimigo, jogo.round) // cada fase do NULL aguenta mais
    return Math.max(DANO_BASE * 3, Math.round(golpes * DANO_BASE * FRACAO_GOLPES_ROUND * escala * (1 + 0.15 * (fase - 1))))
  }

  // cartão do round: (VS no 1º | K.O. de quem venceu) → ROUND N → 3, 2, 1 → FIGHT!
  // A música recomeça do zero e toca por baixo do cartão; ela entra no ponto em
  // que a primeira nota só aparece FOLGA_MUSICA depois do FIGHT!.
  function abrirAnuncio(jogo, round, vencedor) {
    jogo.audio.pause()
    const { ficha } = jogo
    const vs = round === 1 // o tutorial também tem VS + entrada (Isaias, 08/12/2026)
    const dur = (vs ? ANUNCIO.vs + ANUNCIO.entrada : 0) + (vencedor ? ANUNCIO.ko : 0) + ANUNCIO.titulo + 3 * ANUNCIO.conta + ANUNCIO.luta
    if (round > 1 || !jogo.notas.length) {
      jogo.notas = criarNotas(ficha, round, { folga: folgaNotas() })
      jogo.defesas = jogo.notas.filter(n => n.defesa)
      jogo.rajadas = jogo.notas.filter(n => n.rajada && n.passo === 0)
      jogo.fim = ficha.primeira + (ficha.compassosRound ?? ficha.compassos) * 8 * ficha.batida
    }
    const voo = Math.max(...jogo.notas.map(n => n.voo))
    const primeiraNoTopo = Math.min(...jogo.notas.map(n => n.hora - n.voo))
    // segundos de música que cabem embaixo do cartão (o K.O. fica em silêncio)
    const musicaNoCartao = (dur - (vencedor ? ANUNCIO.ko : 0)) / 1000
    const inicio = Math.max(0, primeiraNoTopo - FOLGA_MUSICA - musicaNoCartao)
    const espera = Math.max(0, musicaNoCartao - (primeiraNoTopo - FOLGA_MUSICA - inicio))
    if (vs) somAbertura({ rivalMetal: ficha.inimigo === 9 })
    falasDoAnuncio({ round, vencedor, vs, rounds: jogo.rounds }, 0)
    jogo.anuncio = { inicio: performance.now(), round, vencedor, vs, dur, musicaEm: performance.now() + ((vencedor ? ANUNCIO.ko : 0) / 1000 + espera) * 1000, tocando: false }
    jogo.tempo = inicio
    jogo.tempoAudio = inicio
    jogo.batidaAnterior = -1
    try { jogo.audio.currentTime = inicio * ficha.musica.velocidade } catch { /* sem seek: segue no relógio */ }
    jogo.seekAlvo = inicio
    // relógio local (quando o áudio não acompanha) volta junto: senão a tecla na virada do round
    // era julgada no tempo do round anterior e cobrava erro de nota que nem tinha chegado
    if (jogo.relogioLocal !== null) jogo.relogioLocal = performance.now() - inicio * 1000
    jogo.vida = jogo.vidaRound ?? jogo.vida
    jogo.inimigoMax = vidaRivalDoRound(jogo)
    jogo.inimigo = jogo.inimigoMax
    jogo.combo = 0
    jogo.poderAte = 0
    jogo.poderAtivo = null
    if (round > 1) { jogo.guia = []; jogo.espera = null } // tutorial: a explicação nota a nota é só no round 1
    jogo.reentradaAte = 0 // o relógio volta a zero: a trava da volta do poder do round anterior não vale mais
    jogo.hyperNota = null
    jogo.aviso = null
    jogo.ultimoToque = null
    jogo.inicioRound = { acertos: jogo.acertos, erros: jogo.erros }
    void voo
  }

  function fecharRound(jogo, vencedor) {
    anotarRound(jogo, vencedor)
    jogo.placar[vencedor]++
    // NULL_ENTITY: 3 fases seguidas, tem que vencer as 3; perdeu uma, perdeu a luta
    if (jogo.ficha.inimigo === CHEFE) {
      if (vencedor === 'rival' || jogo.round >= FASES_CHEFE) { encerrar(jogo, vencedor === 'rival' ? 'derrota' : 'vitoria'); return }
    } else if (jogo.placar[vencedor] >= VITORIAS_ROUND || jogo.round >= jogo.rounds) {
      encerrar(jogo, jogo.placar.jogador > jogo.placar.rival ? 'vitoria' : 'derrota')
      return
    }
    somNocaute()
    jogo.round++
    abrirAnuncio(jogo, jogo.round, vencedor)
    setQuadro(q => q + 1)
  }

  // vida zerou de algum lado: com rounds fecha o round, sem rounds acaba a luta
  function checarNocaute(jogo) {
    if (jogo.rounds === 1) {
      if (jogo.vida === 0) encerrar(jogo, 'derrota')
      else if (jogo.inimigo === 0) encerrar(jogo, 'vitoria')
      return jogo.vida === 0 || jogo.inimigo === 0
    }
    if (jogo.inimigo === 0) { fecharRound(jogo, 'jogador'); return true }
    if (jogo.vida === 0) { fecharRound(jogo, 'rival'); return true }
    return false
  }

  function iniciar(indice = nivel) {
    const ficha = campanha ? duelo : LISTA[indice]
    if (!ficha || (!campanha && indice >= nivelJogador && !(import.meta.env.DEV && window.__lpLivre))) return
    ligarSom()
    prepararLocutor()
    prepararVozes(String(KO_SLUGS[ficha.inimigo] || '').replace(/-\d$/, ''))
    const audio = tocarMusica(ficha.musica.url, ficha.musica.velocidade)
    audio.volume *= 0.76
    const inicio = performance.now()
    const notas = criarNotas(ficha, 1, { folga: folgaNotas() })
    const jogo = {
      audio, avancouEm: inicio, tempoAudio: 0, tempo: 0, batidaAnterior: -1, relogioLocal: null,
      notas, defesas: notas.filter(n => n.defesa), ficha, indice, nivelJogador, vida: Math.max(1, Math.min(vidaInicial, vidaMaxima)), inimigo: ficha.vida,
      guia: tutorial ? notas.slice(0, 4) : [], espera: null,
      ataque: null, danoJogador: -Infinity, danoRobo: -Infinity, cenaPoder: null,
      poderEscolhido: poder, poderAtivo: null, rajadas: notas.filter(n => n.rajada && n.passo === 0),
      acertos: 0, erros: 0, combo: 0, melhor: 0, resultado: null, aviso: null,
      carga: energiaInicial, comboPoder: 0, hyperNota: null, poderAte: 0, reentradaAte: 0, fim: ficha.fim,
    }
    jogo.rounds = ROUNDS // o tutorial também é melhor de 3; a explicação nota a nota só no round 1
    jogo.round = 1
    jogo.placar = { jogador: 0, rival: 0 }
    jogo.vidaRound = jogo.vida
    abrirAnuncio(jogo, 1, null)
    estado.current = jogo
    setNivel(indice)
    setPartida(jogo)
  }

  // só no dev: o robô de QA da luta lê o estado e escolhe o nível daqui
  useEffect(() => { if (import.meta.env.DEV) window.__lp = { estado, dimensao, iniciar, tempoAtual: () => estado.current && tempoAtual(estado.current) } })

  function sair() {
    if (campanha) { onSair?.(); return }
    pararMusica()
    estado.current = null
    setPartida(null)
    setNivel(nivelJogador - 1)
  }

  // dano de um erro "cheio" (defesa perdida), na escala de VIDA
  function danoErro(jogo) {
    const base = DUELOS[jogo.ficha.etapa ?? jogo.indice]
    const tolerancia = TOLERANCIA_ERROS[jogo.ficha.etapa ?? jogo.indice] ?? 0.25
    const facil = base?.dano ? jogo.ficha.dano / base.dano : 1 // batalha facilitada: metade
    return VIDA / Math.max(4, jogo.notas.filter(n => !n.extraPoder).length * tolerancia) * facil
  }

  function afobar(jogo, pista, tempo, chave = 'afobado', fator = DANO_AFOBADO) {
    jogo.erros++
    jogo.combo = 0
    jogo.comboPoder = 0
    const dano = Math.max(1, Math.round(danoErro(jogo) * fator * vidaMaxima / VIDA))
    jogo.vida = Math.max(0, jogo.vida - dano)
    jogo.danoJogador = tempo
    jogo.aviso = { chave, hora: tempo, pista, fase: 'vermelho', id: `afob-${tempo}`, efeito: 'dano', dano }
    somApanhou()
    somVoz('jogador', 'dor', 0.05)
  }

  function errar(jogo, nota, tempo, cedo = false) {
    if (nota.extraPoder) { nota.resolvida = true; nota.passou = true; return }
    registrar({ tipo: cedo ? 'cedo' : 'perdida', t: +tempo.toFixed(3), round: jogo.round, nota: notaCurta(nota), vida: jogo.vida })
    nota.resolvida = true
    nota.passou = !cedo
    jogo.erros++
    jogo.combo = 0
    jogo.comboPoder = 0
    jogo.aviso = {
      chave: cedo ? 'cedo' : nota.defesa ? 'apanhou' : 'perdeu_golpe',
      hora: tempo, pista: nota.pista, fase: 'vermelho', id: nota.id,
    }
    {
      // todo erro custa vida: defesa perdida = golpe cheio; ataque perdido = contra-ataque mais fraco
      const cheio = danoErro(jogo)
      const golpe = nota.rajada ? cheio * DANO_RAJADA : nota.defesa ? cheio : Math.max(1, cheio * DANO_ATAQUE_PERDIDO)
      const base = Math.round(golpe * vidaMaxima / VIDA)
      const protegido = jogo.poderAtivo === 'barreira' && tempo < jogo.poderAte
      const dano = protegido ? Math.ceil(base / 2) : base
      if (protegido && !cedo) jogo.aviso.chave = 'barreira_reduziu'
      jogo.vida = Math.max(0, jogo.vida - dano)
      jogo.danoJogador = tempo
      Object.assign(jogo.aviso, { efeito: 'dano', dano, energizado: protegido })
      somApanhou()
      somVoz('rival', 'golpe')
      somVoz('jogador', 'dor', 0.05)
    }
  }

  function retomarRelogio(jogo, agora) {
    jogo.avancouEm = agora
    // o pulo de round não pegou no áudio (faixa ainda em streaming): segue no relógio
    if (jogo.seekAlvo != null && jogo.relogioLocal === null && Math.abs(jogo.audio.currentTime / jogo.ficha.musica.velocidade - jogo.seekAlvo) > 0.3) {
      jogo.relogioLocal = agora - jogo.tempo * 1000
    }
    jogo.seekAlvo = null
    if (jogo.relogioLocal !== null) jogo.relogioLocal = agora - jogo.tempo * 1000
    else jogo.audio.play().catch(() => {
      if (estado.current === jogo && !jogo.resultado) {
        jogo.relogioLocal = performance.now() - jogo.tempo * 1000
      }
    })
  }

  useEffect(() => {
    if (!partida) return
    let raf
    function atualizar(agora) {
      if (estado.current !== partida || partida.resultado) return
      const { audio, cenaPoder, ficha } = partida
      if (partida.anuncio) {
        const an = partida.anuncio
        if (!an.tocando && agora >= an.musicaEm) { an.tocando = true; retomarRelogio(partida, agora) }
        if (agora >= an.inicio + an.dur) {
          // a música podia estar marcada pra depois do FIGHT! (1ª nota muito cedo): liga agora
          if (!an.tocando) { an.tocando = true; retomarRelogio(partida, agora) }
          partida.anuncio = null
        }
        else if (!an.tocando) {
          setQuadro(q => q + 1)
          raf = requestAnimationFrame(atualizar)
          return
        }
      }
      if (cenaPoder) {
        if (agora < cenaPoder.fim) {
          raf = requestAnimationFrame(atualizar)
          return
        }
        partida.cenaPoder = null
        retomarRelogio(partida, agora)
      }
      if (partida.espera || partida.escolhendo) {
        raf = requestAnimationFrame(atualizar)
        return
      }
      if (partida.relogioLocal === null) {
        const tempo = audio.currentTime / ficha.musica.velocidade
        if (tempo > partida.tempoAudio) {
          partida.tempoAudio = tempo
          partida.avancouEm = agora
        }
        if (audio.error || audio.ended || agora - partida.avancouEm > 2200) {
          partida.relogioLocal = agora - partida.tempoAudio * 1000
          pararMusica()
        }
      }
      partida.tempo = partida.relogioLocal === null ? partida.tempoAudio : (agora - partida.relogioLocal) / 1000
      if (partida.relogioLocal !== null) {
        const batida = Math.floor((partida.tempo - ficha.primeira) / ficha.batida)
        if (batida >= 0 && batida !== partida.batidaAnterior) {
          partida.batidaAnterior = batida
          somBatida(batida)
        }
      }
      const guia = partida.guia.find(n => !n.resolvida)
      if (guia && partida.tempo >= guia.hora) {
        partida.espera = guia
        partida.tempo = guia.hora
        audio.pause()
        setQuadro(q => q + 1)
        raf = requestAnimationFrame(atualizar)
        return
      }
      const rajada = partida.rajadas.find(n => !n.anunciada && partida.tempo >= n.hora - 0.8 && partida.tempo < n.hora)
      if (rajada) {
        rajada.anunciada = true
        somPoder()
      }
      for (const nota of partida.notas) {
        if (nota.resolvida || partida.tempo <= nota.hora + limiteAtrasado(dimensao.current, nota.voo)) continue
        errar(partida, nota, partida.tempo)
        if (partida.vida === 0) break
      }
      if (partida.rounds > 1) {
        if (checarNocaute(partida)) { raf = requestAnimationFrame(atualizar); return }
        // acabou o trecho do round sem nocaute: decide na vida que sobrou
        const fimRound = partida.fim + limiteAtrasado(dimensao.current, partida.ficha.voo) + 0.1
        const restam = partida.notas.some(n => !n.resolvida)
        if (!restam || partida.tempo >= fimRound) {
          fecharRound(partida, partida.vida / partida.vidaRound >= partida.inimigo / partida.inimigoMax ? 'jogador' : 'rival')
          if (partida.resultado) return
          raf = requestAnimationFrame(atualizar)
          return
        }
      } else if (partida.vida === 0 || partida.notas.every(nota => nota.resolvida) || partida.tempo >= partida.fim) {
        encerrar(partida, partida.vida === 0 ? 'derrota' : 'tempo')
        return
      }
      setQuadro(q => q + 1)
      raf = requestAnimationFrame(atualizar)
    }
    raf = requestAnimationFrame(atualizar)
    return () => cancelAnimationFrame(raf)
  }, [partida])

  function tempoAtual(jogo) {
    return jogo.relogioLocal === null
      ? jogo.audio.currentTime / jogo.ficha.musica.velocidade
      : (performance.now() - jogo.relogioLocal) / 1000
  }

  // Espaço (ou o botão PODER): com a Barreira liberada, a luta congela e
  // pergunta qual poder soltar; sem ela, solta o Impulso direto.
  function pedirPoder() {
    const jogo = estado.current
    if (!jogo || jogo.resultado || jogo.cenaPoder || jogo.espera || jogo.escolhendo || jogo.anuncio || jogo.carga < CARGA_MAX) return
    if (!barreiraLiberada) { acionarPoder(); return }
    jogo.tempo = tempoAtual(jogo)
    jogo.escolhendo = true
    jogo.audio.pause()
    setQuadro(q => q + 1)
  }

  function soltarPoder(tipo) {
    const jogo = estado.current
    if (!jogo) return
    if (jogo.escolhendo) {
      jogo.escolhendo = false
      if (jogo.relogioLocal !== null) jogo.relogioLocal = performance.now() - jogo.tempo * 1000
    }
    escolherPoder(tipo)
    acionarPoder()
  }

  function cancelarPoder() {
    const jogo = estado.current
    if (!jogo?.escolhendo) return
    jogo.escolhendo = false
    retomarRelogio(jogo, performance.now())
    setQuadro(q => q + 1)
  }

  function acionarPoder() {
    const jogo = estado.current
    if (!jogo || jogo.resultado || jogo.cenaPoder || jogo.espera || jogo.carga < CARGA_MAX) return
    const tempo = tempoAtual(jogo)
    for (const nota of jogo.notas) if (nota.extraPoder && !nota.resolvida) errar(jogo, nota, tempo)
    const reentrada = reabrirPista(jogo.notas, tempo, jogo.ficha.batida)
    if (!reentrada) return
    jogo.carga = 0
    jogo.comboPoder = 0
    jogo.hyperNota = null
    jogo.aviso = null
    jogo.tempo = tempo
    jogo.reentradaAte = reentrada.entrada
    jogo.fim += reentrada.atraso
    jogo.poderAtivo = jogo.poderEscolhido
    jogo.poderAte = reentrada.primeira + BATIDAS_PODER * jogo.ficha.batida
    adicionarChuva(jogo, reentrada.primeira, tempo, dimensao.current)
    jogo.cenaPoder = { fim: performance.now() + CORTE_PODER_MS }
    jogo.audio.pause()
    somSuperSolta(1)
    setQuadro(q => q + 1)
  }

  // Quanto o toque esperou na fila do navegador antes do código rodar (celular
  // ocupado desenhando a luta): o acerto é julgado na hora do dedo, não na do código.
  const esperaDoToque = e => {
    const ms = typeof e?.timeStamp === 'number' && e.timeStamp > 0 ? performance.now() - e.timeStamp : 0
    return ms > 0 && ms < ESPERA_TOQUE_MAX_MS ? ms / 1000 : 0
  }

  function tocar(pista, espera = 0) {
    const jogo = estado.current
    // admin: anota toda tecla que não virou acerto, com as notas que estavam na pista
    // (aparece no cartão do fim: é o que o Isaias manda print quando "a nota falhou")
    if (diag && jogo) {
      const antes = jogo.acertos
      const t0 = jogo.anuncio ? null : tempoAtual(jogo)
      const perto = t0 == null ? [] : jogo.notas.filter(n => !n.resolvida && n.pista === pista && Math.abs(n.hora - t0) < 0.6).map(n => `${n.rajada ? 'R' : ''}${Math.round((t0 - n.hora) * 1000)}`)
      tocarDeVerdade(pista, espera)
      if (jogo.acertos === antes) (jogo.diag ||= []).push(`R${jogo.round} ${jogo.ficha.teclas[pista]} t${t0 == null ? '-' : t0.toFixed(2)} ${jogo.anuncio ? 'anuncio' : jogo.cenaPoder ? 'poder' : jogo.escolhendo ? 'escolhendo' : t0 < jogo.reentradaAte ? 'reentrada' : jogo.aviso?.chave || 'nada'} [${perto.join(' ') || 'sem nota'}]`)
      return
    }
    if (REGISTRO && jogo) {
      const antes = { a: jogo.acertos, e: jogo.erros, v: jogo.vida }
      const t0 = jogo.anuncio ? null : tempoAtual(jogo)
      const perto = t0 == null ? [] : jogo.notas.filter(n => !n.resolvida && Math.abs(n.hora - t0) < 0.6).map(n => ({ ...notaCurta(n), dt: +(n.hora - t0).toFixed(3) }))
      tocarDeVerdade(pista, espera)
      const res = jogo.acertos > antes.a ? 'acerto' : jogo.erros > antes.e ? 'erro' : 'ignorado'
      registrar({ tipo: 'tecla', pista, t: t0 == null ? null : +t0.toFixed(3), round: jogo.round, res, aviso: jogo.aviso?.chave, vida: jogo.vida, estado: jogo.anuncio ? 'anuncio' : jogo.cenaPoder ? 'cenaPoder' : jogo.escolhendo ? 'escolhendo' : jogo.espera ? 'espera' : t0 < jogo.reentradaAte ? 'reentrada' : 'luta', perto })
      return
    }
    tocarDeVerdade(pista, espera)
  }

  function tocarDeVerdade(pista, espera = 0) {
    const jogo = estado.current
    if (!jogo || jogo.resultado || jogo.cenaPoder || jogo.escolhendo || jogo.anuncio) return
    const tempo = jogo.espera ? jogo.tempo : tempoAtual(jogo) - espera
    if (jogo.espera && pista !== jogo.espera.pista) return
    if (tempo < jogo.reentradaAte) return
    // Prioriza a nota obrigatória e depois a mais antiga dentro da janela.
    const nota = jogo.notas.filter(n => !n.resolvida && n.pista === pista && notaNoTempo(n.hora - tempo, limiteAdiantado(n.voo, dimensao.current), limiteAtrasado(dimensao.current, n.voo))).sort((x, y) => Number(!!x.extraPoder) - Number(!!y.extraPoder) || x.hora - y.hora)[0]
    // duas teclas juntas só valem em acorde (notas que chegam juntas); fora disso é punição
    const ultimo = jogo.ultimoToque
    const toqueExtra = !nota && pertoDeExtra(jogo, pista, tempo)
    jogo.ultimoToque = { pista, tempo, hora: nota?.hora, extraPoder: nota?.extraPoder || toqueExtra }
    // vale se as duas teclas acharam nota e elas chegam juntas (acorde marcado ou coincidência)
    const juntasValem = nota && ultimo?.hora != null && Math.abs(nota.hora - ultimo.hora) < NOTAS_JUNTAS
    // tecla a mais fora de acorde: dano pequeno a cada uma, mas a tecla segue valendo (nunca trava)
    if (ultimo && ultimo.pista !== pista && Math.abs(tempo - ultimo.tempo) < JANELA_JUNTAS
      && !jogo.ultimoToque.extraPoder && !ultimo.extraPoder && !juntasValem && !jogo.guia.some(n => !n.resolvida)
      // acorde chegando nas duas pistas: apertar as duas juntas (mesmo cedo) nunca é afobado
      && !jogo.notas.some(n => !n.resolvida && n.acorde && (n.pista === pista || n.pista === ultimo.pista) && Math.abs(n.hora - tempo) < 0.5)) {
      afobar(jogo, pista, tempo, 'juntas', DANO_JUNTAS)
      if (checarNocaute(jogo)) return
    }
    if (!nota) {
      if (jogo.guia.some(n => !n.resolvida)) return
      if (toqueExtra) return
      // martelar: toque solto não pune, mas 3+ toques vazios em 0,6 s é afobado
      // toque adiantado de uma nota que já vem chegando na pista não é martelar
      const chegando = jogo.notas.some(n => !n.resolvida && n.pista === pista && n.hora > tempo && n.hora - tempo < ADIANTADO_SEM_MARTELO)
      jogo.vazios = (jogo.vazios || []).filter(h => tempo - h < MARTELO_JANELA)
      if (!chegando) jogo.vazios.push(tempo)
      if (jogo.vazios.length >= MARTELO_TOQUES) {
        jogo.vazios = []
        afobar(jogo, pista, tempo)
        if (!checarNocaute(jogo)) setQuadro(q => q + 1)
        return
      }
      const ultimasDaPista = jogo.notas.filter(n => n.pista === pista)
      if (ultimasDaPista.some(n => n.passou && tempo - n.hora <= ALERTA)) return
      const perdida = ultimasDaPista.find(n => !n.resolvida)
      // apertar antes da nota chegar não pune: só não conta
      if (!perdida || tempo < perdida.hora) return
      errar(jogo, perdida, tempo)
      if (!checarNocaute(jogo)) setQuadro(q => q + 1)
      return
    }
    nota.resolvida = true
    if (nota.extraPoder) nota.acertada = true
    if (jogo.espera) {
      jogo.espera = null
      retomarRelogio(jogo, performance.now())
    }
    jogo.acertos++
    jogo.combo++
    jogo.melhor = Math.max(jogo.melhor, jogo.combo)
    const fase = faseDaNota(nota.hora - tempo, limiteAdiantado(nota.voo, dimensao.current), limiteAtrasado(dimensao.current, nota.voo))
    const poderAtivo = nota.extraPoder || (tempo < jogo.poderAte && nota.hora < jogo.poderAte)
    if (poderAtivo) {
      jogo.comboPoder++
      if (jogo.comboPoder === HYPER && jogo.hyperNota === null) {
        jogo.hyperNota = nota.id
        const inicioBonus = jogo.poderAte
        jogo.poderAte += BATIDAS_HYPER * jogo.ficha.batida
        adicionarChuva(jogo, inicioBonus, tempo, dimensao.current)
        somSuperSolta(0.75)
      }
    } else jogo.carga = Math.min(CARGA_MAX, jogo.carga + (fase === 'verde' ? 15 : 10))
    jogo.aviso = { chave: nota.defesa ? 'defendeu' : nota.tipo === 'chute' ? 'chutou' : 'golpe', hora: tempo, pista, fase, id: nota.id, tipo: nota.tipo,
      y: posicaoDaNota(nota.hora - tempo, nota.voo), efeito: nota.defesa ? 'defesa' : nota.tipo }
    if (nota.defesa) {
      nota.bloqueada = true
      somBloqueio(true)
      somVoz('rival', 'golpe')
    }
    else {
      const tipo = nota.tipo === 'soco' && jogo.combo % 2 === 0 ? 'cruzado' : nota.tipo
      const energizado = poderAtivo && jogo.poderAtivo === 'impulso'
      const dano = DANO_BASE * (nota.extraPoder ? multiplicadorExtra(jogo) : energizado ? 2 : 1)
      if (energizado) jogo.aviso.chave = nota.extraPoder ? 'impulso_bonus' : 'impulso_golpe'
      jogo.ataque = { tipo, hora: tempo, energizado }
      jogo.danoRobo = tempo + (energizado ? 0.15 : 0.035)
      jogo.inimigo = Math.max(0, jogo.inimigo - dano)
      Object.assign(jogo.aviso, { efeito: tipo, dano, energizado })
      somGolpe(nota.tipo)
      somVoz('jogador', 'golpe')
      somVoz('rival', 'dor', 0.06)
    }
    if (!checarNocaute(jogo)) setQuadro(q => q + 1)
  }

  useEffect(() => {
    if (!partida) return
    function tecla(e) {
      registrar({ tipo: 'keydown', key: e.key, repeat: e.repeat, alvo: e.target?.tagName, escolhendo: !!estado.current?.escolhendo, resultado: estado.current?.resultado || null })
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.matches?.('select')) return
      const tecla = e.key.toUpperCase()
      // Espaço pede o poder (abre a escolha); U solta o Impulso, I a Barreira
      if (e.key === ' ' || tecla === 'P') {
        e.preventDefault()
        pedirPoder()
        return
      }
      if (tecla === 'U' || (tecla === 'I' && barreiraLiberada)) {
        e.preventDefault()
        if ((estado.current?.carga ?? 0) >= CARGA_MAX) soltarPoder(tecla === 'U' ? 'impulso' : 'barreira')
        return
      }
      if (estado.current?.escolhendo) {
        if (e.key === 'Escape') { e.preventDefault(); cancelarPoder() }
        return
      }
      const pista = partida.ficha.teclas.indexOf(tecla)
      if (pista < 0) { if (diag && estado.current && /^[a-z]$/i.test(e.key)) (estado.current.diag ||= []).push(`tecla fora: ${e.key} (${e.code})`); return }
      e.preventDefault()
      tocar(pista, esperaDoToque(e))
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [partida, barreiraLiberada])

  function escolherPoder(valor) {
    setPoder(valor)
    if (estado.current) estado.current.poderEscolhido = valor
  }

  function navegarGamepad(botao) {
    const jogo = estado.current
    if (jogo && !jogo.resultado) {
      const pista = BOTOES_PISTAS[jogo.ficha.pistas].indexOf(botao)
      if (pista >= 0) tocar(pista)
      if (jogo.escolhendo) {
        if (botao === 4 || botao === 14) soltarPoder('impulso')
        else if (botao === 5 || botao === 15) soltarPoder('barreira')
        else if (botao === 1) cancelarPoder()
        return
      }
      if (botao === 4 || botao === 5) pedirPoder()
      if (botao === 9) sair()
      if ((botao === 14 || botao === 15) && barreiraLiberada && tempoAtual(jogo) >= jogo.poderAte) {
        escolherPoder(poder === 'impulso' ? 'barreira' : 'impulso')
      }
      return
    }
    if (!raiz.current) return
    const painel = raiz.current.querySelector(jogo ? '.lp-resultado__cartao' : '.lp-menu')
    if (!painel) return
    const acoes = [...painel.querySelectorAll('button:not([disabled])')]
    if (jogo && !campanha) acoes.push(raiz.current.querySelector('.lp-voltar'))
    if (!jogo) acoes.unshift(raiz.current.querySelector('.lp-som'))
    const foco = document.activeElement
    const atual = acoes.indexOf(foco)
    if (botao === 0) {
      const acao = acoes[atual] || painel.querySelector('.lp-primario')
      acao?.click()
    }
    if ((botao === 1 || botao === 9) && jogo && !campanha) sair()
    if (botao >= 12 && botao <= 15) {
      const passo = botao === 12 || botao === 14 ? -1 : 1
      const indice = atual < 0 ? acoes.indexOf(painel.querySelector('.lp-primario')) : atual + passo
      acoes[(indice + acoes.length) % acoes.length]?.focus({ preventScroll: true })
    }
  }

  const gamepad = useGamepadPistas(navegarGamepad)
  const rotulos = gamepad ? BOTOES_PISTAS[duelo.pistas].map(i => ROTULOS_PISTAS[gamepad][i]) : duelo.teclas

  const resultado = partida?.resultado
  const aviso = resultado !== 'vitoria' && partida?.aviso && partida.tempo - partida.aviso.hora < 0.44 ? partida.aviso : null
  const poderAtivo = Boolean(partida && !resultado && partida.tempo < partida.poderAte)
  const comboPoder = partida?.comboPoder ?? 0
  const metaPoder = MARCOS_PODER.find(meta => comboPoder < meta)
  const marcoPoder = MARCOS_PODER.includes(comboPoder)
  const carga = poderAtivo ? Math.min(CARGA_MAX, CARGA_MAX * (partida.poderAte - partida.tempo) / (BATIDAS_PODER * duelo.batida)) : partida?.carga
  const cenaPoder = partida?.cenaPoder
  const cargaRobo = partida ? cargaInimiga(partida.rajadas, partida.tempo, duelo) : 0
  const rajadaAtiva = partida?.rajadas.some(n => partida.tempo >= n.hora - 0.8 && partida.tempo <= n.hora + duelo.batida + TOLERANCIA)
  const poderPronto = !partida?.espera && !resultado && carga === CARGA_MAX && !poderAtivo && partida?.notas.some(n => !n.resolvida)
  // som: botãozinho de ícone no rodapé, ao lado do SAIR (dá pra tocar no meio da luta)
  const botaoSom = (
    <button type="button" className="lp-secundario lp-som" aria-pressed={!mudo} aria-label={texto(mudo ? 'ligar_som' : 'mutar')} title={texto(mudo ? 'ligar_som' : 'mutar')} onClick={() => setMudo(alternarMudo())}>
      <img src={mudo ? mudoIcone : somIcone} alt="" />
    </button>
  )

  return (
    <main className="lp-page" data-apresentacao={(!resultado && quemEntra(partida?.anuncio)) || undefined} data-ko={resultado === 'vitoria' || undefined} ref={raiz} data-gamepad={gamepad || undefined} style={{ '--lp-arena': `url("${arenaDe(duelo.inimigo)}")` }}>
      {!partida ? (
        <section className="lp-menu">
          <img className="lp-menu__logo" src={logoDoJogo(locale)} alt={t('games.ldi.titulo')} />
          <div className="lp-legenda">{Object.entries(ICONES).map(([tipo, icone]) => <span key={tipo}><img src={icone} alt="" />{texto(tipo)}</span>)}</div>
          <div className="lp-selecao lp-etapa" data-velocidade={duelo.velocidade}>
            <Oponente id={duelo.inimigo} />
            <div>
              <p className="lp-etapa__numero">{campanha ? texto('titulo') : t('games.ldi.pistas.duelo_etapa', { n: nivel + 1, total: LISTA.length })}</p>
              <h2>{adversario}</h2>
              <p className="lp-nivel-atual">{duelo.pistas} {texto('pistas')} · {texto(duelo.velocidade)}</p>
            </div>
          </div>
          <button type="button" className="lp-primario" onClick={() => iniciar()}>{texto('lutar')}</button>
          {!campanha && (
            <nav className="lp-lista" aria-label={texto('batalhas')}>
              <p className="lp-lista__titulo">{texto('batalhas')}</p>
              <ol>
                {LISTA.map((d, i) => {
                  const livre = i < nivelJogador || (import.meta.env.DEV && window.__lpLivre)
                  const rec = recordes[`n${i}`]
                  return (
                    <li key={i}>
                      <button type="button" className="lp-lista__item" disabled={!livre} aria-current={i === nivel || undefined} onClick={() => setNivel(i)}>
                        <span className="lp-lista__num">{i + 1}</span>
                        <span className="lp-lista__nome">{livre ? t(`games.ldi.batalha.inimigos.${d.inimigo}.nome`) : texto('bloqueada')}</span>
                        <span className="lp-lista__estrelas">{[1, 2, 3].map(k => <img key={k} src={k <= (rec?.estrelas || 0) ? medalhaAcesa : medalhaApagada} alt="" />)}</span>
                        <small>{rec ? `${Math.round(rec.precisao * 100)}%` : ''}</small>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>
          )}
          {(admin || LISTA === LISTA_ADMIN) && <PainelVozes inimigo={duelo.inimigo} />}
          <div className="lp-rodape">
            {campanha && <button type="button" className="lp-secundario" onClick={sair}>{t('games.ldi.batalha.sair')}</button>}
            {botaoSom}
          </div>
        </section>
      ) : (
        <>
          <div className="lp-placar lp-placar--luta">
            <div className="lp-lado">
              <span key={`j${partida.danoJogador}`} className="lp-retrato lp-retrato--jogador" data-aura={poderAtivo || Boolean(cenaPoder) || undefined} data-dano={partida.tempo - partida.danoJogador < 0.4 || undefined} aria-hidden="true"><span style={{ backgroundImage: `url("${retratoJogador}")` }} /></span>
              <div className="lp-lado__info">
                <span className="lp-nome">{texto('voce')}</span>
                <Barra texto={texto('voce')} vida={partida.vida} total={vidaMaxima} />
                {partida.rounds > 1 && <Medalhas ganhos={partida.placar.jogador} precisa={VITORIAS_ROUND} />}
              </div>
            </div>
            {partida.rounds > 1 && <span className="lp-round-atual"><small>{texto('round')}</small><b>{partida.round}</b></span>}
            <div className="lp-lado lp-lado--rival">
              <div className="lp-lado__info">
                <span className="lp-nome" data-longo={String(adversario).length > 10 || undefined}>{adversario}</span>
                <Barra texto={adversario} vida={partida.inimigo} total={partida.inimigoMax} inimigo />
                {partida.rounds > 1 && <Medalhas ganhos={partida.placar.rival} precisa={VITORIAS_ROUND} />}
              </div>
              <span key={`r${partida.danoRobo}`} className="lp-retrato lp-retrato--rival" data-aura={rajadaAtiva || undefined} data-dano={(partida.tempo >= partida.danoRobo && partida.tempo - partida.danoRobo < 0.4) || undefined} aria-hidden="true"><span><Oponente id={duelo.inimigo} fase={faseDoChefe(duelo.inimigo, partida.round)} /></span></span>
            </div>
          </div>
          <div className="lp-rajada" data-rajada={rajadaAtiva} hidden={!duelo.rajadas.length}
            role="progressbar" aria-label={texto('carga_rival')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cargaRobo)}
            style={{ '--lp-carga': Math.max(0, Math.min(1, cargaRobo / 100)) }}>
            <span className="lp-rajada__cheia" />
            <span className="lp-rajada__moldura" />
            <small aria-live="polite">{texto(rajadaAtiva ? 'rajada_alerta' : 'carga_rival')}</small>
          </div>
          <div data-poder={poderAtivo} data-corte={Boolean(cenaPoder)} className={`lp-ringue lp-ringue--treino${aviso?.chave === 'apanhou' ? ' lp-ringue--dano' : ''}`}>
            <div className="lp-feedback" data-efeito={aviso?.chave}>
              {partida.espera ? t('games.ldi.batalha.ritmo.tutorial.agora') : aviso ? texto(aviso.chave) : rajadaAtiva ? texto('rajada_alerta') : partida.tempo < duelo.primeira && !notaNoTempo(duelo.primeira - partida.tempo, limiteAdiantado(duelo.voo, dimensao.current), limiteAtrasado(dimensao.current, duelo.voo)) ? texto('prepare') : ''}
            </div>
            <Lutadores partida={partida} />
            {!resultado && aviso?.efeito && <Impacto key={aviso.id} aviso={aviso} />}
            {poderAtivo && !cenaPoder && (
              <div className="lp-meta-combo" data-hyper={comboPoder >= HYPER}>
                <span>{metaPoder
                  ? t('games.ldi.pistas.meta_combo', { n: metaPoder })
                  : t('games.ldi.pistas.combo_poder', { n: comboPoder })}</span>
                {metaPoder && <b>{comboPoder}/{metaPoder}</b>}
                {marcoPoder && (
                  <strong key={comboPoder} className="lp-marco-combo" role="status">
                    <Cartela tipo={comboPoder === HYPER ? 'hyper' : 'hit'} />
                    {comboPoder < HYPER && <span>×{comboPoder}</span>}
                    {comboPoder === HYPER && partida.hyperNota === partida.aviso?.id && <small>{texto('hyper_bonus')}</small>}
                  </strong>
                )}
              </div>
            )}
            {!resultado && partida.combo > 0 && !cenaPoder && (
              <div className="lp-combo" key={partida.combo}>
                <Cartela tipo="hit" />
                <b>×{partida.combo}</b>
              </div>
            )}
            {cenaPoder && (
              <div className="lp-corte-poder" role="status">
                <div>
                  <Cartela tipo="super" />
                  <strong>{texto(partida.poderAtivo)}</strong>
                  <small>{texto(partida.poderAtivo === 'barreira' ? 'barreira_ativa' : 'poder_ativo')}</small>
                </div>
                <Faiscas tipo="poder" />
              </div>
            )}
            <div className="lp-trilhos" style={{
              '--lp-botao': `url("${botao}")`,
              '--lp-pistas': duelo.pistas,
              '--lp-diametro-nota': `${DIAMETRO_NOTA}px`,
              '--lp-alvo-inicio': `${CENTRO_ALVO - MEIA_FAIXA}%`,
              '--lp-alvo-altura': `${2 * MEIA_FAIXA}%`,
            }}>
              {duelo.teclas.map((tecla, pista) => {
                const notas = resultado || cenaPoder ? [] : partida.notas.filter(n => n.pista === pista && !n.resolvida && n.hora - partida.tempo <= n.voo)
                const fase = (notas[0] && faseDaNota(notas[0].hora - partida.tempo, limiteAdiantado(notas[0].voo, dimensao.current), limiteAtrasado(dimensao.current, notas[0].voo))) || (aviso?.pista === pista ? aviso.fase : undefined)
                return (
                  <button type="button" key={tecla} className="lp-pista" aria-label={`${texto('pista')} ${pista + 1} (${rotulos[pista]})`} disabled={Boolean(resultado || cenaPoder)}
                    data-fase={fase}
                    onPointerDown={e => { if (e.button === 0) { e.preventDefault(); tocar(pista, esperaDoToque(e)) } }}
                    onClick={e => { if (e.detail === 0) tocar(pista) }}>
                    <span className="lp-curso" ref={pista === 0 ? curso : undefined} aria-hidden="true">
                      <span className="lp-alvo" />
                      {aviso?.pista === pista && aviso.efeito && (
                        <Faiscas key={aviso.id} tipo={aviso.efeito} y={aviso.y} icone={ICONES[aviso.tipo]} arte={aviso.fase === 'vermelho' ? null : aviso.tipo === 'defesa' ? vfxDefesa : aviso.fase === 'verde' ? vfxPerfeito : vfxAcerto} />
                      )}
                      {notas.map(n => (
                        <span key={n.id} className={`lp-nota lp-nota--${n.tipo}${n.acorde ? ' lp-nota--acorde' : ''}${n.rajada ? ' lp-nota--rajada' : ''}${n.extraPoder ? ' lp-nota--poder' : ''}${notaNoTempo(n.hora - partida.tempo, limiteAdiantado(n.voo, dimensao.current), limiteAtrasado(dimensao.current, n.voo)) ? ' lp-nota--valida' : ''}`}
                          data-extra-poder={n.extraPoder || undefined} style={{ '--lp-y': `${posicaoDaNota(n.hora - partida.tempo, n.voo)}%` }}>
                          <img src={ICONES[n.tipo]} alt="" />
                        </span>
                      ))}
                    </span>
                    {aviso?.pista === pista && aviso.fase === 'vermelho' && <span key={`erro-${aviso.id}-${aviso.hora}`} className="lp-erro-flash" aria-hidden="true"><img src={vfxErro} alt="" /></span>}
                    <span className="lp-tecla" aria-hidden="true"><span className="lp-arcade"><b>{rotulos[pista]}</b><span>{pista + 1}</span></span></span>
                  </button>
                )
              })}
              {poderPronto && (
                <button type="button" className="lp-acionar" onClick={pedirPoder} aria-keyshortcuts="Space"
                  aria-label={texto('poder_acionar')} hidden={Boolean(partida.escolhendo)}>
                  <span aria-hidden="true">⚡</span> {texto('poder')} <kbd aria-hidden="true">{gamepad === 'ps' ? 'L1 / R1' : gamepad ? 'LB / RB' : texto('tecla_espaco')}</kbd>
                </button>
              )}
            </div>
            {partida.escolhendo && !resultado && (
              <section className="lp-escolha-poder" role="dialog" aria-label={texto('escolher_poder')}>
                <h2>{texto('escolher_poder')}</h2>
                <div>
                  {['impulso', 'barreira'].map(tipo => (
                    <button type="button" key={tipo} className={`lp-cartao-poder lp-cartao-poder--${tipo}`} onClick={() => soltarPoder(tipo)}>
                      <span className="lp-cartao-poder__icone" aria-hidden="true" />
                      <strong>{texto(tipo)}</strong>
                      <small>{texto(`${tipo}_desc`)}</small>
                      <kbd>{gamepad === 'ps' ? (tipo === 'impulso' ? 'L1' : 'R1') : gamepad ? (tipo === 'impulso' ? 'LB' : 'RB') : tipo === 'impulso' ? 'U' : 'I'}</kbd>
                    </button>
                  ))}
                </div>
              </section>
            )}
            {partida.anuncio && !resultado && <Anuncio anuncio={partida.anuncio} rounds={partida.rounds} texto={texto} onPular={() => {
              if (!partida.anuncio) return
              // pula o que falta do VS + entrada de uma vez
              const resta = ANUNCIO.vs + ANUNCIO.entrada - (performance.now() - partida.anuncio.inicio)
              if (resta <= 0) return
              pararAbertura()
              falasDoAnuncio({ ...partida.anuncio, rounds: partida.rounds }, ANUNCIO.vs + ANUNCIO.entrada)
              partida.anuncio.inicio -= resta
              partida.anuncio.musicaEm -= resta
              setQuadro(q => q + 1)
            }} apresentacao={(
              <div className="lp-vs">
                <div className="lp-vs__lado lp-vs__lado--jogador">
                  <span className="lp-retrato lp-retrato--jogador"><span style={{ backgroundImage: `url("${retratoJogador}")` }} /></span>
                  <b className="lp-nome">{texto('voce')}</b>
                </div>
                <img className="lp-vs__selo" src={seloVs} alt="VS" />
                <div className="lp-vs__lado lp-vs__lado--rival">
                  <span className="lp-retrato lp-retrato--rival"><span><Oponente id={duelo.inimigo} /></span></span>
                  <b className="lp-nome" data-longo={String(adversario).length > 10 || undefined}>{adversario}</b>
                </div>
              </div>
            )} />}
            {resultado && partida.koFinalAte && performance.now() < partida.koFinalAte && (
              <PlacaKo vitoria={resultado === 'vitoria'} legenda={texto('nocaute')} />
            )}
            {resultado && (!partida.koFinalAte || performance.now() >= partida.koFinalAte) && (
              <section className="lp-resultado" aria-live="polite">
                <div className="lp-resultado__cartao" data-resultado={resultado}>
                  <img className="lp-resultado__titulo" src={{ vitoria: fimVitoria, derrota: fimDerrota, tempo: fimTempo }[resultado] || fimTempo} alt={texto(resultado)} />
                  {partida.avaliacao && (
                    <div className="lp-estrelas" aria-label={`${partida.avaliacao.estrelas}/3`}>
                      {[1, 2, 3].map(i => <img key={i} src={i <= partida.avaliacao.estrelas ? medalhaAcesa : medalhaApagada} alt="" style={{ animationDelay: `${0.3 + i * 0.25}s` }} />)}
                      <p>{texto('precisao')} {Math.round(partida.avaliacao.precisao * 100)}%{partida.avaliacao.novo ? ` · ${texto('novo_recorde')}` : partida.avaliacao.recorde ? ` · ${texto('recorde')} ${Math.round(partida.avaliacao.recorde.precisao * 100)}%` : ''}</p>
                    </div>
                  )}
                  {partida.rounds > 1 && <p className="lp-resultado__rounds">{texto('round')}s {partida.placar.jogador} × {partida.placar.rival}</p>}
                  {partida.relatorio?.length > 0 && (
                    <table className="lp-relatorio">
                      <tbody>
                        {partida.relatorio.map(r => (
                          <tr key={r.round} data-vencedor={r.vencedor}>
                            <th>R{r.round}</th>
                            <td>{r.vencedor === 'jogador' ? texto('round_ganho') : texto('round_perdido')}</td>
                            <td>{r.acertos}/{r.notas}</td>
                            <td>{r.erros} {texto('erros').toLowerCase()}</td>
                            <td>{r.vida}% HP</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {diag && (
                    <details className="lp-resultado__diag">
                      <summary>Teclas que não acertaram: {partida.diag?.length || 0}</summary>
                      <small>ms = quanto depois (+) ou antes (−) da hora da nota; R = nota do combo</small>
                      <ol>{(partida.diag || []).slice(-40).map((d, i) => <li key={i}>{d}</li>)}</ol>
                    </details>
                  )}
                  <dl className="lp-resultado__numeros">
                    <div><dt>{texto('acertos')}</dt><dd>{partida.acertos}</dd></div>
                    <div><dt>{texto('erros')}</dt><dd>{partida.erros}</dd></div>
                    <div><dt>{texto('melhor_combo')}</dt><dd>×{partida.melhor}</dd></div>
                  </dl>
                  {partida.subiu && <p className="lp-subiu">{t('games.ldi.pistas.nivel_subiu', { n: partida.subiu })}{partida.subiu === 2 ? ` · ${texto('barreira_liberada')}` : ''}</p>}
                  {campanha && <button type="button" className="lp-primario" onClick={() => {
                    if (partida.entregue) return
                    partida.entregue = true
                    onResultado?.(resultado === 'vitoria' ? 'vitoria' : 'derrota', partida.vida)
                  }}>{t('games.ldi.pausa.continuar')}</button>}
                  {!campanha && resultado === 'vitoria' && nivel < DUELOS.length - 1 && (
                    <button type="button" className="lp-primario" onClick={() => iniciar(nivel + 1)}>{texto('proximo')}</button>
                  )}
                  {!campanha && <button type="button" className={resultado === 'vitoria' && nivel < DUELOS.length - 1 ? 'lp-secundario' : 'lp-primario'} onClick={() => iniciar()}>{texto('repetir')}</button>}
                </div>
              </section>
            )}
          </div>
          {!resultado && <div className="lp-poder" data-pronto={poderPronto} data-ativo={poderAtivo}>
            <div className="lp-carga">
              <span aria-live="polite">{texto(cenaPoder ? partida.poderAtivo : poderAtivo ? (partida.poderAtivo === 'barreira' ? 'barreira_ativa' : 'poder_ativo') : poderPronto ? 'poder_pronto' : 'poder_carga')}</span>
              {/* barra de arte: calha vazia, energia (cortada no tanto que encheu), moldura e fogo */}
              <div className="lp-energia" role="progressbar" aria-label={texto('poder_carga')} aria-valuemin={0} aria-valuemax={CARGA_MAX} aria-valuenow={Math.round(carga || 0)}
                data-cheia={Boolean(poderPronto)} data-ativo={Boolean(poderAtivo)} style={{ '--lp-carga': Math.max(0, Math.min(1, (carga || 0) / CARGA_MAX)) }}>
                <span className="lp-energia__calha" />
                <span className="lp-energia__cheia" />
                <span className="lp-energia__moldura" />
                {(poderPronto || poderAtivo) && [0, 1, 2, 3].map(i => <span key={i} className="lp-energia__fogo" style={{ '--i': i }} />)}
              </div>
            </div>
          </div>}
          <div className="lp-rodape">
            {(!campanha || !resultado) && <button type="button" className="lp-secundario lp-voltar" onClick={sair}>
              {campanha ? t('games.ldi.batalha.sair') : texto('escolher')}
            </button>}
            {botaoSom}
          </div>
        </>
      )}
    </main>
  )
}
