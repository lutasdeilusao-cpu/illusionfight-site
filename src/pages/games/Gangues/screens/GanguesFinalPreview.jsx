import { useEffect, useState } from 'react'
import { useReader } from '../../../../context/ReaderContext'
import { useLanguage } from '../../../../context/LanguageContext'
import useGanguesI18n from '../hooks/useGanguesI18n'
import GanguesCutsceneFinal from './GanguesCutsceneFinal'
import GanguesCutscene from './GanguesCutscene'
import { CUTSCENE_INTRO } from '../data/cutscenes/intro'

// Só no servidor local (rota de desenvolvimento): a sala de cinema das
// cutscenes. Toca uma e, no fim (ou no Pular), volta pra lista.
// `?c=<id>` abre direto uma delas.
const CENAS = [
  { id: 'intro', nome: 'C1 · Intro — Marélia, ano 10', roteiro: CUTSCENE_INTRO },
  { id: 'moto', nome: 'C2 · Dois numa moto' },
  { id: 'ronda', nome: 'C3 · A Ronda' },
  { id: 'carvao', nome: 'C4.1 · Carvão — Fumaça' },
  { id: 'cobrador', nome: 'C4.2 · O Cobrador — O caderno' },
  { id: 'furabucho', nome: 'C4.3 · Fura-Bucho — A folga' },
  { id: 'ferrugem', nome: 'C4.4 · Ferrugem — O último andar' },
  { id: 'zefa', nome: 'C4.5 · A Fera — A merendeira' },
  { id: 'contador', nome: 'C4.6 · O Contador — A planilha' },
  { id: 'retalho', nome: 'C4.7 · O Retalho — A costura' },
  { id: 'final', nome: 'Final · Fim da primeira temporada', final: true },
]

export default function GanguesFinalPreview() {
  const pronto = useGanguesI18n()
  const { t } = useLanguage()
  const [cena, setCena] = useState(() => new URLSearchParams(window.location.search).get('c'))
  // igual ao jogo: esconde navbar, rodapé e avisos do portal
  const { setReaderMode } = useReader()
  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])
  if (!pronto) return null

  const voltar = () => setCena(null)
  const c = CENAS.find(x => x.id === cena && (x.final || x.roteiro))
  if (c?.final) return <GanguesCutsceneFinal t={t} onFim={voltar} />
  if (c) {
    const base = 'games.gangues.story.cutscene'
    const texto = k => (k === 'tocar' || k === 'pular') ? t(`${base}.${k}`) : t(`${base}.${c.id}.${k}`)
    return <GanguesCutscene roteiro={c.roteiro} texto={texto} onFim={voltar} />
  }
  return (
    <main className="gang-cinema">
      <h1 className="gang-cinema__titulo">Cutscenes</h1>
      <ul className="gang-cinema__lista">
        {CENAS.map(x => {
          const pronta = Boolean(x.final || x.roteiro)
          return (
            <li key={x.id}>
              <button type="button" className="gang-cinema__item" disabled={!pronta} onClick={() => setCena(x.id)}>
                <span>{x.nome}</span>
                <span className="gang-cinema__status">{pronta ? '▶' : 'em produção'}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
