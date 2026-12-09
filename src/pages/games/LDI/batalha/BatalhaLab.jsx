import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useReader } from '../../../../context/ReaderContext'
import PistasLab from './PistasLab'
import { DUELOS } from './pistas'

// Laboratório da luta rítmica (só admin; no dev abre pra qualquer um):
// escolhe o oponente da campanha e testa a luta dele.
export default function BatalhaLab() {
  const { t } = useLanguage()
  const { perfil, carregando: loading } = useAuth()
  const isAdmin = perfil?.is_admin === true
  const { setReaderMode } = useReader()
  const [lutando, setLutando] = useState(false)
  const [oponente, setOponente] = useState(0)

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])

  const liberado = isAdmin || import.meta.env.VITE_DEBUG === 'true'
  if (loading && !liberado) return <div className="lp-page" />
  if (!liberado) return <div className="lp-page"><p className="rt-legenda">{t('games.ldi.batalha.restrito')}</p></div>

  // admin vai pra tela bonita do duelo com todos os rivais + painel de vozes (Isaias, 08/12/2026)
  if (isAdmin) return <Navigate to="/games/ldi/luta/admin" replace />
  if (lutando) return <PistasLab ficha={DUELOS[oponente]} tutorial={DUELOS[oponente].inimigo === 9}
    onSair={() => setLutando(false)} onResultado={() => setLutando(false)} />

  return (
    <main className="lp-page">
      <h1>{t('games.ldi.batalha.lab')}</h1>
      <label htmlFor="ldi-oponente">{t('games.ldi.batalha.oponente')}</label>
      <select id="ldi-oponente" value={oponente} onChange={e => setOponente(Number(e.target.value))}>
        {DUELOS.map((duelo, i) => (
          <option key={duelo.inimigo} value={i}>{t(`games.ldi.batalha.inimigos.${duelo.inimigo}.nome`)}</option>
        ))}
      </select>
      <button type="button" className="lp-primario" onClick={() => setLutando(true)}>{t('games.ldi.batalha.lutar')}</button>
    </main>
  )
}
