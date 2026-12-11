import { useCallback, useEffect, useRef, useState } from 'react'
import bgDia from '../arte/cenario-dia.webp'
import bgTarde from '../arte/cenario-tarde.webp'
import bgNoite from '../arte/cenario-noite.webp'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { getCriaturaById, resolverFalaPet } from '../data/tama2Catalog'
import { BAU_DIARIO_RECOMPENSA, MERCADO_ACOES, STREAK_RECOMPENSAS, dataLocalHoje } from '../data/tama2Economy'
import {
  MOEDAS_PASSEIO,
  TAMA_COMODOS,
  calcularPeriodoDia,
  petEstaFora,
  podePassear,
  podeResgatarCheckin,
  querPassear,
  resolverReacaoNatural,
  useTama2Store,
} from '../store/useTama2Store'
import { setTamaAmbiente } from '../engine/tamaAudio'
import { sincronizarNotificacoesTama } from '../engine/tamaNotifications'
import { sfx } from '../sfx'
import TamaSprite6x from '../components/TamaSprite6x'
import AtividadeInterativa from '../components/AtividadeInterativa'
import MercadoModal from '../components/MercadoModal'
import EconomiaTrabalhoHost from './EconomiaTrabalhoHost'
import EmpregosHost from './empregos/EmpregosHost'
import AlbumHost from './album/AlbumHost'
import MinigamesModal from '../components/MinigamesModal'
import PasseioGuiado from './PasseioGuiado'
import TamaTutorial from '../components/TamaTutorial'
import EscondeEsconde from '../components/ModoEsconde'
import Decoracao, { MoveisSala } from '../components/Decoracao'
import ConquistasAssistente from '../components/ConquistasAssistente'
import { tamaAsset } from '../engine/tamaAssets'
import { trackTama } from '../engine/tamaAnalytics'
import { socialReward, streakStatus } from '../store/tamaProgress'
import { useTamaInput } from '../components/useTamaInput'

const CENARIOS_BASE = {
  dia:   { img: bgDia,   key: 'tama.cenarios.dia' },
  tarde: { img: bgTarde, key: 'tama.cenarios.tarde' },
  noite: { img: bgNoite, key: 'tama.cenarios.noite' },
}

// Cenários específicos por cômodo/período (carregados automaticamente quando existirem)
const COMODO_CENARIOS_GLOB = import.meta.glob('../arte/comodo-*.webp', {
  eager: true,
  import: 'default',
})

function resolverImagemCenario(periodo, comodo) {
  if (comodo && comodo !== 'sala') {
    const especifico = COMODO_CENARIOS_GLOB[`../arte/comodo-${comodo}-${periodo}.webp`]
    if (especifico) return especifico
  }
  return (CENARIOS_BASE[periodo] || CENARIOS_BASE.dia).img
}

const COMODO_ICONES = {
  sala: '🛋️',
  cozinha: '🍳',
  banheiro: '🛁',
  quarto: '🛏️',
  quintal: '🌳',
}

const ACOES = ['alimentar', 'brincar', 'banhar', 'dormir', 'carinho', 'conversar', 'mercado', 'minigames', 'passear']
  .map((id) => ({ id }))

function StatBar({ icon, label, value, color }) {
  const pct = Math.round(value)
  const low = pct < 30
  return (
    <div className={`t2-stat ${low ? 'is-low' : ''}`}>
      <div className="t2-stat-head">
        <span>
          {icon} {label}
        </span>
        <strong>{pct}%</strong>
      </div>
      <div className="t2-stat-track is-framed">
        <div
          className="t2-stat-fill"
          style={{ '--stat-pct': `${pct}%`, '--stat-color': low ? '#EF4444' : color }}
        />
      </div>
    </div>
  )
}

export default function Santuario2() {
  const { t, locale } = useLanguage()
  const {
    pets,
    activeIndex,
    setActiveIndex,
    ciclarPet,
    executarAcao,
    dispararBanter,
    setScreen,
    toggleQa,
    qaOpen,
    creditosOpen,
    timeScale,
    forcedTimeOfDay,
    moedas,
    missoes,
    missoesData,
    bauDiarioResgatado,
    socialHistory,
    tutorialsSeen,
    tutorialsSkipped,
    escondeAberto,
    dismissTutorial,
    verificarNovoDia,
    ultimoCheckin,
    ultimoToast,
    notificationsPrompted,
    setNotificationsEnabled,
    setNotificationsPrompted,
    resgatarCheckinDiario,
    resgatarBauDiario,
    renomearPet,
    mudarComodo,
    iniciarPasseio,
    confirmarRetornoPasseio,
    mostrarToast,
    limparToast,
    tick,
  } = useTama2Store()

  const [hearts, setHearts] = useState([])
  const [now, setNow] = useState(Date.now())
  const [atividade, setAtividade] = useState(null)
  const [decoracaoOpen, setDecoracaoOpen] = useState(false)
  const [mercadoOpen, setMercadoOpen] = useState(false)
  const economiaUi = useTama2Store((s) => s.economiaUi)
  const conquistasUi = useTama2Store((s) => s.conquistasUi)
  const tarefaPendente = useRef(null)
  const [minigamesOpen, setMinigamesOpen] = useState(false)
  const [passeioOpen, setPasseioOpen] = useState(false)
  const [editandoNome, setEditandoNome] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [pendingLesson, setPendingLesson] = useState(null)
  const [travessia, setTravessia] = useState(null) // { petUid, dir, fase: 'saindo' | 'fade' | 'entrando' }

  const pendingAfterLessonRef = useRef(null)
  const travessiaTimersRef = useRef([])
  const travessiaFinalizeRef = useRef(null)
  const proximaVozRef = useRef(Date.now() + (20 + Math.random() * 20) * 1000)
  const petObsRef = useRef({ uid: null, atencao: false, dormindo: false })

  const lesson = tutorialsSkipped ? null : !tutorialsSeen.santuario ? 'santuario' : pendingLesson

  const activePet = pets[activeIndex] || pets[0]
  const activeCriatura = activePet ? getCriaturaById(activePet.criaturaId) : null
  const activeNome = activePet?.apelido || activeCriatura?.nome || ''
  const comodoAtual = activePet?.comodo || 'sala'
  const periodo = calcularPeriodoDia(forcedTimeOfDay)

  useEffect(() => { tick() }, [tick])

  // Sincroniza som ambiente do período (volume reduzido dentro de casa vs quintal)
  useEffect(() => {
    setTamaAmbiente(periodo, comodoAtual !== 'quintal')
  }, [periodo, comodoAtual])

  // Limpa timers de travessia ao desmontar
  useEffect(() => {
    return () => {
      travessiaTimersRef.current.forEach(clearTimeout)
      travessiaTimersRef.current = []
    }
  }, [])

  const tocarVoz = useCallback((pet, emocao) => {
    if (!pet) return
    const c = getCriaturaById(pet.criaturaId)
    sfx.vozPet(c.slug, emocao)
    proximaVozRef.current = Date.now() + (20 + Math.random() * 20) * 1000
  }, [])

  const closeLesson = (skipAll = false) => {
    sfx.fecharPainel()
    tick(true)
    dismissTutorial(lesson, skipAll)
    setPendingLesson(null)
    const after = pendingAfterLessonRef.current
    pendingAfterLessonRef.current = null
    if (after) after()
  }

  const teach = (id, afterFn = null) => {
    if (tutorialsSkipped || tutorialsSeen[id]) return false
    pendingAfterLessonRef.current = afterFn
    setPendingLesson(id)
    return true
  }

  const pularTravessia = useCallback(() => {
    if (!travessia) return
    travessiaTimersRef.current.forEach(clearTimeout)
    travessiaTimersRef.current = []
    const fn = travessiaFinalizeRef.current
    travessiaFinalizeRef.current = null
    setTravessia(null)
    if (fn) fn()
  }, [travessia])

  const executarTravessiaComodo = useCallback((pet, destino, depois = null, dirForcada = 0) => {
    if (!pet) return
    if (pet.comodo === destino) {
      depois?.()
      return
    }
    const idxAtual = TAMA_COMODOS.indexOf(pet.comodo || 'sala')
    const idxDest = TAMA_COMODOS.indexOf(destino)
    const dir = dirForcada || (idxDest >= idxAtual ? 1 : -1)

    travessiaTimersRef.current.forEach(clearTimeout)
    travessiaTimersRef.current = []

    const concluirAgora = () => {
      mudarComodo(pet.uid, destino)
      depois?.()
    }
    travessiaFinalizeRef.current = concluirAgora

    setTravessia({ petUid: pet.uid, dir, fase: 'saindo' })
    sfx.passos()

    const t1 = setTimeout(() => {
      setTravessia({ petUid: pet.uid, dir, fase: 'fade' })
      sfx.porta()
      mudarComodo(pet.uid, destino)
    }, 180)

    const t2 = setTimeout(() => {
      setTravessia({ petUid: pet.uid, dir, fase: 'entrando' })
      sfx.passos()
    }, 360)

    const t3 = setTimeout(() => {
      travessiaFinalizeRef.current = null
      setTravessia(null)
      depois?.()
    }, 560)

    travessiaTimersRef.current = [t1, t2, t3]
  }, [mudarComodo])

  const iniciarSaidaPasseio = useCallback((pet, itemId) => {
    if (!pet || !podePassear(pet)) return
    const finalizarSaida = () => {
      sfx.porta()
      iniciarPasseio(pet.uid, itemId)
    }
    if (pet.uid === activePet?.uid) {
      executarTravessiaComodo(pet, 'quintal', () => {
        travessiaTimersRef.current.forEach(clearTimeout)
        travessiaTimersRef.current = []
        travessiaFinalizeRef.current = finalizarSaida
        setTravessia({ petUid: pet.uid, dir: 1, fase: 'saindo' })
        sfx.passos()
        const t1 = setTimeout(() => {
          travessiaFinalizeRef.current = null
          setTravessia(null)
          finalizarSaida()
        }, 240)
        travessiaTimersRef.current = [t1]
      })
    } else {
      finalizarSaida()
    }
  }, [activePet?.uid, executarTravessiaComodo, iniciarPasseio])

  // Loop principal 1s: tick, dia novo, retorno/saída de passeio e vozes espontâneas
  useEffect(() => {
    const id = setInterval(() => {
      const agora = Date.now()
      tick(Boolean(lesson))
      if (missoesData !== dataLocalHoje()) verificarNovoDia()
      setNow(agora)

      useTama2Store.getState().verificarConquistas()
      const st = useTama2Store.getState()
      const petAtivo = st.pets[st.activeIndex] || st.pets[0]
      if (!petAtivo) return

      const semOverlay = !lesson && !st.escondeAberto && !st.qaOpen && !st.creditosOpen && !st.conquistasUi && !st.economiaUi && !st.albumUi && !decoracaoOpen && !atividade && !mercadoOpen && !minigamesOpen && !passeioOpen && !editandoNome

      // Vozes automáticas (acordou sozinho, precisa atenção ou espontânea a cada 20-40s)
      if (semOverlay && !travessia && !petEstaFora(petAtivo) && !document.hidden) {
        const atencao = petAtivo.fome < 30 || petAtivo.higiene < 25 || petAtivo.diversao < 25
        const obs = petObsRef.current
        const mesmoPet = obs.uid === petAtivo.uid
        if (mesmoPet && obs.dormindo && !petAtivo.dormindo) {
          sfx.acordar()
          tocarVoz(petAtivo, 'feliz')
        } else if (atencao && (!mesmoPet || !obs.atencao) && !petAtivo.dormindo) {
          tocarVoz(petAtivo, 'triste')
        } else if (agora >= proximaVozRef.current) {
          const emo = petAtivo.dormindo ? 'dormindo' : atencao ? 'triste' : Math.random() < 0.5 ? 'feliz' : 'chamando'
          tocarVoz(petAtivo, emo)
        }
        petObsRef.current = { uid: petAtivo.uid, atencao, dormindo: Boolean(petAtivo.dormindo) }
      }

      // Retorno e saída espontânea de passeios
      if (semOverlay && !travessia) {
        const voltando = st.pets.find((p) => p.retornoPasseioPendente && p.comodo === (petAtivo.comodo || 'sala'))
        if (voltando) {
          const nome = voltando.apelido || getCriaturaById(voltando.criaturaId).nome
          sfx.porta()
          tocarVoz(voltando, 'feliz')
          if (voltando.presentePasseio === 'moedas') {
            sfx.moeda()
            mostrarToast('tama.casa.presenteMoedas', { nome, moedas: voltando.moedasPresentePasseio || MOEDAS_PASSEIO })
          } else if (voltando.presentePasseio) {
            sfx.itemNovo()
            mostrarToast('tama.casa.presenteItem', {
              nome,
              item: t(`tama.mercado.itens.${voltando.presentePasseio}.nome`),
            })
          } else {
            sfx.sucesso()
            mostrarToast('tama.casa.voltou', { nome })
          }
          confirmarRetornoPasseio(voltando.uid)
          return
        }

        const querSair = st.pets.find((p) => querPassear(p, agora))
        if (querSair) {
          iniciarSaidaPasseio(querSair)
        }
      }
    }, 1000)
    return () => clearInterval(id)
  }, [
    tick,
    verificarNovoDia,
    missoesData,
    lesson,
    atividade,
    mercadoOpen,
    decoracaoOpen,
    minigamesOpen,
    passeioOpen,
    editandoNome,
    travessia,
    tocarVoz,
    mostrarToast,
    confirmarRetornoPasseio,
    iniciarSaidaPasseio,
    t,
  ])

  useEffect(() => {
    if (lesson || pets.length < 2) return
    const id = setInterval(() => {
      if (Math.random() < 0.45) dispararBanter()
    }, 16000)
    return () => clearInterval(id)
  }, [pets.length, dispararBanter, lesson])

  useEffect(() => {
    if (!ultimoToast) return
    const id = setTimeout(() => limparToast(), 3600)
    return () => clearTimeout(id)
  }, [ultimoToast, limparToast])

  // Botao Voltar fecha modais do Santuario antes de qualquer coisa
  useEffect(() => {
    if (!platform.features.supportsHardwareBack) return
    return platform.navigation.onBackButton(() => {
      if (lesson) { closeLesson(); return true }
      if (atividade) { setAtividade(null); return true }
      if (economiaUi) { useTama2Store.getState().fecharEconomia(); return true }
      if (mercadoOpen) { setMercadoOpen(false); return true }
      if (minigamesOpen) { setMinigamesOpen(false); return true }
      if (passeioOpen) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true }
      if (editandoNome) { setEditandoNome(false); return true }
      return false
    })
  }, [atividade, mercadoOpen, minigamesOpen, passeioOpen, editandoNome, lesson, economiaUi])

  const spawnHeart = (emoji = '❤️') => {
    const id = Date.now() + Math.random()
    setHearts((h) => [...h.slice(-5), { id, emoji, x: 40 + Math.random() * 20 }])
    setTimeout(() => {
      setHearts((h) => h.filter((item) => item.id !== id))
    }, 1100)
  }

  const garantirPresente = () => {
    if (!activePet || !petEstaFora(activePet)) return true
    sfx.erro()
    mostrarToast('tama.casa.fora', { nome: activeNome })
    return false
  }

  const garantirAcordado = () => {
    if (!activePet || !activePet.dormindo) return true
    sfx.erro()
    mostrarToast('tama.casa.dormindo', { nome: activeNome })
    return false
  }

  const handleTrocarComodo = (destino, dir = 0) => {
    if (travessia) { pularTravessia(); return }
    if (!garantirPresente() || !garantirAcordado()) return
    if (destino === comodoAtual) return
    const ir = () => executarTravessiaComodo(activePet, destino, null, dir)
    if (!teach('casa', ir)) ir()
  }

  const ciclarComodo = (delta) => {
    const idx = TAMA_COMODOS.indexOf(comodoAtual)
    const prox = TAMA_COMODOS[(idx + delta + TAMA_COMODOS.length) % TAMA_COMODOS.length]
    handleTrocarComodo(prox, delta)
  }

  const handleAction = (acaoId, { minigame, itemId } = {}) => {
    if (travessia) { pularTravessia(); return }
    if (acaoId === 'mercado') {
      sfx.clique()
      platform.haptics.impact('light')
      const abrir = () => setMercadoOpen(true)
      if (!teach('mercado', abrir)) abrir()
      return
    }
    if (!garantirPresente()) return

    if (acaoId === 'minigames') {
      sfx.clique()
      platform.haptics.impact('light')
      const abrir = () => setMinigamesOpen(minigame || true)
      if (!teach('minigames', abrir)) abrir()
      return
    }
    if (acaoId === 'passear') {
      if (!garantirAcordado()) return
      if (!podePassear(activePet)) { sfx.erro(); return }
      sfx.clique()
      platform.haptics.impact('light')
      const sair = () => setPasseioOpen(itemId || true)
      if (!teach('passear', sair)) sair()
      return true
    }
    if (acaoId === 'alimentar' || acaoId === 'banhar' || acaoId === 'brincar') {
      if (!garantirAcordado()) return
      sfx.clique()
      platform.haptics.impact('light')
      const destino = acaoId === 'alimentar' ? 'cozinha' : acaoId === 'banhar' ? 'banheiro' : 'quintal'
      const abrir = () => executarTravessiaComodo(activePet, destino, () => setAtividade({ modo: acaoId, itemId }))
      if (!teach(acaoId, abrir)) abrir()
      return true
    }
    if (acaoId === 'dormir') {
      if (activePet.dormindo) {
        const res = executarAcao('dormir')
        if (res?.ok) {
          sfx.acordar()
          tocarVoz(activePet, 'feliz')
          if (res.subiuNivel) sfx.levelUp()
          else if (res.missaoConcluida) sfx.notificacao()
          executarTravessiaComodo({ ...activePet, dormindo: false }, 'sala')
          sincronizarNotificacoesTama(useTama2Store.getState(), t)
        }
      } else {
        executarTravessiaComodo(activePet, 'quarto', () => {
          const res = executarAcao('dormir', { itemId })
          if (res?.ok) {
            sfx.dormir()
            tocarVoz(activePet, 'dormindo')
            if (res.subiuNivel) sfx.levelUp()
            else if (res.missaoConcluida) sfx.notificacao()
            sincronizarNotificacoesTama(useTama2Store.getState(), t)
          }
        })
      }
      return true
    }

    const res = executarAcao(acaoId)
    if (res?.bloqueada) {
      sfx.erro()
      const segs = Math.ceil((res.esperaMs || 0) / 1000)
      const time = `${Math.floor(segs / 60)}:${String(segs % 60).padStart(2, '0')}`
      mostrarToast('tama.tutorial.cooldown', { time })
      return
    }
    if (!res?.ok) {
      sfx.erro()
      return
    }
    if (acaoId === 'carinho') {
      sfx.coracaoPop()
      tocarVoz(activePet, 'feliz')
      spawnHeart('❤️')
    } else if (acaoId === 'cutucar') {
      sfx.drop()
      tocarVoz(activePet, 'brincando')
      spawnHeart('😆')
    } else if (acaoId === 'conversar') {
      sfx.mensagem()
      tocarVoz(activePet, 'chamando')
      spawnHeart('💬')
    } else {
      sfx.sucesso()
    }
    if (res.subiuNivel) {
      sfx.levelUp()
      platform.haptics.notification('success')
    } else if (res.missaoConcluida) {
      sfx.notificacao()
      platform.haptics.impact('light')
    } else {
      platform.haptics.impact('light')
    }
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }

  const handleConcluirAtividade = (modo, opts = {}) => {
    setAtividade(null)
    const res = executarAcao(modo, opts)
    if (modo === 'alimentar') {
      tocarVoz(activePet, 'comendo')
      spawnHeart('🍖')
    } else if (modo === 'banhar') {
      tocarVoz(activePet, 'feliz')
      spawnHeart('✨')
    } else if (modo === 'brincar') {
      tocarVoz(activePet, 'brincando')
      spawnHeart('⭐')
    }
    if (res?.subiuNivel) {
      sfx.levelUp()
      platform.haptics.notification('success')
    } else {
      sfx.conclusao()
      if (res?.missaoConcluida) sfx.notificacao()
      platform.haptics.notification('success')
    }
    const atual = useTama2Store.getState().pets[activeIndex]
    if (atual && !atual.dormindo) {
      executarTravessiaComodo(atual, 'sala')
    }
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }

  const handleCancelarAtividade = () => {
    sfx.voltar()
    setAtividade(null)
    if (activePet && !activePet.dormindo && activePet.comodo !== 'sala') {
      executarTravessiaComodo(activePet, 'sala')
    }
  }

  const handleAtivarNotifPrompt = async () => {
    sfx.clique()
    setNotificationsPrompted(true)
    const perm = await platform.notifications.requestPermission()
    trackTama('notifications_permission', { concedida: perm === 'granted', origem: 'convite' })
    setNotificationsEnabled(perm === 'granted')
    if (perm === 'granted') {
      platform.haptics.notification('success')
      sincronizarNotificacoesTama(useTama2Store.getState(), t)
    }
  }

  const executarTarefaAssistente = ({ destino, param }) => {
    const store = useTama2Store.getState()
    switch (destino) {
      case 'Carteira': store.abrirEconomia('carteira'); break
      case 'LojaPremium': store.abrirEconomia('loja'); break
      case 'Empregos':
        window.dispatchEvent(new CustomEvent('tama:abrir-empregos', { detail: { id: param } }))
        break
      case 'Album': store.abrirAlbumUi('album'); break
      case 'Roles': store.abrirAlbumUi('roles', { entradaId: param }); break
      case 'Ferias': store.abrirAlbumUi('ferias', { entradaId: param }); break
      case 'MissaoRetorno': window.dispatchEvent(new Event('tama:abrir-esconde')); break
      case 'Passeio': handleAction('passear'); break
      case 'Minigame': handleAction('minigames', { minigame: param }); break
      case 'Carinho': handleAction('carinho'); break
      case 'Cuidar': {
        const acao = { comida: 'alimentar', banho: 'banhar', brincar: 'brincar', dormir: 'dormir' }[param]
        if (acao) handleAction(acao)
        break
      }
    }
  }

  const handleTarefaAssistente = (tarefa) => {
    const alvo = pets.findIndex((pet) => pet.uid === tarefa.petUid)
    if (tarefa.petUid && alvo === -1) return
    if (alvo !== -1 && alvo !== activeIndex) {
      tarefaPendente.current = tarefa
      setActiveIndex(alvo)
      return
    }
    executarTarefaAssistente(tarefa)
  }

  useEffect(() => {
    const tarefa = tarefaPendente.current
    if (!tarefa || tarefa.petUid !== activePet?.uid) return
    tarefaPendente.current = null
    executarTarefaAssistente(tarefa)
  })

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: ACOES.length,
    onSelect: (idx) => {
      if (travessia) { pularTravessia(); return }
      const a = ACOES[idx]
      if (a) handleAction(a.id)
    },
    // Botão voltar no Santuário NÃO leva direto ao título (só fecha overlays/cancela travessia)
    onCancel: () => {
      if (travessia) { pularTravessia(); return }
      if (qaOpen) toggleQa()
    },
    onPrevPet: () => {
      if (pets.length > 1) {
        sfx.swipe()
        ciclarPet(-1)
      }
    },
    onNextPet: () => {
      if (pets.length > 1) {
        sfx.swipe()
        ciclarPet(1)
      }
    },
    onPrevRoom: () => ciclarComodo(-1),
    onNextRoom: () => ciclarComodo(1),
    onSelectPetIndex: (idx) => {
      if (pets.length > 1 && idx < pets.length && idx !== activeIndex) {
        sfx.swipe()
        setActiveIndex(idx)
      }
    },
    onPetAction: () => handleAction('carinho'),
    onTalkAction: () => handleAction('conversar'),
    onToggleQa: toggleQa,
    enabled: !lesson && !escondeAberto && !qaOpen && !creditosOpen && !atividade && !mercadoOpen && !minigamesOpen && !passeioOpen && !editandoNome && !economiaUi && !conquistasUi && !decoracaoOpen,
  })

  if (!activePet || !activeCriatura) return null

  const ativoFora = petEstaFora(activePet)
  const petPasseandoAviso = ativoFora
    ? activePet
    : comodoAtual === 'sala'
      ? pets.find((p) => petEstaFora(p))
      : null

  const cenarioBase = CENARIOS_BASE[periodo] || CENARIOS_BASE.dia
  const cenarioImg = resolverImagemCenario(periodo, comodoAtual)
  const xpMeta = activePet.vinculoNivel * 100
  const xpPct = Math.min(100, Math.round((activePet.vinculoXp / xpMeta) * 100))
  const falaAtual = !ativoFora && !travessia && now < activePet.falaAte ? resolverFalaPet(activePet, locale, t) : ''

  const temCheckin = podeResgatarCheckin(ultimoCheckin)
  const { nextDay: proxDia } = streakStatus(useTama2Store.getState(), new Date(now))
  const premioHoje = STREAK_RECOMPENSAS[proxDia - 1] || STREAK_RECOMPENSAS[0]
  const todasMissoesFeitas = (missoes || []).length > 0 && missoes.every((m) => m.concluida)
  const mostrarPromptNotif = platform.features.supportsLocalNotifications && !notificationsPrompted

  const petsVisiveis = pets
    .map((p, idx) => ({ pet: p, idx }))
    .filter(({ pet }) => {
      if (petEstaFora(pet)) return false
      if (travessia?.petUid === pet.uid) return true
      return (pet.comodo || 'sala') === comodoAtual && !pet.retornoPasseioPendente
    })

  return (
    <div className="t2-santuario" data-periodo={periodo} data-comodo={comodoAtual}>
      <header className="t2-topbar is-framed">
        <div className="t2-pet-tabs" role="tablist" aria-label={t('tama.santuario.tabsAria')}>
          {pets.map((p, i) => {
            const c = getCriaturaById(p.criaturaId)
            const alerta = !petEstaFora(p) && (p.fome < 30 || p.higiene < 25 || p.diversao < 25)
            const fora = petEstaFora(p)
            return (
              <button
                key={p.uid}
                role="tab"
                aria-selected={i === activeIndex}
                className={`t2-pet-tab ${i === activeIndex ? 'is-active' : ''} ${alerta ? 'is-alert' : ''} ${fora ? 'is-away' : ''}`}
                style={{ '--pet-color': c.cor }}
                onClick={() => {
                  if (i !== activeIndex) {
                    sfx.swipe()
                    setActiveIndex(i)
                  }
                }}
              >
                <span>{fora ? '🌳' : c.emoji}</span>
                <span>{p.apelido || c.nome}</span>
                <small>{t('tama.santuario.nivelCurto', { nivel: p.vinculoNivel })}</small>
              </button>
            )
          })}
          {pets.length < 3 && (
            <button
              type="button"
              className="t2-pet-tab is-add"
              onClick={() => {
                sfx.clique()
                setScreen('selecao')
              }}
            >
              {t('tama.santuario.adotarMais', { count: pets.length })}
            </button>
          )}
        </div>

        <div className="t2-top-meta">
          <span className="t2-pill">{t(`tama.casa.${comodoAtual}`)} · {t(cenarioBase.key)}</span>
          <button
            type="button"
            className="t2-pill is-coin is-clickable"
            onClick={() => handleAction('mercado')}
            title={t('tama.mercado.titulo')}
          >
            🪙 {moedas}
          </button>
          <EconomiaTrabalhoHost />
          <EmpregosHost />
          <AlbumHost />
          {comodoAtual === 'sala' && (
            <button type="button" className="t2-pill is-clickable" onClick={() => setDecoracaoOpen(true)}>
              {t('tama.decorar.titulo')}
            </button>
          )}
          {[['assistente', 'ic-assistente'], ['conquistas', 'ic-conquistas']].map(([tela, icone]) => {
            const titulo = t(`tama.dock.${tela}`)
            return (
              <button key={tela} type="button" className="t2-btn-icon" title={titulo} aria-label={titulo}
                onClick={() => useTama2Store.getState().abrirConquistasUi(tela)}>
                <img className="t2-dock-icon" src={tamaAsset(`Icones/${icone}`)} alt="" />
              </button>
            )
          })}
          {platform.features.showQaTools && timeScale > 1 && (
            <span className="t2-pill is-speed">⚡ {timeScale}x</span>
          )}
          {gamepadName && <span className="t2-pad-badge">{t('tama.santuario.gamepadBadge')}</span>}
          <button
            type="button"
            className="t2-btn-icon"
            onClick={() => {
              sfx.clique()
              toggleQa()
            }}
            title={t('tama.santuario.opcoesTitle')}
            aria-label={t('tama.santuario.opcoesTitle')}
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Faixa de cômodos da casa */}
      <nav className="t2-rooms-bar" aria-label={t('tama.casa.aria')}>
        {TAMA_COMODOS.map((roomId) => {
          const atual = roomId === comodoAtual
          return (
            <button
              key={roomId}
              type="button"
              className={`t2-room-btn ${atual ? 'is-current' : ''}`}
              aria-current={atual ? 'location' : undefined}
              onClick={() => handleTrocarComodo(roomId)}
            >
              <span aria-hidden="true">{COMODO_ICONES[roomId]}</span>
              <span>{t(`tama.casa.${roomId}`)}</span>
            </button>
          )
        })}
      </nav>

      {ultimoToast && (
        <div className="t2-global-toast" role="status">
          {t(ultimoToast.key, ultimoToast.params)}
        </div>
      )}

      {mostrarPromptNotif && (
        <div className="t2-notif-banner">
          <div>
            <strong>{t('tama.notificacoesPrompt.titulo')}</strong>
            <p>{t('tama.notificacoesPrompt.texto')}</p>
          </div>
          <div className="t2-notif-actions">
            <button type="button" className="t2-btn-primary t2-btn-sm" onClick={handleAtivarNotifPrompt}>
              {t('tama.notificacoesPrompt.ativar')}
            </button>
            <button
              type="button"
              className="t2-btn-ghost t2-btn-sm"
              onClick={() => setNotificationsPrompted(true)}
            >
              {t('tama.notificacoesPrompt.agoraNao')}
            </button>
          </div>
        </div>
      )}

      {temCheckin && (
        <div className="t2-checkin-banner">
          <div className="t2-checkin-info">
            <strong>{t('tama.bonus.checkinTitulo', { dia: proxDia })}</strong>
            {premioHoje.itemBonus && <span>{t('tama.bonus.checkinDia7Extra')}</span>}
          </div>
          <button
            type="button"
            className="t2-btn-primary t2-btn-sm"
            onClick={() => {
              if (teach('checkin')) return
              const res = resgatarCheckinDiario()
              if (res) {
                sfx.moeda()
                if (res.itemBonus) sfx.itemNovo()
                platform.haptics.notification('success')
                spawnHeart('🎁')
              }
            }}
          >
            {t('tama.bonus.checkinBotao', { moedas: premioHoje.moedas })}
          </button>
        </div>
      )}

      <main className="t2-main-grid">
        <section
          className={`t2-stage ${travessia?.fase === 'fade' ? 'is-fading' : ''}`}
          style={{ '--stage-bg': `url(${cenarioImg})` }}
          aria-label={t('tama.santuario.palcoAria')}
          onClick={travessia ? pularTravessia : undefined}
        >
          {comodoAtual === 'sala' && <MoveisSala periodo={periodo} />}
          <div className="t2-stage-vignette" />
          <div className={`t2-stage-fade ${travessia?.fase === 'fade' ? 'is-on' : ''}`} aria-hidden="true" />

          <div className="t2-particles" aria-hidden="true">
            {hearts.map((h) => (
              <span key={h.id} className="t2-particle" style={{ '--px': `${h.x}%` }}>
                {h.emoji}
              </span>
            ))}
          </div>

          {falaAtual && (
            <div className="t2-speech-bubble" key={`${activePet.uid}-${activePet.falaAte}`}>
              <strong>{activeNome}:</strong> “{falaAtual}”
            </div>
          )}

          {petPasseandoAviso && (
            <div className="t2-away-banner" role="status">
              🌳 {t('tama.casa.fora', { nome: petPasseandoAviso.apelido || getCriaturaById(petPasseandoAviso.criaturaId).nome })}
            </div>
          )}

          <div className={`t2-stage-pets count-${petsVisiveis.length}`}>
            {petsVisiveis.map(({ pet: p, idx: i }) => {
              const isFocus = i === activeIndex
              const emTravessia = travessia?.petUid === p.uid
              const reacao = emTravessia ? 'andando' : resolverReacaoNatural(p, now)
              const flipX = emTravessia && travessia.dir < 0
              const walkCls = emTravessia
                ? travessia.fase === 'saindo'
                  ? travessia.dir < 0 ? 'is-walk-out-left' : 'is-walk-out-right'
                  : travessia.fase === 'entrando'
                    ? travessia.dir < 0 ? 'is-walk-in-right' : 'is-walk-in-left'
                    : ''
                : ''
              const c = getCriaturaById(p.criaturaId)
              const pNome = p.apelido || c.nome
              return (
                <div key={p.uid} className={`t2-stage-slot ${isFocus ? 'is-center' : 'is-side'} ${walkCls}`}>
                  <TamaSprite6x
                    criaturaId={p.criaturaId}
                    reacao={reacao}
                    size={isFocus ? 200 : 128}
                    active={isFocus}
                    flipX={flipX}
                    title={
                      isFocus
                        ? t('tama.santuario.dicaCarinhoTitle')
                        : t('tama.santuario.trocarPara', { nome: pNome })
                    }
                    onClick={() => {
                      if (travessia) { pularTravessia(); return }
                      if (isFocus) handleAction('carinho')
                      else {
                        sfx.swipe()
                        setActiveIndex(i)
                      }
                    }}
                    onDoubleClick={() => {
                      if (!travessia && isFocus) handleAction('cutucar')
                    }}
                  />
                  <span className="t2-slot-name">
                    {pNome} {isFocus ? '★' : ''}
                  </span>
                </div>
              )
            })}
          </div>

          {!ativoFora && (
            <div className="t2-stage-tip">
              {travessia
                ? t('tama.casa.pularCaminhada')
                : t('tama.santuario.dicaToque', { nome: activeNome })}
            </div>
          )}

          {atividade && !lesson && (
            <AtividadeInterativa
              modo={atividade.modo}
              itemId={atividade.itemId}
              pet={activePet}
              onConcluir={handleConcluirAtividade}
              onCancelar={handleCancelarAtividade}
            />
          )}
        </section>

        <aside className="t2-sidebar">
          <div className="t2-card-panel is-framed">
            <div className="t2-pet-header">
              <div>
                {editandoNome ? (
                  <form
                    className="t2-rename-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      renomearPet(activePet.uid, novoNome)
                      setEditandoNome(false)
                      sfx.sucesso()
                    }}
                  >
                    <input
                      type="text"
                      className="t2-rename-input"
                      value={novoNome}
                      maxLength={18}
                      placeholder={t('tama.bonus.renomearPlaceholder')}
                      onChange={(e) => setNovoNome(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="t2-btn-mini">
                      {t('tama.bonus.salvar')}
                    </button>
                    <button type="button" className="t2-btn-mini" onClick={() => setEditandoNome(false)}>
                      ✕
                    </button>
                  </form>
                ) : (
                  <div className="t2-pet-title-row">
                    <h2>
                      {activeCriatura.emoji} {activeNome}
                    </h2>
                    <button
                      type="button"
                      className="t2-btn-rename"
                      title={t('tama.bonus.renomearTitle')}
                      onClick={() => {
                        sfx.clique()
                        setNovoNome(activeNome)
                        setEditandoNome(true)
                      }}
                    >
                      ✏️
                    </button>
                  </div>
                )}
                <span className="t2-pers-tag" style={{ '--pet-color': activeCriatura.cor }}>
                  {t(`tama.tipos.${activeCriatura.tipo}`)}
                </span>
              </div>
              <button
                type="button"
                className="t2-btn-mini"
                onClick={() => {
                  sfx.clique()
                  setScreen('selecao')
                }}
              >
                {t('tama.santuario.trocarGrupo')}
              </button>
            </div>

            <div className="t2-bond-box">
              <div className="t2-stat-head">
                <span>{t('tama.santuario.amizadeNivel', { nivel: activePet.vinculoNivel })}</span>
                <strong>{t('tama.santuario.xpFormato', { xp: activePet.vinculoXp, meta: xpMeta })}</strong>
              </div>
              <div className="t2-stat-track is-framed">
                <div className="t2-stat-fill is-bond" style={{ '--stat-pct': `${xpPct}%` }} />
              </div>
            </div>

            <div className="t2-stats-list">
              <StatBar icon="🍖" label={t('tama.stats.fome')} value={activePet.fome} color="#F59E0B" />
              <StatBar icon="🎮" label={t('tama.stats.diversao')} value={activePet.diversao} color="#8B5CF6" />
              <StatBar icon="🛁" label={t('tama.stats.higiene')} value={activePet.higiene} color="#06B6D4" />
              <StatBar icon="⚡" label={t('tama.stats.energia')} value={activePet.energia} color="#10B981" />
            </div>
          </div>

          <div className="t2-card-panel is-framed">
            <h3 className="t2-panel-title">{t('tama.santuario.missoesTitulo')}</h3>
            <ul className="t2-missions">
              {(missoes || []).map((m) => (
                <li key={m.id} className={m.concluida ? 'is-done' : ''}>
                  <span>
                    {m.concluida ? '✅' : '⬜'} {t(`tama.missoes.${m.id}`)}
                  </span>
                  <strong>
                    {m.atual}/{m.meta}
                  </strong>
                </li>
              ))}
            </ul>
            <div className="t2-chest-wrap">
              {bauDiarioResgatado ? (
                <span className="t2-chest-done">{t('tama.missoes.bauAberto')}</span>
              ) : todasMissoesFeitas ? (
                <button
                  type="button"
                  className="t2-btn-primary t2-btn-full"
                  onClick={() => {
                    if (resgatarBauDiario()) {
                      sfx.bauAbrir()
                      sfx.levelUp()
                      platform.haptics.notification('success')
                      spawnHeart('🎁')
                    }
                  }}
                >
                  {t('tama.missoes.bauPronto', { moedas: BAU_DIARIO_RECOMPENSA.moedas })}
                </button>
              ) : (
                <span className="t2-chest-hint">{t('tama.missoes.bauFalta')}</span>
              )}
            </div>
          </div>
        </aside>
      </main>

      <footer className="t2-dock-wrap">
        <div className="t2-action-dock t2-action-dock-9">
          {ACOES.map((a, idx) => {
            const focused = inputMode !== 'pointer' && focusIndex === idx
            const label =
              a.id === 'mercado'
                ? t('tama.dock.mercado')
                : a.id === 'minigames'
                  ? t('tama.dock.minigames')
                  : a.id === 'dormir' && activePet.dormindo
                    ? t('tama.acoes.acordar')
                    : t(`tama.acoes.${a.id}`)
            const reward = socialReward(socialHistory, a.id, now)
            const waitMs = reward.remainingMs || reward.fullRewardMs || 0
            const seconds = Math.ceil(waitMs / 1000)
            const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
            const bloqueadoFora = ativoFora && a.id !== 'mercado'
            const bloqueadoDormindo = activePet.dormindo && (a.id === 'alimentar' || a.id === 'brincar' || a.id === 'banhar' || a.id === 'passear')
            const desabilitado = bloqueadoFora || bloqueadoDormindo || reward.remainingMs > 0
            return (
              <button
                key={a.id}
                type="button"
                className={`t2-action-btn ${a.id === 'mercado' || a.id === 'minigames' ? 'is-feature' : ''} ${focused ? 'is-focused' : ''} ${desabilitado ? 'is-dim' : ''}`}
                aria-disabled={desabilitado || undefined}
                onClick={() => handleAction(a.id)}
              >
                <img className="t2-dock-icon" src={tamaAsset(`Icones/acao-${a.id}`)} alt="" />
                <span className="t2-action-label">{label}</span>
                {!ativoFora && waitMs > 0 && (
                  <small className="t2-social-countdown">
                    {t(reward.remainingMs ? 'tama.tutorial.cooldown' : 'tama.tutorial.reduced', { time: countdown })}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        {(gamepadName || platform.features.showPointerHints) && (
          <div className="t2-input-hint">
            {platform.features.showPointerHints && <span className="t2-keyboard-hint">
              {t('tama.santuario.dicaTecladoBase')}
              {pets.length > 1 ? ` • ${t('tama.santuario.dicaTecladoTrocar')}` : ''}
            </span>}
            {gamepadName && <span>
              {t('tama.santuario.dicaGamepadBase')}
              {pets.length > 1 ? ` • ${t('tama.santuario.dicaGamepadTrocar')}` : ''}
            </span>}
          </div>
        )}
      </footer>

      <MercadoModal
        open={mercadoOpen && !lesson}
        onClose={() => setMercadoOpen(false)}
        onAtividade={(item) => handleAction(MERCADO_ACOES[item.categoria], { itemId: item.id })}
      />
      {lesson && <TamaTutorial lesson={lesson} onDismiss={closeLesson} />}
      <MinigamesModal open={Boolean(minigamesOpen) && !lesson} inicial={typeof minigamesOpen === 'string' ? minigamesOpen : null} onClose={() => setMinigamesOpen(false)} />
      <PasseioGuiado
        open={Boolean(passeioOpen) && !lesson}
        itemId={typeof passeioOpen === 'string' ? passeioOpen : undefined}
        onClose={() => setPasseioOpen(false)}
        onSozinho={(itemId) => iniciarSaidaPasseio(activePet, itemId)}
      />
      <EscondeEsconde periodo={periodo} />
      <ConquistasAssistente onTarefa={handleTarefaAssistente} />
      {decoracaoOpen && <Decoracao periodo={periodo} onClose={() => setDecoracaoOpen(false)} />}
    </div>
  )
}
