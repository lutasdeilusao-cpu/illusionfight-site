import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { TAMA_VERSION } from '../../../config/version'
import { useReader } from '../../../context/ReaderContext'
import BackToGamesBtn from '../../../components/BackToGamesBtn/BackToGamesBtn'
import { useTama2Store } from './store/useTama2Store'
import Selecao2 from './screens/Selecao2'
import Santuario2 from './screens/Santuario2'
import QaHudModal from './components/QaHudModal'
import './Tama2.css'

console.log(`[TAMA 2.0] versão carregada: ${TAMA_VERSION}`)

export default function Tamagoshi() {
  const { setReaderMode } = useReader()
  const navigate = useNavigate()
  const { screen, pets, setScreen } = useTama2Store()

  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  useEffect(() => {
    if (screen === 'santuario' && pets.length === 0) {
      setScreen('selecao')
    }
  }, [screen, pets.length, setScreen])

  return (
    <div className="t2-root">
      {screen === 'selecao' || pets.length === 0 ? <Selecao2 /> : <Santuario2 />}
      <QaHudModal />
      <BackToGamesBtn onClick={() => navigate('/games')} />
    </div>
  )
}
