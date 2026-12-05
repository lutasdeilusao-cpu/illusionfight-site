import { arteJack } from './arte'

const SELOS = {
  concluida: 'nav-atividades',
  viagem: 'nav-viagem',
  marco: 'nav-diario',
  compra: 'nav-bolsa',
  derrota: 'acao-guardar',
  retirada: 'acao-guardar',
  interrompida: 'nav-atividades',
}

function agrupar(eventos) {
  const grupos = []
  for (const evento of eventos) {
    const ultimo = grupos.at(-1)
    if (evento.tipo === 'concluida' && ultimo?.tipo === evento.tipo && ultimo.alvo === evento.alvo) {
      ultimo.total += evento.total ?? 1
    } else {
      grupos.push({ ...evento, total: evento.total ?? 1 })
    }
    if (grupos.length === 8) break
  }
  return grupos
}

export default function Diario({ estado, objetivo, nomeObjetivo, t, dica, eventoNome, duracao }) {
  const registros = agrupar(estado.eventos)
  const imagem = arteJack(`local-${objetivo}`) ?? arteJack(`${estado.cidade}-noite`)
  return (
    <section className="jdb-diario" aria-labelledby="jdb-diario-titulo">
      <header className="jdb-diario-topo">
        <img src={arteJack('nav-diario')} alt="" />
        <h2 id="jdb-diario-titulo">{t('diario')}</h2>
      </header>
      <article className="jdb-diario-objetivo">
        <img src={imagem} alt="" />
        <div>
          <small>{t('atual')}</small>
          <h3>{nomeObjetivo(objetivo, t)}</h3>
          <p>{dica(objetivo)}</p>
        </div>
      </article>
      <ol className="jdb-diario-registros">
        {registros.map((evento, i) => (
          <li key={`${evento.segundos}-${i}`}>
            <img src={arteJack(SELOS[evento.tipo] ?? 'nav-diario')} alt="" />
            <div><small>{eventoNome(evento)}</small><strong>{nomeObjetivo(evento.alvo, t)}</strong></div>
            {evento.total > 1 && <span className="jdb-diario-repeticoes">×{evento.total}</span>}
            <time>{duracao(evento.segundos)}</time>
          </li>
        ))}
      </ol>
    </section>
  )
}
