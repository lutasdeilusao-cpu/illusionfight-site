import { arteJack } from './arte'
import { bloqueioLocal, destinoLiberado, localDisponivel } from './engine'
import { CIDADES, IDS_CIDADES, LOCAL_DA_TAREFA } from './world'
import { ALBUM, MARCOS_ALBUM, progressoMarcoAlbum } from './album'
import { MISSOES } from './missoes'
import { PREDIOS_CERVEJA } from './cervejas'
import { textoBloqueio } from './text'
import Datilo from './Datilo'

const TEXTOS_MISSAO = {
  vitorias: 'missaoVitorias', rival: 'missaoRival', nivel: 'missaoNivel', material: 'missaoMaterial',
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
    if (grupos.length === 6) break
  }
  return grupos
}

// Pasta de caso: fotos dos lugares conhecidos, o alvo atual no fio vermelho e as anotações do Jack.
export default function Diario({ estado, objetivo, nomeObjetivo, t, dica, eventoNome, duracao, nomeLocal, parado, agir, descricao }) {
  const alvo = LOCAL_DA_TAREFA[objetivo]
  const conhecidos = IDS_CIDADES.flatMap(cidade => {
    if (!destinoLiberado(estado, cidade)) return []
    const vista = { ...estado, cidade }
    return CIDADES[cidade].locais.filter(local => localDisponivel(vista, local))
  })
  const fotos = [...new Set([...(alvo ? [alvo] : []), ...conhecidos])].slice(0, 6)
  const registros = agrupar(estado.eventos)
  const motivoAlvo = alvo && textoBloqueio(bloqueioLocal(estado, alvo), t)
  return (
    <section className="jdb-pasta" aria-labelledby="jdb-pasta-t">
      <h2 id="jdb-pasta-t" className="jdb-sr">{t('diario')}</h2>
      <div className="jdb-pasta-mural">
        {fotos.map(local => (
          <figure key={local} className="jdb-foto" data-alvo={local === alvo}>
            <img src={arteJack(Object.hasOwn(PREDIOS_CERVEJA, local) ? `predio-${local}` : `lugar-${local}`) ?? arteJack('nav-mapa')} alt="" />
            <figcaption>{nomeLocal(local)}</figcaption>
          </figure>
        ))}
      </div>
      <article className="jdb-pasta-alvo">
        <small>{t('atual')}</small>
        <h3>{nomeObjetivo(objetivo, t)}</h3>
        <Datilo texto={dica(objetivo) || t('final')} parado={parado} />
        {motivoAlvo && <p className="jdb-motivo">{motivoAlvo}</p>}
      </article>
      <Missoes estado={estado} t={t} agir={agir} key={estado.cidade} />
      <Album estado={estado} t={t} descricao={descricao} />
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

function Missoes({ estado, t, agir }) {
  const { progresso, concluidas } = estado.missoes
  return (
    <section className="jdb-pasta-progresso" aria-labelledby="jdb-missoes-t">
      <h3 id="jdb-missoes-t">{t('missoes')}</h3>
      {IDS_CIDADES.filter(bairro => destinoLiberado(estado, bairro)).map(bairro => {
        const doBairro = MISSOES.filter(missao => missao.bairro === bairro)
        const recebidas = doBairro.filter(({ id }) => concluidas[id]).length
        return (
          <details key={bairro} open={bairro === estado.cidade}>
            <summary onClick={naoReverterNoDuploClique}>{t(bairro)} · {recebidas}/{doBairro.length}</summary>
            <ul>
              {doBairro.map(({ id, tipo, alvo, total, xp, premio, item, personagem }) => {
                const atual = progresso[id] ?? 0
                const objetivo = t(personagem ? 'missaoNivelPersonagem' : TEXTOS_MISSAO[tipo]).replace('{total}', total)
                  .replace('{membro}', personagem ? t(`membro-${personagem}`) : '')
                  .replace('{alvo}', alvo == null ? '' : t(tipo === 'rival' ? `g${alvo}` : alvo))
                const recompensas = [`+${xp} XP`, ...valores(premio, t), ...(item ? [t(item)] : [])]
                return (
                  <li key={id} className="jdb-pasta-missao">
                    <p>{objetivo} <strong>{atual}/{total}</strong></p>
                    <small>{recompensas.join(' · ')}</small>
                    {concluidas[id]
                      ? <p>{t('missaoRecebida')}</p>
                      : <button type="button" className="jdb-preview-principal" data-jdb-receber-missao={id} disabled={atual < total}
                          onClick={() => agir('receberMissao', id)}>{t('receberMissao')}</button>}
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </section>
  )
}

function valores(premio = {}, t) {
  return Object.entries(premio).map(([id, n]) => `+${n} ${t(id)}`)
}

function naoReverterNoDuploClique(evento) {
  if (evento.detail > 1) evento.preventDefault()
}

function Album({ estado, t, descricao }) {
  const { rivais, marcos } = estado.album
  const fichas = Object.entries(ALBUM)
  return (
    <details className="jdb-pasta-progresso">
      <summary>{t('albumRivais')} · {Object.keys(rivais).length}/{fichas.length}</summary>
      {IDS_CIDADES.filter(bairro => destinoLiberado(estado, bairro)).map(bairro => {
        const locais = fichas.filter(([, ficha]) => ficha.bairro === bairro)
        const derrotados = locais.filter(([id]) => rivais[id])
        return (
          <details key={bairro}>
            <summary onClick={naoReverterNoDuploClique}>{t(bairro)} · {derrotados.length}/{locais.length}</summary>
            <ul>
              {!derrotados.length && <li>{t('semRivaisNoBairro')}</li>}
              {derrotados.map(([id]) => (
                <li key={id}><strong>{t(`g${id}`)}</strong><small>{descricao(`g${id}`)}</small></li>
              ))}
            </ul>
          </details>
        )
      })}
      <details>
        <summary>{t('albumMarcos')} · {Object.keys(marcos).length}/{MARCOS_ALBUM.length}</summary>
        <ul>
          {MARCOS_ALBUM.map(marco => (
            <li key={marco.id}>
              {marco.bairro ? t(marco.bairro) : marco.cargo ? t(`${marco.cargo}Album`) : t('albumTotal')}
              {' · '}{progressoMarcoAlbum(rivais, marco)}/{marco.total}
              <small>{marcos[marco.id] ? t('missaoRecebida') : valores(marco.premio, t).join(' · ')}</small>
            </li>
          ))}
        </ul>
      </details>
    </details>
  )
}
