import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import { useEventos } from '../../../context/EventosContext'
import { useLendasStore } from './store/useLendasStore'
import { veiaPorId, romano } from './data/veias'
import Narrativa, { arteDe } from './components/Narrativa'
import Escolhas from './components/Escolhas'
import Diario from './components/Diario'
import Investigacao from './jogos/investigacao/Investigacao'
import LutaRitmo from './batalha/LutaRitmo'
import Bolso from './components/Bolso'
import { bolsoDe, sortearPremio, PV_MAX, PV_DERROTA } from './batalha/bolso'
import { INIMIGOS, TUTORIAL } from './batalha/campanha'
import { ligarSom, somPagina } from './batalha/som'
import { useNavegacaoLendas, focarPrimeiro } from './controle/lendasControle'
import icoSair from './assets/ui/icone-sair.webp'
import icoLuta from './assets/ui/icone-luta.webp'
import icoDiario from './assets/ui/icone-diario.webp'
import './Lendas.css'
import './styles/kit.css'
import './styles/jogo.css'

// Segundos que cada quadro fica na tela (o leitor alterna no botão do canto).
const TEMPOS = [3, 5, 8]
// Encontro aleatório: de vez em quando, numa escolha comum, alguém te pega de surpresa.
// Chance por escolha, com folga mínima de cenas entre um e outro; o inimigo sai da faixa
// do ato, com metade da vida. Venceu: a próxima luta já começa com meia energia.
// Perdeu: a história segue, sem castigo.
const ENCONTRO_CHANCE = 0.12
const ENCONTRO_FOLGA = 4
const ENCONTRO_POR_ATO = { 1: [1, 2], 2: [2, 3, 4], 3: [4, 5, 6], 4: [6, 7] }
const BONUS_ENCONTRO = 50
const fichaDe = (id, encontro) => {
  const base = id === TUTORIAL.id ? TUTORIAL : INIMIGOS.find(i => i.id === id)
  return encontro ? { ...base, vida: Math.round(base.vida / 2) } : base
}
const CHAVE_TEMPO = 'ldi-lendas-tempo-quadro'
// Vitória automática: enquanto a batalha é repensada, a luta é pulada e conta
// como vencida (a splash VS ainda aparece). Ligada por padrão; o botão ⚔ da
// barra desliga. O bot de QA usa a mesma chave.
const CHAVE_AUTO = 'ldi-lendas-auto-vitoria'
const lerAuto = () => { try { return localStorage.getItem(CHAVE_AUTO) !== '0' } catch { return true } }

export default function Game() {
  const { t, locale } = useLanguage()
  const navigate = useNavigate()
  const { setReaderMode } = useReader()
  const { registrarEvento } = useEventos()
  const { save, cena, escolhas, aprendeu, iniciar, escolher, limparAprendeu, mudarBolso, ganhar } = useLendasStore()
  const [pronto, setPronto] = useState(false)
  const [diario, setDiario] = useState(false)
  const [jogo, setJogo] = useState(null) // escolha com `jogo` (jogos/ do Lendas)
  const [luta, setLuta] = useState(null) // { escolha, tentativa, abertura, vs }
  const [escolhaAberta, setEscolhaAberta] = useState(false)
  const [bonusEnergia, setBonusEnergia] = useState(0)
  const [avisoEncontro, setAvisoEncontro] = useState(null)
  const [avisoPremio, setAvisoPremio] = useState(null)
  const cenasSemEncontro = useRef(0)
  // Tempo de leitura de cada quadro (escolha do leitor, lembrada neste aparelho).
  const [tempoQuadro, setTempoQuadro] = useState(() => { try { return Number(localStorage.getItem(CHAVE_TEMPO)) || 5 } catch { return 5 } })
  const trocarTempo = () => setTempoQuadro(s => {
    const novo = TEMPOS[(TEMPOS.indexOf(s) + 1) % TEMPOS.length]
    try { localStorage.setItem(CHAVE_TEMPO, String(novo)) } catch { /* sem storage */ }
    return novo
  })
  const [autoVitoria, setAutoVitoria] = useState(lerAuto)
  const trocarAuto = () => setAutoVitoria(v => { try { localStorage.setItem(CHAVE_AUTO, v ? '0' : '1') } catch { /* sem storage */ } return !v })
  const [vencidaEm, setVencidaEm] = useState(null) // cena cuja luta de abertura já foi vencida
  const [capitulo, setCapitulo] = useState(null)
  const [capsVistos] = useState(() => new Set())

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])
  useNavegacaoLendas()
  useEffect(() => { if (!save.nome) navigate('/games/ldi') }, [save.nome, navigate])
  useEffect(() => { if (save.nome) iniciar(locale) }, [locale]) // eslint-disable-line react-hooks/exhaustive-deps

  // O som nasce no primeiro toque (o navegador não deixa antes).
  useEffect(() => {
    const ligar = () => ligarSom()
    window.addEventListener('pointerdown', ligar, { once: true })
    return () => window.removeEventListener('pointerdown', ligar)
  }, [])

  useEffect(() => {
    somPagina() // virou a página (antes do 1º toque não toca: o som ainda não nasceu)
    setPronto(false)
    setEscolhaAberta(false)
    if (cena?.capitulo && !capsVistos.has(cena.id)) { capsVistos.add(cena.id); setCapitulo(cena) }
    window.scrollTo(0, 0)
  }, [cena, capsVistos])

  // Cena de briga (com `luta` no topo e uma escolha só, que leva o inimigo):
  // a batalha abre ANTES da narração. Vencida, o texto conta como foi e a
  // escolha só segue a história.
  const lutaDaCena = cena?.luta && escolhas.length === 1 && escolhas[0].luta ? escolhas[0] : null
  useEffect(() => {
    if (!lutaDaCena || vencidaEm === cena.id) return
    ligarSom()
    setLuta({ escolha: lutaDaCena, tentativa: 0, abertura: true, vs: true })
  }, [cena?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!avisoPremio) return
    const tm = setTimeout(() => setAvisoPremio(null), 3000)
    return () => clearTimeout(tm)
  }, [avisoPremio])

  useEffect(() => {
    if (!avisoEncontro) return
    const tm = setTimeout(() => setAvisoEncontro(null), 3600)
    return () => clearTimeout(tm)
  }, [avisoEncontro])

  useEffect(() => {
    if (!aprendeu) return
    const tm = setTimeout(limparAprendeu, 3600)
    return () => clearTimeout(tm)
  }, [aprendeu, limparAprendeu])

  useEffect(() => {
    if (save.status === 'vitoria') registrarEvento('lendas_act', 'Completou o Act 1 em Lendas do LDI', 1)
  }, [save.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Acabou de contar a página: as escolhas abrem no centro da tela.
  // `abrir` falso: o leitor está rolando sozinho; a escolha espera o botão no fim da página.
  const onPronto = useCallback((abrir = true) => { setPronto(true); if (abrir) setEscolhaAberta(true) }, [])
  // Escolha com `luta` (id do inimigo da campanha) abre a luta rítmica
  // por cima da cena. Venceu, segue; perdeu, vai pro `next_falha` ou tenta de novo.
  const onEscolher = ch => {
    if (ch.luta && vencidaEm !== cena.id) { ligarSom(); setEscolhaAberta(false); setLuta({ escolha: ch, tentativa: 0, vs: true }); return }
    if (ch.jogo) { setEscolhaAberta(false); setJogo(ch); return }
    cenasSemEncontro.current++
    if (save.veia && !ch.luta && cenasSemEncontro.current >= ENCONTRO_FOLGA && Math.random() < ENCONTRO_CHANCE) {
      cenasSemEncontro.current = 0
      const lista = ENCONTRO_POR_ATO[save.ato] || ENCONTRO_POR_ATO[1]
      ligarSom(); setEscolhaAberta(false)
      setLuta({ escolha: { luta: lista[Math.floor(Math.random() * lista.length)] }, encontro: true, depois: ch, tentativa: 0, vs: true })
      return
    }
    escolher(ch)
  }
  // O PV que sobrou passa pra frente (perdeu: sai com pouco); vencer às vezes dá grana ou poção.
  const fecharBolso = (resultado, vida) => {
    const b = bolsoDe(save)
    const tutorial = luta.escolha.luta === TUTORIAL.id
    const pv = tutorial ? b.pv : resultado === 'vitoria' ? Math.max(1, vida) : Math.round(PV_MAX * PV_DERROTA)
    const premio = resultado === 'vitoria' && !tutorial ? sortearPremio(luta.escolha.luta) : {}
    mudarBolso({ ...b, pv, grana: b.grana + (premio.grana || 0), pocoes: b.pocoes + (premio.pocoes || 0) })
    if (premio.grana) setAvisoPremio(t('games.ldi.bolso.ganhou_grana', { n: premio.grana }))
    else if (premio.pocoes) setAvisoPremio(t('games.ldi.bolso.ganhou_pocao'))
  }
  const fimLuta = (resultado, vida) => {
    fecharBolso(resultado, vida)
    if (luta.encontro) {
      setLuta(null)
      if (resultado === 'vitoria') setBonusEnergia(BONUS_ENCONTRO)
      setAvisoEncontro(resultado === 'vitoria' ? 'encontro_ganhou' : 'encontro_perdeu')
      escolher(luta.depois)
      return
    }
    setBonusEnergia(0)
    const ch = luta.escolha
    if (resultado === 'vitoria' && luta.abertura) { setLuta(null); setVencidaEm(cena.id) }
    else if (resultado === 'vitoria') { setLuta(null); escolher(ch) }
    else if (ch.next_falha) { setLuta(null); escolher(ch, true) }
    else setLuta(l => ({ ...l, tentativa: l.tentativa + 1 }))
  }
  const fimJogo = res => {
    const ch = jogo
    setJogo(null)
    ganhar(res)
    escolher(ch, !res.ok)
  }

  // Teclado/controle (padrão de mercado, igual ao Gangues): Enter/Espaço/A
  // avança o quadro e, no fim da página, abre a escolha; 1–9 escolhe direto;
  // Tab/Y abre e fecha o diário; Esc/B fecha o que estiver na frente (diário,
  // escolha = reler a página); A (tecla) liga/desliga a vitória automática.
  const teclaRef = useRef(null)
  teclaRef.current = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('input, textarea')) return
    if (luta || jogo || document.querySelector('.ld-decisao')) return
    const k = e.key
    if (k === 'Tab') { e.preventDefault(); setDiario(d => !d); return }
    if (diario) { if (k === 'Escape') { e.preventDefault(); setDiario(false) } return }
    if (capitulo && (k === 'Enter' || k === ' ' || k === 'Escape')) { e.preventDefault(); setCapitulo(null); return }
    if (k === 'a' || k === 'A') { trocarAuto(); return }
    const aberta = pronto && escolhaAberta && escolhas.length > 0
    if (aberta) {
      if (k === 'Escape') { e.preventDefault(); setEscolhaAberta(false); return }
      const n = Number(k)
      if (n >= 1 && n <= 9) {
        const bts = document.querySelectorAll('.ld-escolha-overlay .ld-escolha')
        if (bts[n - 1] && !bts[n - 1].disabled) { e.preventDefault(); bts[n - 1].click() }
      }
      return
    }
    if (k === 'Enter' || k === ' ') {
      e.preventDefault()
      if (pronto) setEscolhaAberta(true)
      else document.querySelector('.ld-narrativa')?.click()
    }
  }
  useEffect(() => {
    const h = e => teclaRef.current?.(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  // Escolha abriu: o seletor nasce na primeira opção liberada.
  useEffect(() => {
    if (!(pronto && escolhaAberta)) return
    const tm = setTimeout(() => focarPrimeiro('.ld-escolha:not([disabled])'), 450)
    return () => clearTimeout(tm)
  }, [pronto, escolhaAberta, cena?.id])

  if (save.status !== 'ativo') return <Fim t={t} save={save} onSair={() => navigate('/games/ldi')} />
  if (!cena) return <div className="ld-page ld-carregando">{t('games.ldi.jogo.carregando')}</div>

  const veia = veiaPorId(save.veia)
  return (
    <div className={`ld-page${cena.luta ? ' is-luta' : ''}`} style={veia ? { '--veia-cor': veia.cor } : undefined}>
      <header className="ld-barra">
        <button type="button" className="ld-barra__btn ld-barra__ico" data-qa="sair" onClick={() => navigate('/games/ldi')} aria-label={t('games.ldi.jogo.sair')} title={t('games.ldi.jogo.sair')}>
          <img src={icoSair} alt="" />
        </button>
        <span className="ld-barra__ato">{t('games.ldi.jogo.ato', { n: romano(save.ato) })}</span>
        <span className="ld-barra__dir">
          <button type="button" className={`ld-barra__btn ld-barra__ico ld-barra__auto${autoVitoria ? ' is-on' : ''}`} data-qa="auto" onClick={trocarAuto} title={t('games.ldi.jogo.auto_dica')} aria-pressed={autoVitoria}>
            <img src={icoLuta} alt="" /><small>{t(autoVitoria ? 'games.ldi.jogo.auto_on' : 'games.ldi.jogo.auto_off')}</small>
          </button>
          <button type="button" className="ld-barra__btn ld-barra__ico ld-barra__veia" data-qa="diario" onClick={() => setDiario(true)} title={t('games.ldi.jogo.diario')}>
            <img src={icoDiario} alt="" />
            <small>{veia ? `${t(`games.ldi.veias.${veia.id}.nome`)} · ${save.habilidades.length}/3` : t('games.ldi.jogo.diario')}</small>
          </button>
        </span>
      </header>

      {save.veia && !luta && <Bolso t={t} bolso={bolsoDe(save)} onMudar={m => mudarBolso({ ...bolsoDe(save), ...m })} />}
      {/* Zona de toque do dobro do botão: perto dele, o toque troca o tempo e nunca passa a página. */}
      <div className="ld-tempo-zona" onClick={trocarTempo}>
        <button type="button" className="ld-tempo" aria-label={t('games.ldi.jogo.tempo_quadro', { s: tempoQuadro })}>
          ⏱ {t('games.ldi.jogo.tempo_quadro', { s: tempoQuadro })}
        </button>
      </div>
      {/* Cada cena é uma página: a anterior vira (dobra pela esquerda) e a nova aparece embaixo. */}
      <div className="ld-livro">
      <AnimatePresence mode="wait" initial={false}>
      <motion.main className="ld-cena ld-pagina" key={cena.id}
        initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.35 } }}
        exit={{ rotateY: -115, opacity: 0.2, transition: { duration: 0.55, ease: [0.55, 0, 0.75, 0.3] } }}>
        {cena.luta
          ? <p className="ld-cena__luta"><span>{t('games.ldi.jogo.luta')}</span>{cena.luta}</p>
          : <p className="if-eyebrow">{cena.capitulo || t('games.ldi.jogo.ato', { n: romano(save.ato) })}</p>}
        <h1 className={`ld-cena__titulo${cena.destaque ? ' is-destaque' : ''}`}>{cena.title}</h1>
        <Narrativa cenaId={cena.id} tempo={tempoQuadro * 1000} pausado={Boolean(luta || capitulo || jogo)} linhas={cena.text} veia={save.veia} habilidades={save.habilidades} nome={save.nome} flags={save.flags} onPronto={onPronto} />
        {pronto
          ? <button type="button" className="lk-botao lk-botao--principal ld-abrir-escolha" onClick={() => setEscolhaAberta(true)}>{t('games.ldi.jogo.abrir_escolha')}</button>
          : <p className="ld-cena__toque">{t('games.ldi.jogo.continuar')}</p>}
      </motion.main>
      </AnimatePresence>
      </div>

      <AnimatePresence>
        {capitulo && (
          <motion.div key="capitulo" className="ld-capitulo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setCapitulo(null)} onAnimationComplete={() => setTimeout(() => setCapitulo(null), 1800)}>
            {/* capa do capítulo: a primeira arte dele, escurecida, com o título por cima */}
            {arteDe(`${capitulo.id}-1`) && <motion.img className="ld-capitulo__capa" src={arteDe(`${capitulo.id}-1`)} alt=""
              initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.6, ease: 'easeOut' }} />}
            <motion.span initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>{t('games.ldi.jogo.ato', { n: romano(save.ato) })}</motion.span>
            <motion.strong initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 220, damping: 14 }}>{capitulo.capitulo}</motion.strong>
          </motion.div>
        )}
        {avisoPremio && !avisoEncontro && (
          <motion.div key="premio" className="ld-aprendeu" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAvisoPremio(null)}>
            <small>{t('games.ldi.bolso.premio')}</small>
            <b>{avisoPremio}</b>
          </motion.div>
        )}
        {avisoEncontro && (
          <motion.div key="encontro" className="ld-aprendeu" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAvisoEncontro(null)}>
            <small>{t('games.ldi.jogo.encontro_titulo')}</small>
            <b>{t(`games.ldi.jogo.${avisoEncontro}`)}</b>
          </motion.div>
        )}
        {aprendeu && veia && (
          <motion.div key="aprendeu" className="ld-aprendeu" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={limparAprendeu}>
            <small>{veia.icone} {t('games.ldi.jogo.aprendeu')}</small>
            <b>{t(`games.ldi.habilidades.${aprendeu}.nome`)}</b>
            <span>{t(`games.ldi.habilidades.${aprendeu}.desc`)}</span>
          </motion.div>
        )}
        {diario && <Diario key="diario" t={t} save={save} onFechar={() => setDiario(false)} />}
        {/* A história da página acabou: a escolha sobe pro centro da tela, por cima do quadrinho. */}
        {pronto && escolhaAberta && !luta && !capitulo && escolhas.length > 0 && (
          <motion.div key={`escolha-${cena.id}`} className="ld-escolha-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="ld-escolha-overlay__caixa lk-painel" initial={{ scale: 0.8, rotate: -2, y: 30 }} animate={{ scale: 1, rotate: 0, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18 }}>
              <Escolhas t={t} escolhas={escolhas} veiaJogador={save.veia} onEscolher={onEscolher} />
              <button type="button" className="lk-botao lk-botao--papel ld-reler" onClick={() => setEscolhaAberta(false)}>{t('games.ldi.jogo.reler')}</button>
            </motion.div>
          </motion.div>
        )}
        {/* Antes da luta: splash page de quadrinho, você contra ele. A luta carrega por baixo. */}
        {luta?.vs && (
          <motion.div key="vs" className="ld-vs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.15 }}
            onAnimationComplete={() => setTimeout(() => {
              if (autoVitoria) { setAvisoPremio(t('games.ldi.jogo.auto_venceu')); fimLuta('vitoria', luta.escolha.luta === TUTORIAL.id ? PV_MAX : bolsoDe(save).pv) }
              else setLuta(l => (l ? { ...l, vs: false } : l))
            }, autoVitoria ? 1100 : 1900)}>
            <motion.span className="ld-vs__voce" initial={{ x: -200 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>{save.nome}</motion.span>
            <motion.b className="ld-vs__x" initial={{ scale: 3, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 300, damping: 12 }}>VS</motion.b>
            <motion.span className="ld-vs__ele" initial={{ x: 200 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>{t(`games.ldi.batalha.inimigos.${luta.escolha.luta}.nome`)}</motion.span>
            <motion.strong className="ld-vs__grito" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring', stiffness: 320, damping: 10 }}>{t(luta.encontro ? 'games.ldi.jogo.encontro_grito' : 'games.ldi.jogo.vs_grito')}</motion.strong>
          </motion.div>
        )}
      </AnimatePresence>

      {luta && !autoVitoria && (
        <div className="ld-luta">
          <LutaRitmo key={luta.tentativa} t={t} ficha={fichaDe(luta.escolha.luta, luta.encontro)} energiaInicial={luta.encontro ? 0 : bonusEnergia} vidaInicial={luta.escolha.luta === TUTORIAL.id ? PV_MAX : bolsoDe(save).pv}
            onSair={() => (luta.abertura ? navigate('/games/ldi') : setLuta(null))} onResultado={fimLuta} />
        </div>
      )}
      {jogo?.jogo?.tipo === 'investigacao' && <Investigacao t={t} caso={jogo.jogo.id} onFim={fimJogo} />}
    </div>
  )
}

function Fim({ t, save, onSair }) {
  const veia = veiaPorId(save.veia)
  const s = save.status
  return (
    <div className="ld-page ld-fim" style={veia ? { '--veia-cor': veia.cor } : undefined}>
      <p className="if-eyebrow">{t('games.ldi.fim.jornada')} · {save.nome}</p>
      <h1 className={`ld-fim__titulo is-${s}`}>{t(`games.ldi.fim.${s}_titulo`)}</h1>
      <p className="ld-fim__texto">{t(`games.ldi.fim.${s}_texto`)}</p>
      {veia && (
        <p className="ld-fim__veia">{veia.icone} {t(`games.ldi.veias.${veia.id}.nome`)} · {t('games.ldi.fim.habilidades', { n: save.habilidades.length })}</p>
      )}
      <p className="ld-fim__decisoes">{t('games.ldi.fim.decisoes', { n: save.diario.length })}</p>
      <p className="ld-fim__replay">{t('games.ldi.fim.replay')}</p>
      <button type="button" className="if-btn if-btn--primary" onClick={onSair}>{t('games.ldi.fim.lobby')}</button>
    </div>
  )
}
