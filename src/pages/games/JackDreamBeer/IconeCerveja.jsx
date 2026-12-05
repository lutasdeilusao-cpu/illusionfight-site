import { arteJack } from './arte'
import { CERVEJAS } from './cervejas'
import './Cervejas.css'

export const TIPOS_POR_MOEDA = Object.fromEntries(Object.entries(CERVEJAS).map(([id, moeda]) => [moeda, id]))

export function IconeCerveja({ moeda, t }) {
  const tipo = TIPOS_POR_MOEDA[moeda]
  const imagem = arteJack(`cerveja-${tipo}`)
  return (
    <span className="jdb-icone-cerveja" data-cerveja={tipo} aria-hidden="true">
      {imagem ? <img src={imagem} alt="" /> : t(`sigla-${tipo}`)}
    </span>
  )
}

export function IconeMoeda({ moeda, t }) {
  if (Object.hasOwn(TIPOS_POR_MOEDA, moeda)) return <IconeCerveja moeda={moeda} t={t} />
  const imagem = arteJack(moeda === 'fragmentosChefe' ? 'icone-fragmentos' : `icone-${moeda}`)
  return imagem ? <img src={imagem} alt="" /> : null
}
