import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { JACK_PREVIEW_VERSION } from '../../../config/version'
import { useAuth } from '../../../context/AuthContext'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import {
  destinoLiberado, eNoite, interacaoLocal, localDisponivel, novaPartida,
  proximoHorario, rotaLiberada, tarefaAtual, taxaDeProducao, VELOCIDADES,
} from './engine'
import { CIDADES, IDS_CIDADES, ITENS, LOCAIS_DAS_ROTAS, ROTAS, SERVICOS } from './world'
import { linguagem } from './text'
import MapaSvg from './MapaSvg'
import { arteJack } from './arte'
import useEntradaPreview from './useEntradaPreview'
import useJornada, { SLOT_ACELERADO } from './useJornada'
import './JackPreview.css'

const TELAS = ['mapa', 'viagem', 'atividades', 'bolsa', 'diario', 'menu']
const LOJAS = { paje: ['fermentador', 'mochila'], guiche: ['engradado'], porto: ['sobretudo'] }

function IconeRecurso({ moeda }) {
  const imagem = arteJack(`icone-${moeda}`)
  return imagem ? <img className="jdb-preview-recurso" src={imagem} alt="" width="20" height="20" /> : null
}

function duracao(segundos) {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}

function valores(objeto, t) {
  return Object.entries(objeto).map(([moeda, valor]) => `${valor} ${t(moeda)}`).join(' · ')
}

function nomeObjetivo(id, t) {
  return id === 'torre' ? t('restaurarTorre') : t(id)
}

function OpcoesVelocidade({ velocidade, t, agir }) {
  return (
    <div className="jdb-preview-velocidades" role="group" aria-label={t('velocidade')}>
      {VELOCIDADES.map(id => (
        <button key={id} type="button" aria-pressed={velocidade === id}
          onClick={() => agir('velocidade', id)}>{id}×</button>
      ))}
    </div>
  )
}

export default function JackPreview() {
  const { locale } = useLanguage()
  const { setReaderMode } = useReader()
  const { t, descricao, dica, nomeLocal } = useMemo(() => linguagem(locale), [locale])
  const { user } = useAuth()
  const { estado, slot, acelerada, agir, abrir, sair, salvar, carregar, registros, status } = useJornada(user?.id)
  const [mostrarDica, setMostrarDica] = useState(false)
  const container = useRef(null)
  const { tela, velocidade, segundos, cidade, local, saldo } = estado
  const ativo = slot !== null
  const noite = eNoite(segundos)
  const objetivo = tarefaAtual(estado)
  const acaoLocal = interacaoLocal(estado)
  const capa = arteJack('abertura')
  const interior = arteJack(`local-${local}`)
  const retrato = arteJack({ paje: 'retrato-paje', torre: 'retrato-analista', ilha: 'retrato-kronos' }[local] ?? 'retrato-jack')
  const viajar = id => {
    agir('viajar', id)
    agir('tela', 'mapa')
  }

  useEntradaPreview(container)
  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  function mostrarRota(id) {
    const atividade = estado.rotas[id]
    const rodadas = estado.concluidas[id] ?? 0
    const tempo = atividade?.proximo == null ? null : atividade.proximo - segundos
    const rota = ROTAS[id]
    return (
      <article className="jdb-preview-linha" key={id}>
        <div>
          <h3>{t(id)}</h3>
          <p>{duracao(rota.duracao)} · {valores(rota.premio, t) || t('final')}</p>
          {Object.keys(rota.custo).length > 0 && <small>− {valores(rota.custo, t)}</small>}
          {atividade && <p>{t(atividade.estado)}{atividade.auto ? ` · ${t('automatica')}` : ''}{tempo !== null ? ` · ${duracao(tempo)}` : ''}</p>}
        </div>
        {rotaLiberada(estado, id) && (
          <div className="jdb-preview-acoes">
            <button type="button" disabled={tempo !== null} onClick={() => agir('rota', id)}>{t('iniciarRota')}</button>
            {rodadas > 0 && id !== 'ilha' && (
              <button type="button" aria-pressed={!!atividade?.auto}
                onClick={() => agir('auto', id)}>{t(atividade?.auto ? 'desligarAuto' : 'ligarAuto')}</button>
            )}
          </div>
        )}
      </article>
    )
  }

  function mostrarCompra(id) {
    const item = ITENS[id] ?? SERVICOS[id]
    const adquirido = !!estado.itens[id] || !!estado.flags[id]
    const bloqueado = adquirido || saldo[item.moeda] < item.preco
    return (
      <article className="jdb-preview-linha" key={id}>
        <div>
          <h3>{t(id)}</h3>
          <p>{descricao(id)}</p>
        </div>
        <button type="button" disabled={bloqueado} onClick={() => agir('comprar', id)}>
          {adquirido ? t('comprado') : valores({ [item.moeda]: item.preco }, t)}
        </button>
      </article>
    )
  }

  const eventoNome = evento => {
    if (evento.tipo === 'viagem') return t('chegada')
    if (evento.tipo === 'concluida') return t('conclusao')
    if (evento.tipo === 'marco') return t('conquista')
    return t(evento.tipo)
  }

  return (
    <main ref={container} className="jdb-preview" data-noite={noite}>
      <Helmet>
        <title>Jack Dream Beer · {t('menu')}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="jdb-preview-pagina">
        <header className="jdb-preview-topo">
          <div>
            <h1>Jack Dream Beer</h1>
            <p>{t(acelerada ? 'modoAcelerado' : 'jornada')} · v{JACK_PREVIEW_VERSION}</p>
          </div>
          {acelerada && <OpcoesVelocidade velocidade={velocidade} t={t} agir={agir} />}
        </header>

        {status && (
          <div role="status" className="jdb-preview-erro">
            {t(status)}
            {status === 'erroSave' && <button type="button" onClick={ativo ? salvar : carregar}>{t('retry')}</button>}
            {status === 'conflitoSave' && <button type="button" onClick={sair}>{t('titulo')}</button>}
          </div>
        )}
        {tela === 'titulo' && (
          <section className="jdb-preview-capa">
            {capa
              ? <img className="jdb-preview-capa-arte" src={capa} alt="" />
              : <MapaSvg estado={novaPartida()} noite nomeLocal={nomeLocal} t={t} selecionar={() => {}} />}
            <div className="jdb-preview-conteudo">
              <p>{t('premissa')}</p>
              <div className="jdb-preview-acoes">
                {[1, 2, 3, SLOT_ACELERADO].map(id => (
                  <button key={id} type="button" className={id === SLOT_ACELERADO ? 'jdb-preview-principal' : undefined}
                    disabled={status === 'carregando' || status === 'erroSave'} onClick={() => abrir(id)}>
                    {id === SLOT_ACELERADO ? t('modoAcelerado') : `${t('jornada')} ${id}`}
                    {registros[id] ? ` · ${t('continuar')}` : ''}
                  </button>
                ))}
                <Link to="/games/jackcandy">{t('legado')}</Link>
              </div>
            </div>
          </section>
        )}

        {ativo && (
          <>
            <div className="jdb-preview-status">
              <div><strong><IconeRecurso moeda="cerveja" />{t('cerveja')} {saldo.cerveja}</strong><small>+{taxaDeProducao(estado)} {t('producao')}</small></div>
              <div><strong><IconeRecurso moeda="notas" />{t('notas')} {saldo.notas}</strong><small>{t('fragmentos')} {saldo.fragmentos} · {t('material')} {saldo.material}</small></div>
              <div><strong>{t(noite ? 'noite' : 'dia')}</strong><small>{duracao(proximoHorario(segundos))}</small></div>
            </div>
            <nav className="jdb-preview-nav" aria-label={t('mapa')}>
              {TELAS.map(id => (
                <button type="button" key={id} aria-pressed={tela === id} onClick={() => agir('tela', id)}>{t(id)}</button>
              ))}
            </nav>
            {estado.erro && <p className="jdb-preview-erro" role="status">{t(estado.erro)}</p>}
          </>
        )}

        {tela === 'mapa' && (
          <div className="jdb-preview-mundo">
            <section className="jdb-preview-painel">
              <header className="jdb-preview-conteudo jdb-preview-cidade">
                <h2>{t(cidade)}</h2><span>{t('ato')} {estado.ato} · {t(noite ? 'noite' : 'dia')}</span>
              </header>
              <MapaSvg estado={estado} noite={noite} nomeLocal={nomeLocal} t={t} selecionar={id => agir('local', id)} />
              <div className="jdb-preview-lugares jdb-preview-conteudo">
                {CIDADES[cidade].locais.map(id => (
                  <button key={id} type="button" aria-pressed={local === id} disabled={!localDisponivel(estado, id)}
                    onClick={() => agir('local', id)}>{nomeLocal(id)}</button>
                ))}
              </div>
            </section>
            <section className="jdb-preview-painel jdb-preview-conteudo">
              <p className="jdb-preview-rotulo">{t('atual')}</p>
              <h2>{nomeObjetivo(objetivo, t)}</h2>
              <button type="button" aria-expanded={mostrarDica} onClick={() => setMostrarDica(valor => !valor)}>{t('botaoDica')}</button>
              {mostrarDica && <p>{dica(objetivo)}</p>}
              <hr />
              <div className="jdb-preview-retrato">
                {retrato && <img src={retrato} alt="" width="64" height="64" />}
                <div><h2>{nomeLocal(local)}</h2><p>{descricao(local)}</p></div>
              </div>
              {interior && <img className="jdb-preview-interior" src={interior} alt="" />}
              {acaoLocal && (
                <button type="button" className="jdb-preview-principal" onClick={() => agir('interagir')}>
                  {nomeObjetivo(acaoLocal, t)}
                </button>
              )}
              {(LOCAIS_DAS_ROTAS[local] ?? []).filter(id => rotaLiberada(estado, id)).map(mostrarRota)}
              {local === 'oficina' && saldo.material > 0 && (
                <>
                  <h3>{t('projetos')}</h3>
                  {estado.flags.rotaBoteco || estado.flags.rotaOficina
                    ? <p>{t('projetoEscolhido')}</p>
                    : Object.keys(SERVICOS).map(mostrarCompra)}
                </>
              )}
              {LOJAS[local] && estado.flags.bengala && (
                <><h3>{t('loja')}</h3>{LOJAS[local].map(mostrarCompra)}</>
              )}
            </section>
          </div>
        )}

        {tela === 'viagem' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('viagem')}</h2>
            {IDS_CIDADES.map(id => (
              <article className="jdb-preview-linha" key={id}>
                <div><h3>{t(id)}</h3><p>{descricao(id)}</p></div>
                <button type="button" disabled={id === cidade || !destinoLiberado(estado, id)} onClick={() => viajar(id)}>
                  {t(id === cidade ? 'aqui' : destinoLiberado(estado, id) ? 'ir' : 'bloqueado')}
                </button>
              </article>
            ))}
          </section>
        )}

        {tela === 'atividades' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('atividades')}</h2>
            {Object.keys(estado.rotas).length ? Object.keys(estado.rotas).map(mostrarRota) : <p>{t('nenhuma')}</p>}
          </section>
        )}

        {tela === 'bolsa' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('bolsa')}</h2>
            <p>{valores(saldo, t)}</p>
            {estado.flags.bengala && <p>{t('bengala')}</p>}
            {Object.keys(estado.itens).map(id => <article className="jdb-preview-linha" key={id}><h3>{t(id)}</h3><p>{descricao(id)}</p></article>)}
            {!estado.flags.bengala && <p>{t('semEquipamento')}</p>}
          </section>
        )}

        {tela === 'diario' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('diario')}</h2>
            <h3>{nomeObjetivo(objetivo, t)}</h3>
            <p>{dica(objetivo)}</p>
            <ol className="jdb-preview-eventos">
              {estado.eventos.map((evento, i) => (
                <li key={`${evento.segundos}-${i}`}><time>{duracao(evento.segundos)}</time> {eventoNome(evento)} · {nomeObjetivo(evento.alvo, t)}</li>
              ))}
            </ol>
          </section>
        )}

        {tela === 'menu' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('menu')}</h2>
            {acelerada && <OpcoesVelocidade velocidade={velocidade} t={t} agir={agir} />}
            <div className="jdb-preview-acoes jdb-preview-acoes-menu">
              {acelerada && (
                <>
                  <button type="button" onClick={() => agir('horario')}>{t('horario')}</button>
                  <button type="button" onClick={() => agir('avancar', null, 3600)}>{t('ausencia')}</button>
                </>
              )}
              {estado.concluidas.ilha > 0 && <button type="button" onClick={() => agir('tela', 'final')}>{t('fimDetalhes')}</button>}
              <button type="button" onClick={sair}>{t('titulo')}</button>
              <button type="button" onClick={() => { if (window.confirm(t('confirmar'))) abrir(slot, true) }}>{t('reiniciar')}</button>
            </div>
          </section>
        )}

        {tela === 'final' && (
          <section className="jdb-preview-painel jdb-preview-conteudo jdb-preview-final">
            {arteJack('final') && <img className="jdb-preview-capa-arte" src={arteJack('final')} alt="" />}
            <h2>{t('final')}</h2><p>{t('epilogo')}</p>
            <p>{t('concluidas')}: {Object.values(estado.concluidas).reduce((total, rodadas) => total + rodadas, 0)}</p>
            <p>{t('tempo')}: {duracao(segundos)}</p>
            <button type="button" onClick={() => agir('tela', 'mapa')}>{t('revisitar')}</button>
          </section>
        )}
      </div>
    </main>
  )
}
