import { useEffect } from 'react'
import { TAMA_VERSION } from '../../../config/version'
import { useReader } from '../../../context/ReaderContext'
import { useLanguage } from '../../../context/LanguageContext'
import { platform } from '../../../platform'
import { useTama2Store } from './store/useTama2Store'
import { setTamaSfxEnabled } from './sfx'
import { sincronizarNotificacoesTama } from './engine/tamaNotifications'
import { iniciarTamaAnalytics, trackTama } from './engine/tamaAnalytics'
import Titulo2 from './screens/Titulo2'
import Selecao2 from './screens/Selecao2'
import Santuario2 from './screens/Santuario2'
import OpcoesModal from './components/OpcoesModal'
import './Tama2.css'
import './Tama2Extras.css'

console.log(`[TAMA 2.0] versão carregada: ${TAMA_VERSION}`)

export default function Tamagoshi() {
  const { setReaderMode } = useReader()
  const { t, locale } = useLanguage()
  const {
    screen,
    pets,
    soundEnabled,
    notificationsEnabled,
    qaOpen,
    streakFreezeNotice,
    dismissStreakFreezeNotice,
    setScreen,
    setQaOpen,
    verificarNovoDia,
    focarPetPorUid,
  } = useTama2Store()

  useEffect(() => {
    setReaderMode(true)
    verificarNovoDia()
    return () => setReaderMode(false)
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

  useEffect(() => {
    setTamaSfxEnabled(soundEnabled)
  }, [soundEnabled])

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
  useEffect(() => {
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }, [notificationsEnabled, pets.length, locale, t])

  // Botao Voltar fisico/gesto do Android
  useEffect(() => {
    if (!platform.features.supportsHardwareBack) return
    return platform.navigation.onBackButton(() => {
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
        setScreen('titulo')
        return true
      }
      if (platform.features.supportsAppExit) {
        platform.navigation.exitApp()
        return true
      }
      return false
    })
  }, [qaOpen, screen, pets.length, setQaOpen, setScreen])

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
      {screen === 'titulo' && <Titulo2 />}
      {screen === 'selecao' && <Selecao2 />}
      {screen === 'santuario' && pets.length > 0 && <Santuario2 />}
      <OpcoesModal />
    </div>
  )
}
