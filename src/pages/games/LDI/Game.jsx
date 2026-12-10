import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import { useEventos } from '../../../context/EventosContext'
import { useLendasStore, DESLIZES_LIMITE, limparInicio, retomarInicio } from './store/useLendasStore'
import { veiaPorId, romano } from './data/veias'
import Narrativa, { arteDe } from './components/Narrativa'
import Escolhas from './components/Escolhas'
import Diario from './components/Diario'
import { JOGOS } from './jogos'
import PistasLab from './batalha/PistasLab'
import MenuPausa from './components/MenuPausa'
import { bolsoDe, sortearPremio, PV_MAX, PV_DERROTA } from './batalha/bolso'
import { TUTORIAL } from './batalha/campanha'
import { fichaRival } from './batalha/ficha'
import { ligarSom, somPagina } from './batalha/som'
import { useNavegacaoLendas, focarPrimeiro } from './controle/lendasControle'
import { usePreferencias, mudarPref, proximo, TEMPOS } from './controle/preferencias'
import Opcoes from './components/Opcoes'
import { emblemaDe } from './data/emblemas'
import icoDiario from './assets/ui/icone-diario.webp'
import icoBolso from './assets/ui/icone-bolso.webp'
import icoMenu from './assets/ui/menu-bolinha.webp'
import './Lendas.css'
import './styles/kit.css'
import './styles/jogo.css'
import './styles/telas.css'
import ComoJogar, { jaViu } from './components/ComoJogar'

// Encontro aleatório: de vez em quando, numa escolha comum, alguém te pega de surpresa.
// Chance por escolha, com folga mínima de cenas entre um e outro; o inimigo é um rival
// que você já venceu nesta Veia, no mesmo degrau, com metade da vida. Venceu: a próxima luta já começa com meia energia.
// Perdeu: a história segue, sem castigo.
const ENCONTRO_CHANCE = 0.12
const ENCONTRO_FOLGA = 4
// encontro só com rival já vencido nesta jornada (marca RIVAL_<id>_N<degrau>), no mesmo degrau
const CHEFE = 8
const vencidosDe = save => Object.keys(save?.flags || {}).map(f => f.match(/^RIVAL_(\d+)_N(\d+)$/)).filter(Boolean).map(m => ({ luta: Number(m[1]), nivel: Number(m[2]) }))
const BONUS_ENCONTRO = 50
// Batalha facilitada: depois de perder a mesma luta 2 vezes, o jogo oferece
// uma versão mais leve do duelo (notas mais lentas, rival com menos vida e
// golpe mais fraco, sem rajadas). Aceitou, fica a marca BATALHA_FACILITADA no save.
const DERROTAS_PRA_OFERECER = 2
// `nivel` na escolha: o rival (cara, música, arena) é o da `luta`, mas a
// dificuldade (pistas, velocidade, vida, golpes) vem da etapa `nivel` — assim
// cada Veia sobe do fácil ao difícil sem trocar quem você enfrenta.
// Dificuldade da campanha: escolhida uma vez, antes da 1ª luta; marca no save.
// 4 níveis (Isaias, 05/12/2026: "o médio é praticamente fácil... cria um difícil mais acima").
// `antiga`: a marca do sistema de 3 níveis que equivale a este (o ajuste não muda pra quem já escolheu).
// voo > 1 = notas mais lentas; dano = peso do erro; vida = vida do rival; premio = grana.
export const DIFICULDADES = {
  muito_facil: { flag: 'DIF_1', antiga: 'DIF_FACIL', voo: 1.25, dano: 0.6, vida: 0.85, premio: 1 },
  facil: { flag: 'DIF_2', antiga: 'DIF_MEDIO', voo: 1, dano: 1, vida: 1, premio: 1.3 },
  medio: { flag: 'DIF_3', antiga: 'DIF_DIFICIL', voo: 0.85, dano: 1.5, vida: 1.15, premio: 2 },
  dificil: { flag: 'DIF_4', voo: 0.74, dano: 2.1, vida: 1.3, premio: 3 },
}
export const dificuldadeDe = save => Object.keys(DIFICULDADES).find(k => save?.flags?.[DIFICULDADES[k].flag] || save?.flags?.[DIFICULDADES[k].antiga]) || null
const aplicarDificuldade = (ficha, dif) => {
  const d = DIFICULDADES[dif]
  if (!d || (d.voo === 1 && d.dano === 1 && d.vida === 1)) return ficha
  return { ...ficha, voo: ficha.voo * d.voo, dano: ficha.dano * d.dano, vida: Math.round(ficha.vida * d.vida) }
}
const fichaDe = (id, encontro, facil, nivel, dif) => aplicarDificuldade(fichaBase(id, encontro, facil, nivel), dif)
const fichaBase = (id, encontro, facil, nivel) => {
  const base = fichaRival(id, nivel)
  const ficha = encontro ? { ...base, vida: Math.round(base.vida / 2) } : base
  return facil ? { ...ficha, voo: ficha.voo * 1.35, vida: Math.round(ficha.vida * 0.6), dano: Math.max(1, Math.round(ficha.dano * 0.5)), rajadas: [] } : ficha
}
// Vitória automática: só existe no servidor de desenvolvimento (atalho pra
// navegar a história e pros robôs de QA). No jogo publicado ela não existe.
const VITORIA_AUTO_DISPONIVEL = import.meta.env.DEV
// atalho de teste (só no dev): /games/ldi/game?cena=<id>&veia=<veia> entra direto naquela cena, sem lobby
if (import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('cena') && !useLendasStore.getState().save.nome) useLendasStore.getState().novoJogo('QA')

export default function Game() {
  const { t, locale } = useLanguage()
  const navigate = useNavigate()
  const { user, carregando: authCarregando } = useAuth()
  const { setReaderMode } = useReader()
  const { registrarEvento } = useEventos()
  const { save, cena, escolhas, aprendeu, iniciar, escolher: aplicarEscolha, limparAprendeu, mudarBolso, ganhar, ultimaEscolha, prepararEscolha, cancelarEscolha, voltarEscolha } = useLendasStore()
  const [retorno, setRetorno] = useState(null)
  const paginaRevelada = retorno?.cena === cena
  const [pronto, setPronto] = useState(false)
  const [segundos, setSegundos] = useState(null)
  const [diario, setDiario] = useState(false)
  const [menu, setMenu] = useState(false) // menu de pausa (☰)
  const [jogo, setJogo] = useState(null) // escolha com `jogo` (jogos/ do Lendas)
  const [luta, setLuta] = useState(null) // { escolha, tentativa, abertura, vs }
  const dificuldade = dificuldadeDe(save)
  const [, setComoVisto] = useState(0) // fechou um "como jogar": redesenha e o jogo monta
  const [escolhaAberta, setEscolhaAberta] = useState(false)
  const [bonusEnergia, setBonusEnergia] = useState(0)
  const [avisoEncontro, setAvisoEncontro] = useState(null)
  const [avisoPremio, setAvisoPremio] = useState(null)
  const cenasSemEncontro = useRef(0)
  // Tempo do quadro e vitória automática: preferências do aparelho (Opções / pausa).
  const prefs = usePreferencias()
  const tempoQuadro = prefs.tempo
  const autoVitoria = VITORIA_AUTO_DISPONIVEL && prefs.auto
  const derrotas = useRef({}) // luta (id do rival) → quantas vezes perdeu nesta sessão
  const trocarTempo = () => mudarPref('tempo', proximo(TEMPOS, prefs.tempo))
  const trocarAuto = () => { if (VITORIA_AUTO_DISPONIVEL) mudarPref('auto', !prefs.auto) }
  const [opcoes, setOpcoes] = useState(false)
  const [vencidaEm, setVencidaEm] = useState(null) // cena cuja luta de abertura já foi vencida
  const [capitulo, setCapitulo] = useState(null)
  const [capsVistos] = useState(() => new Set())

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])
  useNavegacaoLendas()
  // Sem jornada (página recarregou): retoma a jornada nova pedida no Lobby; sem pedido, volta pro sumário.
  useEffect(() => {
    if (save.nome) { limparInicio(); return }
    if (authCarregando || retomarInicio(user?.id || null)) return
    navigate('/games/ldi', { replace: true, state: { menu: true } })
  }, [save.nome, authCarregando, user, navigate])
  const temJornada = Boolean(save.nome)
  useEffect(() => { if (temJornada) iniciar(locale) }, [locale, temJornada]) // eslint-disable-line react-hooks/exhaustive-deps

  // O som nasce no primeiro toque (o navegador não deixa antes).
  useEffect(() => {
    const ligar = () => ligarSom()
    window.addEventListener('pointerdown', ligar, { once: true })
    return () => window.removeEventListener('pointerdown', ligar)
  }, [])

  useEffect(() => {
    somPagina() // virou a página (antes do 1º toque não toca: o som ainda não nasceu)
    setPronto(paginaRevelada)
    setEscolhaAberta(paginaRevelada)
    setSegundos(null)
    if (cena?.capitulo && !capsVistos.has(cena.id)) {
      capsVistos.add(cena.id)
      if (!paginaRevelada) setCapitulo(cena)
    }
    window.scrollTo(0, 0)
  }, [cena, capsVistos, paginaRevelada])

  // Cena de briga (com `luta` no topo e uma escolha só, que leva o inimigo):
  // a batalha abre ANTES da narração. Vencida, o texto conta como foi e a
  // escolha só segue a história.
  const lutaDaCena = cena?.luta && escolhas.length === 1 && escolhas[0].luta ? escolhas[0] : null
  useEffect(() => {
    if (!lutaDaCena || paginaRevelada || vencidaEm === cena.id) return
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
    if (['vitoria', 'encerrado', 'reescrito', 'remendado', 'campeao', 'depe', 'rico', 'golpe', 'queimado', 'lenda', 'chiado'].includes(save.status)) registrarEvento('lendas_act', 'Completou o Act 1 em Lendas do LDI', 1)
  }, [save.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Acabou de contar a página: as escolhas abrem no centro da tela.
  // `abrir` falso: o leitor está rolando sozinho; a escolha espera o botão no fim da página.
  const onPronto = useCallback((abrir = true) => {
    setPronto(true)
    if (!abrir) return // o leitor assumiu: nada rola sozinho, ele chega no botão da escolha no dedo
    setEscolhaAberta(true)
    // na leitura automática a câmera leva até o fim: o botão da escolha fica no meio da tela
    setTimeout(() => document.querySelector('.ld-abrir-escolha')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
  }, [])
  // Escolha com `luta` (id do inimigo da campanha) abre a luta rítmica
  // por cima da cena. Venceu, segue; perdeu, vai pro `next_falha` ou tenta de novo.
  const onVoltarEscolha = () => {
    const contexto = voltarEscolha()
    if (!contexto) return
    setRetorno({ cena: useLendasStore.getState().cena, chave: Date.now() })
    setVencidaEm(contexto.vencidaEm ?? null)
    setBonusEnergia(contexto.bonusEnergia ?? 0)
    cenasSemEncontro.current = contexto.cenasSemEncontro ?? 0
    setAvisoEncontro(null)
    setAvisoPremio(null)
    setCapitulo(null)
    setMenu(false)
  }

  const escolher = (ch, falhou) => {
    setRetorno(null)
    aplicarEscolha(ch, falhou)
  }

  const onEscolher = ch => {
    if (!prepararEscolha({ vencidaEm, bonusEnergia, cenasSemEncontro: cenasSemEncontro.current })) return
    if (ch.luta && vencidaEm !== cena.id) { ligarSom(); setEscolhaAberta(false); setLuta({ escolha: ch, tentativa: 0, vs: true }); return }
    if (ch.jogo) { setEscolhaAberta(false); setJogo(ch); return }
    cenasSemEncontro.current++
    if (save.veia && !ch.luta && cenasSemEncontro.current >= ENCONTRO_FOLGA && Math.random() < ENCONTRO_CHANCE) {
      cenasSemEncontro.current = 0
      const lista = vencidosDe(save)
      if (lista.length) {
        ligarSom(); setEscolhaAberta(false)
        setLuta({ escolha: lista[Math.floor(Math.random() * lista.length)], encontro: true, depois: ch, tentativa: 0, vs: true })
        return
      }
    }
    escolher(ch)
  }
  // O PV que sobrou passa pra frente (perdeu: sai com pouco); vencer às vezes dá grana ou poção.
  const fecharBolso = (resultado, vida) => {
    const b = bolsoDe(save)
    const tutorial = luta.escolha.luta === TUTORIAL.id
    const pv = tutorial ? b.pv : resultado === 'vitoria' ? Math.max(1, vida) : Math.round(PV_MAX * PV_DERROTA)
    const sorteio = resultado === 'vitoria' && !tutorial ? sortearPremio(luta.escolha.nivel || luta.escolha.luta) : {}
    const premio = sorteio.grana ? { ...sorteio, grana: Math.round(sorteio.grana * (DIFICULDADES[dificuldade]?.premio || 1)) } : sorteio
    mudarBolso({ ...b, pv, grana: b.grana + (premio.grana || 0), pocoes: b.pocoes + (premio.pocoes || 0) })
    if (premio.grana) setAvisoPremio(t('games.ldi.bolso.ganhou_grana', { n: premio.grana }))
    else if (premio.pocoes) setAvisoPremio(t('games.ldi.bolso.ganhou_pocao'))
  }
  const fimLuta = (resultado, vida) => {
    fecharBolso(resultado, vida)
    const id = luta.escolha.luta
    if (resultado !== 'vitoria' && !luta.encontro) derrotas.current[id] = (derrotas.current[id] || 0) + 1
    if (luta.encontro) {
      setLuta(null)
      if (resultado === 'vitoria') setBonusEnergia(BONUS_ENCONTRO)
      setAvisoEncontro(resultado === 'vitoria' ? 'encontro_ganhou' : 'encontro_perdeu')
      escolher(luta.depois)
      return
    }
    setBonusEnergia(0)
    const ch = luta.escolha
    if (resultado === 'vitoria' && id !== TUTORIAL.id && id !== CHEFE) ganhar({ flags: [`RIVAL_${id}_N${ch.nivel || id}`], itens: [], pistas: [] })
    if (resultado === 'vitoria' && luta.abertura) { setLuta(null); setVencidaEm(cena.id) }
    else if (resultado === 'vitoria') { setLuta(null); if (ch.jogo) setJogo(ch); else escolher(ch) } // luta + jogo: venceu, vem o jogo
    else setLuta(l => ({ ...l, tentativa: l.tentativa + 1, oferta: !l.facil && !l.recusou && derrotas.current[id] >= DERROTAS_PRA_OFERECER }))
  }
  useEffect(() => { if (!luta?.oferta) return; const tm = setTimeout(() => focarPrimeiro('.ld-facil .ld-pausa__continuar'), 200); return () => clearTimeout(tm) }, [luta?.oferta])
  // luta começou (inclusive encontro aleatório): diário e menu fecham, nada fica aberto por baixo do duelo
  useEffect(() => { if (luta) { setDiario(false); setMenu(false); setOpcoes(false) } }, [Boolean(luta)]) // eslint-disable-line react-hooks/exhaustive-deps
  const aceitarFacil = () => { ganhar({ flags: ['BATALHA_FACILITADA'], itens: [], pistas: [] }); setLuta(l => ({ ...l, facil: true, oferta: false })) }
  const recusarFacil = () => setLuta(l => ({ ...l, recusou: true, oferta: false }))
  useEffect(() => {
    if (!luta?.vs || !dificuldade) return
    const timer = setTimeout(() => {
      if (autoVitoria) {
        setAvisoPremio(t('games.ldi.jogo.auto_venceu'))
        fimLuta('vitoria', bolsoDe(save).pv)
      } else setLuta(atual => ({ ...atual, vs: false, oferta: !atual.encontro && !atual.facil && !atual.recusou && (derrotas.current[atual.escolha.luta] || 0) >= DERROTAS_PRA_OFERECER }))
    }, autoVitoria ? 1100 : 0) // sem splash: a luta abre com apresentação + VS próprios (Isaias, 08/12/2026)
    return () => clearTimeout(timer)
  }, [luta, autoVitoria, dificuldade]) // eslint-disable-line react-hooks/exhaustive-deps

  // mecânicas do duelo que o jogador ainda não viu explicadas (entram antes da luta montar)
  const fichaAtual = luta ? fichaDe(luta.escolha.luta, luta.encontro, luta.facil, luta.escolha.nivel, dificuldade) : null
  const mecanicasNovas = !fichaAtual ? [] : ['duelo_poder', save.veia && 'duelo_barreira', fichaAtual.rajadas?.length && 'duelo_rajada', fichaAtual.acordes && 'duelo_acorde', fichaAtual.inimigo === CHEFE && 'duelo_fases']
    .filter(Boolean).filter(id => !jaViu(id))

  // Desafio sem caminho próprio pra quem perde (next_falha ausente ou igual ao
  // next_scene) é obrigatório: perdeu, recomeça do zero até vencer (Isaias,
  // 04/12/2026: "se não, não existe motivo para o desafio existir").
  const [refazer, setRefazer] = useState(0)
  const [perdeu, setPerdeu] = useState(null) // { ch, res }: perdeu um desafio que tem consequência
  useEffect(() => { if (!perdeu) return; const tm = setTimeout(() => focarPrimeiro('.ld-deslize .lk-botao--principal'), 200); return () => clearTimeout(tm) }, [perdeu])
  const [fechado, setFechado] = useState(false) // chegou no fim com deslizes demais
  useEffect(() => { if (!fechado) return; const tm = setTimeout(() => setFechado(false), 5000); return () => clearTimeout(tm) }, [fechado])
  useEffect(() => { if (!refazer) return; const tm = setTimeout(() => setRefazer(0), 3200); return () => clearTimeout(tm) }, [refazer])
  const fimJogo = res => {
    const ch = jogo
    // perdeu o desafio: não avança (Isaias, 05/12/2026) — tenta de novo ou volta pra escolha
    if (!res.ok) { setJogo(null); setPerdeu({ ch, res }); return }
    setJogo(null)
    ganhar(res)
    escolher(ch, !res.ok)
  }

  // Teclado/controle (padrão de mercado, igual ao Gangues): Enter/Espaço/A
  // avança o quadro e, no fim da página, abre a escolha; 1–9 escolhe direto;
  // Tab/Y abre e fecha o diário; Esc/B fecha o que estiver na frente (diário,
  // escolha = reler a página); A (tecla) liga/desliga a vitória automática.
  // menu e diário abrem sozinhos na tela: a escolha aberta fecha (o botão do fim da página reabre) e o menu fecha o diário
  const abrirMenu = () => { setEscolhaAberta(false); setDiario(false); setMenu(true) }
  const abrirDiario = () => { setEscolhaAberta(false); setDiario(true) }
  const teclaRef = useRef(null)
  teclaRef.current = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('input, textarea')) return
    if (luta || jogo || document.querySelector('.ld-decisao')) return
    const k = e.key
    if (menu || opcoes) return
    if (k === 'm' || k === 'M') { e.preventDefault(); abrirMenu(); return }
    if (k === 'Tab') { e.preventDefault(); if (diario) setDiario(false); else abrirDiario(); return }
    if (diario) { if (k === 'Escape') { e.preventDefault(); setDiario(false) } return }
    if (capitulo && (k === 'Enter' || k === ' ' || k === 'Escape')) { e.preventDefault(); setCapitulo(null); return }
    if (VITORIA_AUTO_DISPONIVEL && (k === 'a' || k === 'A')) { trocarAuto(); return }
    const aberta = pronto && escolhaAberta && escolhas.length > 0
    if (k === 'Escape' && !aberta) { e.preventDefault(); abrirMenu(); return }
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
      else window.dispatchEvent(new Event('ld:avancar'))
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

  if (save.status !== 'ativo') return <Fim t={t} save={save} dificuldade={dificuldade} onVoltarEscolha={ultimaEscolha && onVoltarEscolha} onSair={() => navigate('/games/ldi')} />
  if (!cena) return <div className="ld-page ld-carregando">{t('games.ldi.jogo.carregando')}</div>

  const veia = veiaPorId(save.veia)
  return (
    <div className={`ld-page${cena.luta ? ' is-luta' : ''}`} style={veia ? { '--veia-cor': veia.cor } : undefined}>
      <header className="ld-barra">
        <span className="ld-barra__ato">{t('games.ldi.jogo.ato', { n: romano(save.ato) })}</span>
        {veia && <span className="ld-barra__veia-nome">{t(`games.ldi.veias.${veia.id}.nome`)} · {save.habilidades.length}/3</span>}
      </header>
      {/* Menu: bolinha flutuante com o hambúrguer, sempre à vista durante a leitura */}
      {/* Rodapé de navegação: sempre à vista; some só em cena especial (capítulo, VS, luta, jogo) */}
      {!(luta || jogo || capitulo) && (
        <nav className="ld-rodape" aria-label={t('games.ldi.pausa.titulo')}>
          {segundos !== null && !diario && !menu && !opcoes && (
            <span className="ld-rodape__contagem" aria-hidden="true">{segundos}</span>
          )}
          <button type="button" className="ld-rodape__btn" data-qa="diario" onClick={abrirDiario}>
            <img src={icoDiario} alt="" /><span>{t('games.ldi.jogo.diario')}</span>
          </button>
          {save.veia && (
            <button type="button" className="ld-rodape__btn ld-rodape__bolso" data-qa="bolso" onClick={abrirMenu}>
              <img src={icoBolso} alt="" /><span>❤ {bolsoDe(save).pv} · $ {bolsoDe(save).grana}</span>
            </button>
          )}
          <button type="button" className="ld-rodape__btn ld-rodape__menu" data-qa="menu" onClick={abrirMenu}>
            <img src={icoMenu} alt="" /><span>{t('games.ldi.pausa.menu')}</span>
          </button>
        </nav>
      )}

      {/* Cada cena é uma página: a anterior vira (dobra pela esquerda) e a nova aparece embaixo. */}
      <div className="ld-livro">
      <AnimatePresence mode="wait" initial={false}>
      <motion.main className="ld-cena ld-pagina" key={paginaRevelada ? `${cena.id}-retorno-${retorno.chave}` : cena.id}
        initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.35 } }}
        exit={{ rotateY: -115, opacity: 0.2, transition: { duration: 0.55, ease: [0.55, 0, 0.75, 0.3] } }}>
        {cena.luta
          ? <p className="ld-cena__luta"><span>{t('games.ldi.jogo.luta')}</span>{cena.luta}</p>
          : <p className="ld-rotulo">{cena.capitulo || t('games.ldi.jogo.ato', { n: romano(save.ato) })}</p>}
        <h1 className={`ld-cena__titulo${cena.destaque ? ' is-destaque' : ''}`}>{cena.title}</h1>
        <Narrativa paginaRevelada={paginaRevelada} cenaId={cena.id} tempo={tempoQuadro * 1000} pausado={Boolean(luta || capitulo || jogo || menu || opcoes || diario)} linhas={cena.text} veia={save.veia} habilidades={save.habilidades} nome={save.nome} flags={save.flags} onPronto={onPronto} onContagem={setSegundos} />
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
            <small><img className="ld-emblema-mini" src={emblemaDe(veia.id)} alt="" /> {t('games.ldi.jogo.aprendeu')}</small>
            <b>{t(`games.ldi.habilidades.${aprendeu}.nome`)}</b>
            <span>{t(`games.ldi.habilidades.${aprendeu}.desc`)}</span>
          </motion.div>
        )}
        {diario && <Diario key="diario" t={t} save={save} onFechar={() => setDiario(false)} />}
        {menu && (
          <MenuPausa key="menu" t={t} bolso={save.veia ? bolsoDe(save) : null} itens={save.flags?.itens || []} onBolso={m => mudarBolso({ ...bolsoDe(save), ...m })}
            tempo={tempoQuadro} onTempo={trocarTempo} auto={autoVitoria} onAuto={VITORIA_AUTO_DISPONIVEL ? trocarAuto : null}
            onVoltarEscolha={ultimaEscolha && onVoltarEscolha} onDiario={() => { setMenu(false); setDiario(true) }} onOpcoes={() => { setMenu(false); setOpcoes(true) }} onBatalhas={() => navigate('/games/ldi/luta/pistas')} onSair={() => navigate('/games/ldi')} onFechar={() => setMenu(false)} />
        )}
        {opcoes && <Opcoes key="opcoes" t={t} onFechar={() => setOpcoes(false)} />}
        {/* A história da página acabou: a escolha sobe pro centro da tela, por cima do quadrinho. */}
        {pronto && escolhaAberta && !luta && !jogo && !capitulo && !menu && !opcoes && escolhas.length > 0 && (
          <motion.div key={`escolha-${cena.id}`} className="ld-escolha-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="ld-escolha-overlay__caixa lk-painel" initial={{ scale: 0.8, rotate: -2, y: 30 }} animate={{ scale: 1, rotate: 0, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18 }}>
              <Escolhas t={t} escolhas={escolhas} veiaJogador={save.veia} onEscolher={onEscolher} />
              <button type="button" className="lk-botao lk-botao--papel ld-reler" onClick={() => setEscolhaAberta(false)}>{t('games.ldi.jogo.reler')}</button>
            </motion.div>
          </motion.div>
        )}
        {/* Antes da luta: splash page de quadrinho, você contra ele. A luta carrega por baixo. */}
        {luta?.vs && dificuldade && autoVitoria && (
          <motion.div key="vs" className="ld-vs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.15 }}>
            <motion.span className="ld-vs__voce" initial={{ x: -200 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>{save.nome}</motion.span>
            <motion.b className="ld-vs__x" initial={{ scale: 3, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 300, damping: 12 }}>VS</motion.b>
            <motion.span className="ld-vs__ele" initial={{ x: 200 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>{t(`games.ldi.batalha.inimigos.${luta.escolha.luta}.nome`)}</motion.span>
            <motion.strong className="ld-vs__grito" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring', stiffness: 320, damping: 10 }}>{t(luta.encontro ? 'games.ldi.jogo.encontro_grito' : 'games.ldi.jogo.vs_grito')}</motion.strong>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1ª luta da campanha: escolhe a dificuldade (uma vez só, vale até o fim) */}
      {luta && !dificuldade && (
        <div className="ld-pausa ld-dificuldade" role="dialog" aria-label={t('games.ldi.dificuldade.titulo')}>
          <div className="lk-painel ld-pausa__caixa">
            <h2 className="ld-pausa__titulo">{t('games.ldi.dificuldade.titulo')}</h2>
            <p className="ld-facil__texto">{t('games.ldi.dificuldade.texto')}</p>
            {Object.entries(DIFICULDADES).map(([k, d]) => (
              <button key={k} type="button" className={`lk-botao ${k === 'medio' ? 'lk-botao--principal ld-pausa__continuar' : 'lk-botao--papel'} ld-dificuldade__opcao`} onClick={() => ganhar({ flags: [d.flag], itens: [], pistas: [] })}>
                <b>{t(`games.ldi.dificuldade.${k}`)}</b>
                <small>{t(`games.ldi.dificuldade.${k}_d`)}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {/* perdeu a mesma luta 2 vezes: oferece a batalha facilitada (fica marcado na jornada) */}
      {luta?.oferta && (
        <div className="ld-pausa ld-facil" role="dialog" aria-label={t('games.ldi.facil.titulo')}>
          <div className="lk-painel ld-pausa__caixa">
            <h2 className="ld-pausa__titulo">{t('games.ldi.facil.titulo')}</h2>
            <p className="ld-facil__texto">{t('games.ldi.facil.texto')}</p>
            <button type="button" className="lk-botao lk-botao--principal ld-pausa__continuar" onClick={aceitarFacil}>{t('games.ldi.facil.aceitar')}</button>
            <button type="button" className="lk-botao lk-botao--papel" onClick={recusarFacil}>{t('games.ldi.facil.recusar')}</button>
          </div>
        </div>
      )}
      {luta && dificuldade && !luta.vs && !luta.oferta && !autoVitoria && mecanicasNovas.length > 0 && <ComoJogar ids={mecanicasNovas} onFechar={() => setComoVisto(v => v + 1)} />}
      {luta && dificuldade && !luta.vs && !luta.oferta && !autoVitoria && mecanicasNovas.length === 0 && (
        <div className="ld-luta">
          <PistasLab key={`${luta.tentativa}-${luta.facil ? 'f' : 'n'}`} ficha={fichaDe(luta.escolha.luta, luta.encontro, luta.facil, luta.escolha.nivel, dificuldade)}
            vidaMaxima={PV_MAX} tutorial={luta.escolha.luta === TUTORIAL.id} podeBarreira={Boolean(save.veia)} energiaInicial={luta.encontro ? 0 : bonusEnergia} vidaInicial={luta.escolha.luta === TUTORIAL.id ? PV_MAX : bolsoDe(save).pv}
            onSair={() => {
              if (luta.abertura) navigate('/games/ldi')
              else { cancelarEscolha(); setLuta(null) }
            }} onResultado={fimLuta} />
        </div>
      )}
      {jogo && JOGOS[jogo.jogo?.tipo] && !jaViu(jogo.jogo.tipo) && <ComoJogar ids={jogo.jogo.tipo} onFechar={() => setComoVisto(v => v + 1)} />}
      {jogo && JOGOS[jogo.jogo?.tipo] && jaViu(jogo.jogo.tipo) && (() => { const Jogo = JOGOS[jogo.jogo.tipo]; return <Jogo key={refazer ? `r${refazer}` : 'j'} t={t} caso={jogo.jogo.id} onFim={fimJogo} /> })()}
      <AnimatePresence>
        {perdeu && (() => {
          return (
            <motion.div key="perdeu" className="ld-deslize" role="alertdialog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="lk-painel ld-deslize__caixa">
                <small>{t('games.ldi.jogo.deslize_titulo')}</small>
                <p>{t('games.ldi.jogo.deslize_obrigatorio')}</p>
                <div className="ld-deslize__acoes">
                  <button type="button" className="lk-botao lk-botao--principal" onClick={() => { setJogo({ ...perdeu.ch }); setRefazer(r => r + 1); setPerdeu(null) }}>{t('games.ldi.jogo.deslize_tentar')}</button>
                  <button type="button" className="lk-botao lk-botao--papel" onClick={() => { setPerdeu(null); setJogo(null); cancelarEscolha(); setEscolhaAberta(true) }}>{t('games.ldi.jogo.deslize_voltar')}</button>
                </div>
              </div>
            </motion.div>
          )
        })()}
        {fechado && (
          <motion.div key="fechado" className="ld-aprendeu ld-aprendeu--refazer" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFechado(false)}>
            <small>{t('games.ldi.jogo.fechado_titulo')}</small>
            <b>{t('games.ldi.jogo.fechado', { max: DESLIZES_LIMITE })}</b>
          </motion.div>
        )}
        {refazer > 0 && jogo && (
          <motion.div key={`refazer${refazer}`} className="ld-aprendeu ld-aprendeu--refazer" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setRefazer(0)}>
            <small>{t('games.ldi.jogo.refazer_titulo')}</small>
            <b>{t('games.ldi.jogo.refazer')}</b>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Fim({ t, save, dificuldade, onSair, onVoltarEscolha }) {
  const veia = veiaPorId(save.veia)
  const s = save.status
  return (
    <div className="ld-page ld-fim" style={veia ? { '--veia-cor': veia.cor } : undefined}>
      <div className="lk-painel ld-fim__caixa">
      <p className="ld-rotulo">{t('games.ldi.fim.jornada')} · {save.nome}</p>
      <h1 className={`ld-fim__titulo is-${s}`}>{t(`games.ldi.fim.${s}_titulo`)}</h1>
      <p className="ld-fim__texto">{t(`games.ldi.fim.${s}_texto`)}</p>
      {veia && (
        <p className="ld-fim__veia"><img className="ld-emblema-mini" src={emblemaDe(veia.id)} alt="" /> {t(`games.ldi.veias.${veia.id}.nome`)} · {t('games.ldi.fim.habilidades', { n: save.habilidades.length })}</p>
      )}
      <p className="ld-fim__decisoes">{t('games.ldi.fim.decisoes', { n: save.diario.length })}</p>
      {dificuldade && <p className="ld-fim__facil">{t('games.ldi.dificuldade.marca', { nome: t(`games.ldi.dificuldade.${dificuldade}`) })}</p>}
      {save.flags?.BATALHA_FACILITADA && <p className="ld-fim__facil">{t('games.ldi.facil.marca')}</p>}
      {onVoltarEscolha && <button type="button" className="lk-botao lk-botao--papel" onClick={onVoltarEscolha}>{t('games.ldi.jogo.voltar_escolha')}</button>}
      <p className="ld-fim__replay">{t('games.ldi.fim.replay')}</p>
      <button type="button" className="lk-botao lk-botao--principal" onClick={onSair}>{t('games.ldi.fim.lobby')}</button>
      </div>
    </div>
  )
}
