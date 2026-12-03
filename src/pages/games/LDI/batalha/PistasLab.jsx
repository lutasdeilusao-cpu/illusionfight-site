import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useReader } from '../../../../context/ReaderContext'
import { alternarMudo, estaMudo, ligarSom, pararMusica, somApanhou, somBatida, somBloqueio, somGolpe, somNocaute, somSuperSolta, tocarMusica } from './som'
import { ALERTA, BATIDA, CENTRO_ALVO, criarNotas, DUELOS, faseDaNota, FIM_DA_FAIXA, MEIA_FAIXA, MUSICA, PRIMEIRA_NOTA, TOLERANCIA, VIDA, VOO } from './pistas'
import arena from '../arte/1.3d-luta-1.webp'
import luta from '../assets/ui/icone-luta.webp'
import atleta from './sprites/protagonista-soco.webp'
import bot from './sprites/bot-neoguide-soco.webp'
import botao from './sprites/botao-fliperama.webp'
import icoSoco from './sprites/nota-soco.webp'
import icoChute from './sprites/nota-chute.webp'
import icoDefesa from './sprites/nota-defesa.webp'
import './pistas.css'

const ICONES = { soco: icoSoco, chute: icoChute, defesa: icoDefesa }

const CARGA_MAX = 100
const DURACAO_PODER = 8 * BATIDA
const DANO_BASE = 12

const POSICOES = ['0% 0%', '100% 0%', '0% 100%', '100% 100%']

function quadroSoco(tempo) {
  if (tempo >= -0.18 && tempo < 0) return 1
  if (tempo >= 0 && tempo < 0.11) return 2
  if (tempo >= 0.11 && tempo < 0.25) return 3
  return 0
}

function Lutadores({ partida }) {
  const { tempo, soco, defesas } = partida
  const nota = defesas.find(n => tempo >= n.hora - 0.18 && tempo < n.hora + 0.25)
  const quadros = [quadroSoco(tempo - soco), nota ? quadroSoco(tempo - nota.hora) : 0]
  return (
    <div className="lp-lutadores" aria-hidden="true">
      {[atleta, bot].map((imagem, i) => (
        <div key={imagem} className="lp-sprite" data-quadro={quadros[i]}
          style={{ backgroundImage: `url("${imagem}")`, backgroundPosition: POSICOES[quadros[i]] }} />
      ))}
    </div>
  )
}

function Barra({ texto, vida, total, inimigo }) {
  return (
    <div className={`lp-vida${inimigo ? ' lp-vida--inimigo' : ''}`}>
      <span>{texto}</span>
      <progress value={vida} max={total} aria-label={texto} />
    </div>
  )
}

export default function PistasLab() {
  const { t } = useLanguage()
  const { setReaderMode } = useReader()
  const [nivel, setNivel] = useState(0)
  const [partida, setPartida] = useState(null)
  const [, setQuadro] = useState(0)
  const [mudo, setMudo] = useState(estaMudo)
  const estado = useRef(null)
  const duelo = DUELOS[nivel]
  const texto = chave => t(`games.ldi.pistas.${chave}`)
  const adversario = t(`games.ldi.batalha.inimigos.${duelo.inimigo}.nome`)

  useEffect(() => {
    setReaderMode(true)
    return () => { pararMusica(); setReaderMode(false) }
  }, [setReaderMode])

  function encerrar(jogo, resultado) {
    jogo.resultado = resultado
    pararMusica()
    if (resultado === 'vitoria') somNocaute()
    setQuadro(q => q + 1)
  }

  function iniciar(indice = nivel) {
    const ficha = DUELOS[indice]
    ligarSom()
    const audio = tocarMusica(MUSICA.url, MUSICA.velocidade)
    audio.volume *= 0.76
    const inicio = performance.now()
    const notas = criarNotas(ficha)
    const jogo = {
      audio, avancouEm: inicio, tempoAudio: 0, tempo: 0, batidaAnterior: -1, relogioLocal: null,
      notas, defesas: notas.filter(n => n.defesa), ficha, vida: VIDA, inimigo: ficha.vida, soco: -Infinity,
      acertos: 0, erros: 0, combo: 0, melhor: 0, resultado: null, aviso: null, carga: 0, poderAte: 0,
    }
    estado.current = jogo
    setNivel(indice)
    setPartida(jogo)
  }

  function sair() {
    pararMusica()
    estado.current = null
    setPartida(null)
  }

  function errar(jogo, nota, tempo, cedo = false) {
    nota.resolvida = true
    nota.passou = !cedo
    jogo.erros++
    jogo.combo = 0
    jogo.aviso = {
      chave: cedo ? 'cedo' : nota.defesa ? 'apanhou' : 'perdeu_golpe',
      hora: tempo, pista: nota.pista, fase: 'vermelho',
    }
    if (nota.defesa) {
      jogo.vida = Math.max(0, jogo.vida - jogo.ficha.dano)
      somApanhou()
    }
  }

  useEffect(() => {
    if (!partida) return
    let raf
    function atualizar(agora) {
      if (estado.current !== partida || partida.resultado) return
      const { audio } = partida
      if (partida.relogioLocal === null) {
        const tempo = audio.currentTime / MUSICA.velocidade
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
        const batida = Math.floor((partida.tempo - PRIMEIRA_NOTA) / BATIDA)
        if (batida >= 0 && batida !== partida.batidaAnterior) {
          partida.batidaAnterior = batida
          somBatida(batida)
        }
      }
      for (const nota of partida.notas) {
        if (nota.resolvida || partida.tempo <= nota.hora + TOLERANCIA) continue
        errar(partida, nota, partida.tempo)
        if (partida.vida === 0) break
      }
      if (partida.vida === 0 || partida.tempo >= FIM_DA_FAIXA) {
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
      ? jogo.audio.currentTime / MUSICA.velocidade
      : (performance.now() - jogo.relogioLocal) / 1000
  }

  function acionarPoder() {
    const jogo = estado.current
    if (!jogo || jogo.resultado || jogo.carga < CARGA_MAX) return
    jogo.carga = 0
    jogo.poderAte = tempoAtual(jogo) + DURACAO_PODER
    somSuperSolta(1)
    setQuadro(q => q + 1)
  }

  function tocar(pista) {
    const jogo = estado.current
    if (!jogo || jogo.resultado) return
    const tempo = tempoAtual(jogo)
    const nota = jogo.notas.find(n => !n.resolvida && n.pista === pista && Math.abs(n.hora - tempo) <= TOLERANCIA)
    if (!nota) {
      const ultimasDaPista = jogo.notas.filter(n => n.pista === pista)
      if (ultimasDaPista.some(n => n.passou && tempo - n.hora <= ALERTA)) return
      const perdida = ultimasDaPista.find(n => !n.resolvida)
      if (!perdida) return
      errar(jogo, perdida, tempo, tempo < perdida.hora)
      if (jogo.vida === 0) encerrar(jogo, 'derrota')
      else setQuadro(q => q + 1)
      return
    }
    nota.resolvida = true
    jogo.acertos++
    jogo.combo++
    jogo.melhor = Math.max(jogo.melhor, jogo.combo)
    const fase = faseDaNota(nota.hora - tempo)
    const poderAtivo = tempo < jogo.poderAte
    if (!poderAtivo) jogo.carga = Math.min(CARGA_MAX, jogo.carga + (fase === 'verde' ? 15 : 10))
    jogo.aviso = { chave: nota.defesa ? 'defendeu' : nota.tipo === 'chute' ? 'chutou' : 'golpe', hora: tempo, pista, fase }
    if (nota.defesa) somBloqueio(true)
    else {
      if (nota.tipo === 'soco') jogo.soco = tempo + 0.04
      jogo.inimigo = Math.max(0, jogo.inimigo - DANO_BASE * (poderAtivo ? 2 : 1))
      somGolpe(nota.tipo)
    }
    if (jogo.inimigo === 0) encerrar(jogo, 'vitoria')
    else setQuadro(q => q + 1)
  }

  useEffect(() => {
    if (!partida) return
    function tecla(e) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      const tecla = e.key.toUpperCase()
      if (tecla === 'P') {
        e.preventDefault()
        acionarPoder()
        return
      }
      const pista = partida.ficha.teclas.indexOf(tecla)
      if (pista < 0) return
      e.preventDefault()
      tocar(pista)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [partida])

  const aviso = partida?.aviso && partida.tempo - partida.aviso.hora < 0.44 ? partida.aviso : null
  const resultado = partida?.resultado
  const poderAtivo = Boolean(partida && !resultado && partida.tempo < partida.poderAte)
  const carga = poderAtivo ? Math.min(CARGA_MAX, CARGA_MAX * (partida.poderAte - partida.tempo) / DURACAO_PODER) : partida?.carga
  const poderPronto = !resultado && carga === CARGA_MAX && !poderAtivo
  return (
    <main className="lp-page" style={{ '--lp-arena': `url("${arena}")` }}>
      <header className="lp-header">
        <div>
          <p>Lendas do LDI</p>
          <h1>{texto('titulo')}</h1>
        </div>
        <button type="button" className="lp-secundario" aria-pressed={!mudo} onClick={() => setMudo(alternarMudo())}>
          {texto(mudo ? 'ligar_som' : 'mutar')}
        </button>
      </header>
      {!partida ? (
        <section className="lp-menu">
          <img src={luta} alt="" />
          <p>{texto('instrucoes')}</p>
          <div className="lp-legenda">{Object.entries(ICONES).map(([tipo, icone]) => <span key={tipo}><img src={icone} alt="" />{texto(tipo)}</span>)}</div>
          <div className="lp-niveis">
            {DUELOS.map((ficha, i) => (
              <button key={ficha.pistas} type="button" aria-pressed={i === nivel} onClick={() => setNivel(i)}>
                <b>{ficha.pistas}</b> {texto('pistas')}
              </button>
            ))}
          </div>
          <h2>{adversario}</h2>
          <button type="button" className="lp-primario" onClick={() => iniciar()}>{texto('lutar')}</button>
        </section>
      ) : (
        <>
          <div className="lp-placar">
            <Barra texto={texto('voce')} vida={partida.vida} total={VIDA} />
            <Barra texto={adversario} vida={partida.inimigo} total={duelo.vida} inimigo />
          </div>
          <div data-poder={poderAtivo} className={`lp-ringue${duelo.inimigo === 9 ? ' lp-ringue--treino' : ''}${aviso?.chave === 'apanhou' ? ' lp-ringue--dano' : ''}`}>
            <div className="lp-feedback" data-efeito={aviso?.chave}>
              {aviso ? texto(aviso.chave) : partida.tempo < PRIMEIRA_NOTA - TOLERANCIA ? texto('prepare') : partida.combo > 1 ? `×${partida.combo}` : ''}
            </div>
            {duelo.inimigo === 9 && <Lutadores partida={partida} />}
            <div className="lp-trilhos" style={{
              '--lp-botao': `url("${botao}")`,
              '--lp-pistas': duelo.pistas,
              '--lp-alvo-inicio': `${CENTRO_ALVO - MEIA_FAIXA}%`,
              '--lp-alvo-altura': `${2 * MEIA_FAIXA}%`,
            }}>
              {duelo.teclas.map((tecla, pista) => {
                const notas = resultado ? [] : partida.notas.filter(n => n.pista === pista && !n.resolvida && n.hora - partida.tempo <= VOO)
                const fase = faseDaNota((notas[0]?.hora ?? Infinity) - partida.tempo) || (aviso?.pista === pista ? aviso.fase : undefined)
                return (
                  <button type="button" key={tecla} className="lp-pista" aria-label={`${texto('pista')} ${pista + 1} (${tecla})`} disabled={Boolean(resultado)}
                    data-fase={fase}
                    onPointerDown={e => { if (e.button === 0) { e.preventDefault(); tocar(pista) } }}
                    onClick={e => { if (e.detail === 0) tocar(pista) }}>
                    <span className="lp-curso" aria-hidden="true">
                      <span className="lp-alvo" />
                      {notas.map(n => (
                        <span key={n.id} className={`lp-nota lp-nota--${n.tipo}${Math.abs(n.hora - partida.tempo) <= TOLERANCIA ? ' lp-nota--valida' : ''}`}
                          style={{ '--lp-y': `${CENTRO_ALVO * (1 - (n.hora - partida.tempo) / VOO)}%` }}>
                          <img src={ICONES[n.tipo]} alt="" />
                        </span>
                      ))}
                    </span>
                    <span className="lp-tecla" aria-hidden="true"><span className="lp-arcade"><b>{tecla}</b><span>{pista + 1}</span></span></span>
                  </button>
                )
              })}
            </div>
            {resultado && (
              <section className="lp-resultado" aria-live="polite">
                <h2>{texto(resultado)}</h2>
                <p>{partida.acertos} {texto('acertos')} · {partida.erros} {texto('erros')}</p>
                <p>{texto('melhor_combo')} ×{partida.melhor}</p>
                {resultado === 'vitoria' && nivel < DUELOS.length - 1 && (
                  <button type="button" className="lp-primario" onClick={() => iniciar(nivel + 1)}>{texto('proximo')}</button>
                )}
                <button type="button" className={resultado === 'vitoria' && nivel < DUELOS.length - 1 ? 'lp-secundario' : 'lp-primario'} onClick={() => iniciar()}>{texto('repetir')}</button>
              </section>
            )}
          </div>
          <div className="lp-poder" data-pronto={poderPronto} data-ativo={poderAtivo}>
            <div className="lp-carga">
              <span aria-live="polite">{texto(poderAtivo ? 'poder_ativo' : poderPronto ? 'poder_pronto' : 'poder_carga')}</span>
              <progress value={carga} max={CARGA_MAX} aria-label={texto('poder_carga')} />
            </div>
            <button type="button" className="lp-secundario lp-acionar" disabled={!poderPronto} onClick={acionarPoder} aria-keyshortcuts="P">
              {texto('poder_acionar')} <kbd aria-hidden="true">P</kbd>
            </button>
          </div>
          <button type="button" className="lp-secundario lp-voltar" onClick={sair}>{texto('escolher')}</button>
        </>
      )}
    </main>
  )
}
