import { useEffect } from 'react'
import { TAMA_VERSION } from '../../../config/version'
import { useReader } from '../../../context/ReaderContext'
import { useLanguage } from '../../../context/LanguageContext'
import { useRadio } from '../../../components/RadioNina/RadioNinaContext'
import { platform } from '../../../platform'
import { useTama2Store } from './store/useTama2Store'
import { pararTudoTamaAudio, setTamaAudioConfig, setTamaAudioContexto } from './engine/tamaAudio'
import { sincronizarNotificacoesTama } from './engine/tamaNotifications'
import { iniciarTamaAnalytics, trackTama } from './engine/tamaAnalytics'
import Titulo2 from './screens/Titulo2'
import Selecao2 from './screens/Selecao2'
import Santuario2 from './screens/Santuario2'
import OpcoesModal from './components/OpcoesModal'
import { TamaSavesRuntime } from './components/TamaSavesPanel'
import CreditosModal from './components/CreditosModal'
import './Tama2.css'
import './Tama2Extras.css'
import './i18n/Tama2Idioma.css'
import { TamaIdiomaProvider } from './i18n/tamaIdioma'

console.log(`[TAMA 2.0] versão carregada: ${TAMA_VERSION}`)

function TamagoshiJogo() {
  const { setReaderMode } = useReader()
  const { t, locale } = useLanguage()
  const radio = useRadio()
  const {
    screen,
    pets,
    soundEnabled,
    volumeMusica,
    volumeEfeitos,
    somFundo,
    notificationsEnabled,
    qaOpen,
    creditosOpen,
    streakFreezeNotice,
    dismissStreakFreezeNotice,
    setScreen,
    setQaOpen,
    setCreditosOpen,
    verificarNovoDia,
    focarPetPorUid,
  } = useTama2Store()

  useEffect(() => {
    setReaderMode(true)
    verificarNovoDia()
    return () => {
      setReaderMode(false)
      pararTudoTamaAudio()
    }
  }, [setReaderMode, verificarNovoDia])

  // Estatísticas de uso (só no app nativo): sessão, telas e subida de nível.
  useEffect(() => {
    const parar = iniciarTamaAnalytics({ ativoInicial: useTama2Store.getState().estatisticasAtivas })
    const desinscrever = useTama2Store.subscribe((novo, antigo) => {
      if (novo.screen !== antigo.screen) trackTama('screen_view', { tela: novo.screen })
      if (novo.pets !== antigo.pets) {
        for (const p of novo.pets) {
          const antes = antigo.pets.find((x) => x.uid === p.uid)
          if (antes && p.vinculoNivel > antes.vinculoNivel) trackTama('level_up', { pet: p.criaturaId, nivel: p.vinculoNivel })
        }
      }
    })
    trackTama('screen_view', { tela: useTama2Store.getState().screen })
    return () => {
      desinscrever()
      parar()
    }
  }, [])

  // Sincroniza configurações de áudio (SFX, volumes, som de fundo Ambiente vs Rádio Nina)
  useEffect(() => {
    setTamaAudioConfig({
      soundEnabled,
      volumeMusica,
      volumeEfeitos,
      somFundo,
      radioTocando: radio.tocando,
    })
  }, [soundEnabled, volumeMusica, volumeEfeitos, somFundo, radio.tocando])

  // Sincroniza contexto de música calma de menu (título/seleção) vs gameplay (santuário)
  useEffect(() => {
    const emGameplay = screen === 'santuario' && pets.length > 0
    setTamaAudioContexto(emGameplay ? 'gameplay' : 'menu')
  }, [screen, pets.length])

  useEffect(() => {
    if (screen === 'santuario' && pets.length === 0) {
      setScreen('selecao')
    }
  }, [screen, pets.length, setScreen])

  // Sincroniza notificacoes locais quando vai para background ou volta
  useEffect(() => {
    const offState = platform.lifecycle.onAppStateChange(({ isActive }) => {
      if (!isActive) {
        sincronizarNotificacoesTama(useTama2Store.getState(), t)
      } else {
        verificarNovoDia()
        if (useTama2Store.getState().screen !== 'santuario') useTama2Store.getState().tick()
      }
    })
    const offTap = platform.notifications.onTap((payload) => {
      if (payload?.petUid) {
        focarPetPorUid(payload.petUid)
      }
    })
    return () => {
      offState()
      offTap()
    }
  }, [t, locale, verificarNovoDia, focarPetPorUid])

  // Reagenda notificacoes ao alterar preferencia ou lista de pets
  const petUids = pets.map(({ uid }) => uid).join(',')
  useEffect(() => {
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }, [notificationsEnabled, petUids, locale, t])

  // Botao Voltar fisico/gesto do Android — no Santuario nao leva direto ao titulo
  useEffect(() => {
    if (!platform.features.supportsHardwareBack) return
    return platform.navigation.onBackButton(() => {
      if (creditosOpen) {
        setCreditosOpen(false)
        return true
      }
      if (qaOpen) {
        setQaOpen(false)
        return true
      }
      if (screen === 'selecao') {
        setScreen(pets.length > 0 ? 'santuario' : 'titulo')
        return true
      }
      if (screen === 'santuario') {
        if (document.querySelector('.t2-tutorial[open]')) return false
        setQaOpen(true)
        return true
      }
      if (platform.features.supportsAppExit) {
        platform.navigation.exitApp()
        return true
      }
      return false
    })
  }, [creditosOpen, qaOpen, screen, pets.length, setCreditosOpen, setQaOpen, setScreen])

  return (
    <div className={`t2-root ${platform.isNative ? 'is-native' : ''}`}>
      {streakFreezeNotice && (
        <aside className="t2-streak-notice">
          <span role="status">{t('tama.tutorial.streakSaved')}</span>
          <button type="button" className="t2-btn-ghost" onClick={dismissStreakFreezeNotice}>
            {t('tama.tutorial.continue')}
          </button>
        </aside>
      )}
      {import.meta.env.VITE_ENABLE_TAMA_CLOUD === 'true' && <TamaSavesRuntime />}
      {screen === 'titulo' && <Titulo2 />}
      {screen === 'selecao' && <Selecao2 />}
      {screen === 'santuario' && pets.length > 0 && <Santuario2 />}
      <OpcoesModal />
      <CreditosModal open={creditosOpen} onClose={() => setCreditosOpen(false)} />
    </div>
  )
}

export default function Tamagoshi() {
  return (
    <TamaIdiomaProvider>
      <TamagoshiJogo />
    </TamaIdiomaProvider>
  )
}
