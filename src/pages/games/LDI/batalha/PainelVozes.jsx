import { useRef } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { KO_SLUGS } from './KoQueda'
import './painelVozes.css'

// Painel do admin (menu de /games/ldi/luta/admin): ouve a voz do rival escolhido, a do protagonista
// e o locutor sem precisar lutar — pra revisão das vozes pelo Isaias.
const GRUNHIDOS = import.meta.glob('./grunhidos/*/*.mp3', { eager: true, query: '?url', import: 'default' })
const LOCUTOR = import.meta.glob('./locutor/en/*.mp3', { eager: true, query: '?url', import: 'default' })
const TIPOS = ['provoca', 'golpe', 'dor', 'ko']
const nomeDe = c => c.split('/').pop().replace('.mp3', '')
const sonsDe = slug => Object.entries(GRUNHIDOS)
  .filter(([c]) => c.includes(`/grunhidos/${slug}/`))
  .map(([c, url]) => ({ nome: nomeDe(c), url }))
  .sort((a, b) => TIPOS.indexOf(a.nome.split('-')[0]) - TIPOS.indexOf(b.nome.split('-')[0]) || a.nome.localeCompare(b.nome))
const LOCUTOR_SONS = Object.entries(LOCUTOR).map(([c, url]) => ({ nome: nomeDe(c), url }))

function Grupo({ titulo, sons, tocar, t }) {
  if (!sons.length) return <p className="pv-vazio">{t('games.ldi.batalha.testador.sem_voz', { quem: titulo })}</p>
  return (
    <section className="pv-grupo">
      <h3>{titulo}</h3>
      <div>{sons.map(s => <button key={s.nome} type="button" onClick={() => tocar(s.url)}>{s.nome}</button>)}</div>
    </section>
  )
}

export default function PainelVozes({ inimigo }) {
  const { t } = useLanguage()
  const audio = useRef(null)
  const tocar = url => { audio.current?.pause(); audio.current = new Audio(url); audio.current.play().catch(() => {}) }
  const slug = String(KO_SLUGS[inimigo] || '').replace(/-\d$/, '')
  return (
    <details className="pv-painel">
      <summary>{t('games.ldi.batalha.testador.titulo')}</summary>
      <Grupo t={t} titulo={t('games.ldi.batalha.testador.voz_rival')} sons={sonsDe(slug)} tocar={tocar} />
      <Grupo t={t} titulo={t('games.ldi.batalha.testador.voz_protagonista')} sons={sonsDe('protagonista')} tocar={tocar} />
      <Grupo t={t} titulo={t('games.ldi.batalha.testador.locutor')} sons={LOCUTOR_SONS} tocar={tocar} />
    </details>
  )
}
