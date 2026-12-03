// Laboratório dos jogos do Lendas (/games/ldi/jogos): joga qualquer jogo de
// qualquer Veia direto, sem passar pela história. Só admin; no dev abre pra todos.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useReader } from '../../../../context/ReaderContext'
import { JOGOS, CATALOGO } from '.'
import { useNavegacaoLendas, focarPrimeiro } from '../controle/lendasControle'
import '../Lendas.css'
import '../styles/kit.css'
import '../styles/jogo.css'
import './lab.css'

export default function JogosLab() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { perfil, carregando } = useAuth()
  const { setReaderMode } = useReader()
  const [jogando, setJogando] = useState(null)
  const [resultado, setResultado] = useState(null)
  useNavegacaoLendas()
  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])
  useEffect(() => { if (!jogando) { const tm = setTimeout(() => focarPrimeiro(), 200); return () => clearTimeout(tm) } }, [jogando])

  const liberado = perfil?.is_admin === true || import.meta.env.VITE_DEBUG === 'true'
  if (carregando && !liberado) return <div className="ld-lab" />
  if (!liberado) return <div className="ld-lab"><p className="ld-lab__nota">{t('games.ldi.batalha.restrito')}</p></div>

  if (jogando) {
    const Jogo = JOGOS[jogando.tipo]
    return <Jogo t={t} caso={jogando.id} onFim={res => { setResultado({ ...res, nome: rotulo(jogando) }); setJogando(null) }} />
  }
  function rotulo(j) { return `${t(`games.ldi.jogos.tipos.${j.tipo}`)} · ${t(`games.ldi.jogos.${j.tipo}.${j.id}.titulo`)}` }

  return (
    <div className="ld-lab">
      <div className="lk-painel ld-lab__caixa">
        <h1 className="ld-lab__titulo">{t('games.ldi.jogos.lab')}</h1>
        {resultado && (
          <p className={`ld-lab__res${resultado.ok ? ' is-ok' : ''}`}>
            {resultado.nome}: {t(resultado.ok ? 'games.ldi.jogos.lab_venceu' : 'games.ldi.jogos.lab_perdeu')}
            {resultado.flags?.length ? ` · ${resultado.flags.join(', ')}` : ''}
          </p>
        )}
        <div className="ld-lab__lista">
          {CATALOGO.filter(j => JOGOS[j.tipo]).map(j => (
            <button key={`${j.tipo}-${j.id}`} type="button" className="lk-botao" onClick={() => { setResultado(null); setJogando(j) }}>
              <span className="ld-lab__veia">{t(`games.ldi.veias.${j.veia}.nome`)}</span>{rotulo(j)}
            </button>
          ))}
        </div>
        <button type="button" className="lk-botao lk-botao--papel" onClick={() => navigate('/games/ldi')}>{t('games.ldi.jogo.sair')}</button>
      </div>
    </div>
  )
}
