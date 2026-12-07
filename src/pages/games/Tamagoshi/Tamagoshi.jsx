import { useEffect } from 'react'
import { TAMA_VERSION } from '../../../config/version'
import { useReader } from '../../../context/ReaderContext'
import { useLanguage } from '../../../context/LanguageContext'
import { platform } from '../../../platform'
import { useTama2Store } from './store/useTama2Store'
import { setTamaSfxEnabled } from './sfx'
import { sincronizarNotificacoesTama } from './engine/tamaNotifications'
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
        useTama2Store.getState().tick()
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
      {screen === 'titulo' && <Titulo2 />}
      {screen === 'selecao' && <Selecao2 />}
      {screen === 'santuario' && pets.length > 0 && <Santuario2 />}
      <OpcoesModal />
    </div>
  )
}
