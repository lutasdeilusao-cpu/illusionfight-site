import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useReader } from '../../../../context/ReaderContext'
import PistasLab from './PistasLab'
import { LISTA_ADMIN } from './ficha'
import { KO_SLUGS } from './KoQueda'
import './batalhaLab.css'

// Testador de batalhas (só admin; no dev abre pra qualquer um), pra revisão do Isaias:
// todos os rivais (9 duelos + rivais das Veias), cada um com a luta completa
// (apresentação, VS, rounds, K.O.) e um painel pra ouvir a voz de cada lutador e o locutor.
const GRUNHIDOS = import.meta.glob('./grunhidos/*/*.mp3', { eager: true, query: '?url', import: 'default' })
const LOCUTOR = import.meta.glob('./locutor/en/*.mp3', { eager: true, query: '?url', import: 'default' })
const TIPOS = ['provoca', 'golpe', 'dor', 'ko']

const sonsDe = slug => Object.entries(GRUNHIDOS)
  .filter(([c]) => c.includes(`/grunhidos/${slug}/`))
  .map(([c, url]) => ({ nome: c.split('/').pop().replace('.mp3', ''), url }))
  .sort((a, b) => TIPOS.indexOf(a.nome.split('-')[0]) - TIPOS.indexOf(b.nome.split('-')[0]) || a.nome.localeCompare(b.nome))

function Sons({ titulo, sons, tocar, t }) {
  if (!sons.length) return <p className="bl-vazio">{t('games.ldi.batalha.testador.sem_voz', { quem: titulo })}</p>
  return (
    <section className="bl-sons">
      <h3>{titulo}</h3>
      <div>{sons.map(s => <button key={s.nome} type="button" onClick={() => tocar(s.url)}>{s.nome}</button>)}</div>
    </section>
  )
}

export default function BatalhaLab() {
  const { t } = useLanguage()
  const { perfil, carregando: loading } = useAuth()
  const isAdmin = perfil?.is_admin === true
  const { setReaderMode } = useReader()
  const [lutando, setLutando] = useState(false)
  const [oponente, setOponente] = useState(0)
  const audio = useRef(null)

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])

  const liberado = isAdmin || import.meta.env.VITE_DEBUG === 'true'
  if (loading && !liberado) return <div className="lp-page" />
  if (!liberado) return <div className="lp-page"><p className="rt-legenda">{t('games.ldi.batalha.restrito')}</p></div>

  const ficha = LISTA_ADMIN[oponente]
  if (lutando) return <PistasLab key={oponente} ficha={ficha} tutorial={ficha.inimigo === 9}
    onSair={() => setLutando(false)} onResultado={() => setLutando(false)} />

  const nome = id => t(`games.ldi.batalha.inimigos.${id}.nome`)
  const slug = String(KO_SLUGS[ficha.inimigo] || '').replace(/-\d$/, '')
  const tocar = url => { audio.current?.pause(); audio.current = new Audio(url); audio.current.play().catch(() => {}) }
  const locutor = Object.entries(LOCUTOR).map(([c, url]) => ({ nome: c.split('/').pop().replace('.mp3', ''), url }))

  return (
    <main className="lp-page bl-page">
      <h1>{t('games.ldi.batalha.testador.titulo')}</h1>
      <p className="bl-dica">{t('games.ldi.batalha.testador.dica', { n: LISTA_ADMIN.length })}</p>
      <ol className="bl-lista">
        {LISTA_ADMIN.map((f, i) => (
          <li key={`${f.inimigo}-${i}`}>
            <button type="button" aria-current={i === oponente || undefined} onClick={() => setOponente(i)}>
              <b>{String(i + 1).padStart(2, '0')}</b> {nome(f.inimigo)}
            </button>
          </li>
        ))}
      </ol>
      <div className="bl-painel">
        <h2>{nome(ficha.inimigo)}</h2>
        <button type="button" className="lp-primario" onClick={() => setLutando(true)}>{t('games.ldi.batalha.lutar')}</button>
        <Sons t={t} titulo={t('games.ldi.batalha.testador.voz_rival')} sons={sonsDe(slug)} tocar={tocar} />
        <Sons t={t} titulo={t('games.ldi.batalha.testador.voz_protagonista')} sons={sonsDe('protagonista')} tocar={tocar} />
        <Sons t={t} titulo={t('games.ldi.batalha.testador.locutor')} sons={locutor} tocar={tocar} />
      </div>
    </main>
  )
}
