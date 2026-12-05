import { arteJack } from './arte'
import { destinoLiberado, localDisponivel } from './engine'
import { CIDADES, IDS_CIDADES, LOCAL_DA_TAREFA } from './world'
import Datilo from './Datilo'


function agrupar(eventos) {
  const grupos = []
  for (const evento of eventos) {
    const ultimo = grupos.at(-1)
    if (evento.tipo === 'concluida' && ultimo?.tipo === evento.tipo && ultimo.alvo === evento.alvo) {
      ultimo.total += evento.total ?? 1
    } else {
      grupos.push({ ...evento, total: evento.total ?? 1 })
    }
    if (grupos.length === 6) break
  }
  return grupos
}

// Pasta de caso: fotos dos lugares conhecidos, o alvo atual no fio vermelho e as anotações do Jack.
export default function Diario({ estado, objetivo, nomeObjetivo, t, dica, eventoNome, duracao, nomeLocal, parado }) {
  const alvo = LOCAL_DA_TAREFA[objetivo]
  const conhecidos = IDS_CIDADES.flatMap(cidade => {
    if (!destinoLiberado(estado, cidade)) return []
    const vista = { ...estado, cidade }
    return CIDADES[cidade].locais.filter(local => localDisponivel(vista, local))
  })
  const fotos = [...new Set([...(alvo ? [alvo] : []), ...conhecidos])].slice(0, 6)
  const registros = agrupar(estado.eventos)
  return (
    <section className="jdb-pasta" aria-labelledby="jdb-pasta-t">
      <h2 id="jdb-pasta-t" className="jdb-sr">{t('diario')}</h2>
      <div className="jdb-pasta-mural">
        {fotos.map((local, i) => (
          <figure key={local} className="jdb-foto" data-alvo={local === alvo} style={{ '--giro': `${(i % 3 - 1) * 4}deg` }}>
            <img src={arteJack(`lugar-${local}`)} alt="" />
            <figcaption>{nomeLocal(local)}</figcaption>
          </figure>
        ))}
      </div>
      <article className="jdb-pasta-alvo">
        <small>{t('atual')}</small>
        <h3>{nomeObjetivo(objetivo, t)}</h3>
        <Datilo texto={dica(objetivo) || t('final')} parado={parado} />
      </article>
      <ol className="jdb-pasta-notas">
        {registros.map((evento, i) => (
          <li key={`${evento.segundos}-${i}`}>
            <time>{duracao(evento.segundos)}</time>
            <span>{eventoNome(evento)} · {nomeObjetivo(evento.alvo, t)}{evento.total > 1 ? ` ×${evento.total}` : ''}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
