import { useEffect } from 'react'
import { TAMA_VERSION } from '../../../config/version'
import { useReader } from '../../../context/ReaderContext'
import { useTama2Store } from './store/useTama2Store'
import Titulo2 from './screens/Titulo2'
import Selecao2 from './screens/Selecao2'
import Santuario2 from './screens/Santuario2'
import OpcoesModal from './components/OpcoesModal'
import './Tama2.css'

console.log(`[TAMA 2.0] versão carregada: ${TAMA_VERSION}`)

export default function Tamagoshi() {
  const { setReaderMode } = useReader()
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
      {screen === 'titulo' && <Titulo2 />}
      {screen === 'selecao' && <Selecao2 />}
      {screen === 'santuario' && pets.length > 0 && <Santuario2 />}
      <OpcoesModal />
    </div>
  )
}
