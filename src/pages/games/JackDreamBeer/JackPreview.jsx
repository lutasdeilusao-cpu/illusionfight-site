import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { JACK_PREVIEW_VERSION } from '../../../config/version'
import { useAuth } from '../../../context/AuthContext'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import {
  destinoLiberado, eNoite, interacaoLocal, PRIMEIRA_CERVEJA,
  proximoHorario, rotaLiberada, tarefaAtual, taxaDeProducao, VELOCIDADES,
} from './engine'
import { CIDADES, IDS_CIDADES, LOJAS, LOCAIS_DAS_ROTAS, ROTAS, SERVICOS } from './world'
import { linguagem } from './text'
import { Batalha, ResultadoBatalha, TipoExpedicao } from './Batalha'
import Bolsa from './Bolsa'
import Loja from './Loja'
import Diario from './Diario'
import { CONFRONTOS, trechoAtual } from './combate'
import MapaSvg from './MapaSvg'
import { arteJack } from './arte'
import useEntradaPreview from './useEntradaPreview'
import useJornada, { SLOT_ACELERADO } from './useJornada'
import { carregarPreferencias, guardarPreferencias, Introducao, OpcoesJack } from './Apresentacao'
import './JackPreview.css'

const TELAS = ['mapa', 'viagem', 'atividades', 'bolsa', 'diario', 'menu']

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
  const { locale, changeLocale } = useLanguage()
  const [params] = useSearchParams()
  const modoQA = params.get('modo') === 'qa'
  const { setReaderMode } = useReader()
  const { t, descricao, dica, nomeLocal } = useMemo(() => linguagem(locale), [locale])
  const { user } = useAuth()
  const { estado, slot, acelerada, agir, abrir, sair, salvar, carregar, registros, status } = useJornada(user?.id)
  const [mostrarDica, setMostrarDica] = useState(false)
  const [dentro, setDentro] = useState(false)
  const [opcoes, setOpcoes] = useState(false)
  const [preferencias, setPreferencias] = useState(carregarPreferencias)
  const alterarPreferencia = (chave, valor) => {
    const novas = { ...preferencias, [chave]: valor }
    setPreferencias(novas)
    guardarPreferencias(novas)
  }
  const container = useRef(null)
  const { tela, velocidade, segundos, cidade, local, saldo } = estado
  const ativo = slot !== null && !['intro', 'producao', 'batalha', 'resultado'].includes(tela)
  const slotNormal = [1, 2, 3].find(id => registros[id]) ?? 1
  const slotEntrada = modoQA ? SLOT_ACELERADO : slotNormal
  const entradaDoJogo = tela === 'titulo'
  const rotaAtual = tela === 'batalha' ? estado.batalha : tela === 'resultado' ? estado.resultado : null
  const distanciaFundo = rotaAtual?.desfecho === 'vitoria' ? 100 : rotaAtual?.distancia ?? 0
  const fundoBatalha = rotaAtual ? arteJack(trechoAtual(rotaAtual.rota, distanciaFundo).arte) : null
  const fundo = entradaDoJogo ? arteJack('abertura') : fundoBatalha ?? arteJack(`${cidade}-${eNoite(segundos) ? 'noite' : 'dia'}`)
  const logo = arteJack('logo')
  const sessoes = TELAS.filter(id => id === 'mapa' || id === 'menu' ||
    (id === 'viagem' && estado.flags.caisAberto) ||
    (id === 'atividades' && Object.keys(estado.rotas).length > 0) ||
    (id === 'bolsa' && (estado.flags.bengala || Object.keys(estado.itens).length > 0)) ||
    (id === 'diario' && estado.concluidas.onibus))
  const selecionarLocal = id => {
    setDentro(false)
    agir('local', id)
  }
  const noite = eNoite(segundos)
  const objetivo = tarefaAtual(estado)
  const acaoLocal = interacaoLocal(estado)
  const interior = arteJack(`local-${local}`)
  const retrato = arteJack({ paje: 'retrato-paje', torre: 'retrato-analista', ilha: 'retrato-kronos' }[local] ?? 'retrato-jack')
  const viajar = id => {
    setDentro(false)
    agir('viajar', id)
    agir('tela', 'mapa')
  }

  useEntradaPreview(container)
  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  useEffect(() => {
    if (document.activeElement !== document.body) return
    if (opcoes) {
      container.current?.querySelector('.jdb-opcoes button')?.focus({ preventScroll: true })
    } else if (tela === 'batalha') {
      container.current?.querySelector('.jdb-luta-recuar')?.focus({ preventScroll: true })
    } else if (tela === 'mapa') {
      container.current?.querySelector(dentro ? ':is(.jdb-interacao, .jdb-loja) button:not(:disabled)' : '.jdb-rua')
        ?.focus({ preventScroll: true })
    }
  }, [dentro, opcoes, tela])

  function mostrarRota(id, vitrine = false) {
    const atividade = estado.rotas[id]
    const rodadas = estado.concluidas[id] ?? 0
    const emPercurso = estado.batalha?.rota === id
    const tempo = atividade?.proximo == null ? null : atividade.proximo - segundos
    const rota = ROTAS[id]
    const imagem = arteJack(`luta-${id}`) ?? arteJack(id === 'boteco' || id === 'rotaBoteco' ? 'local-boteco' :
      id === 'rotaOficina' ? 'local-oficina' : 'local-cais')
    const total = tempo === null ? 0 : Math.max(1, atividade.proximo - (atividade.inicio ?? atividade.proximo - rota.duracao))
    return (
      <article className={vitrine ? 'jdb-expedicao' : 'jdb-preview-linha'} key={id}>
        {vitrine && <img className="jdb-expedicao-arte" src={imagem} alt="" /> }
        <div>
          <h3>{t(id)}</h3>
          <TipoExpedicao id={id} t={t} valores={valores} />
          <p>{!CONFRONTOS[id] && `${duracao(rota.duracao)} · `}{valores(rota.premio, t) || t('final')}</p>
          {emPercurso && <progress max={100} value={estado.batalha.distancia} aria-label={t('progressoPercurso')} />}
          {atividade && (
            <div className="jdb-expedicao-status">
              <span><img src={arteJack(atividade.estado === 'concluida' ? 'estado-vitoria' : 'nav-atividades')} alt="" />{t(atividade.estado)}{atividade.auto ? ` · ${t('automatica')}` : ''}</span>
              {tempo !== null && (
                <>
                  <progress max={total} value={Math.max(0, total - tempo)} aria-label={t('chegaEm')} />
                  <span><img src={arteJack('estado-tempo')} alt="" />{duracao(tempo)}</span>
                </>
              )}
            </div>
          )}
        </div>
        {rotaLiberada(estado, id) && (
          <div className="jdb-preview-acoes">
            {emPercurso
              ? <button type="button" onClick={() => agir('acompanhar')}>{t('acompanharPercurso')}</button>
              : <button type="button" disabled={tempo !== null || Boolean(estado.batalha && CONFRONTOS[id])}
                  onClick={() => agir('rota', id)}>{t(CONFRONTOS[id] ? 'iniciarBatalha' : 'iniciarRota')}</button>}
            {rodadas > 0 && id !== 'ilha' && (
              <button type="button" disabled={emPercurso} aria-pressed={!!atividade?.auto}
                onClick={() => agir('auto', id)}>{t(atividade?.auto ? 'desligarAuto' : 'ligarAuto')}</button>
            )}
          </div>
        )}
      </article>
    )
  }

  function mostrarCompra(id) {
    const item = SERVICOS[id]
    const adquirido = !!estado.flags[id]
    const bloqueado = adquirido || saldo[item.moeda] < item.preco
    return (
      <article className="jdb-preview-linha" key={id}>
        <div>
          <h3><IconeRecurso moeda={id} /> {t(id)}</h3>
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
    <main ref={container} className="jdb-preview" data-tela={tela}
      data-texto={preferencias.texto} data-sem-movimento={preferencias.movimento}>
      {fundo && <img className="jdb-fundo" src={fundo} alt="" />}
      <Helmet>
        <title>Jack Dream Beer · {t('menu')}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="jdb-preview-pagina">
        {status && (
          <div role="status" className="jdb-preview-erro">
            {t(status)}
            {status === 'erroSave' && <button type="button" onClick={ativo ? salvar : carregar}>{t('retry')}</button>}
            {status === 'conflitoSave' && <button type="button" onClick={sair}>{t('titulo')}</button>}
          </div>
        )}
        {opcoes ? (
          <OpcoesJack t={t} locale={locale} changeLocale={changeLocale}
            preferencias={preferencias} alterar={alterarPreferencia} fechar={() => setOpcoes(false)} />
        ) : (
          <>
        {entradaDoJogo && (
          <section className="jdb-titulo">
            <h1>{logo ? <img src={logo} alt="Jack Dream Beer" /> : 'Jack Dream Beer'}</h1>
            <div className="jdb-titulo-acoes jdb-preview-acoes">
              <button type="button" className="jdb-preview-principal"
                disabled={status === 'carregando' || status === 'erroSave'} onClick={() => abrir(slotEntrada)}>
                {modoQA ? t('modoAcelerado') : t(registros[slotEntrada] ? 'continuar' : 'inicio')}
              </button>
              <button type="button" onClick={() => setOpcoes(true)}>{t('opcoes')}</button>
            </div>
            {modoQA && <small>v{JACK_PREVIEW_VERSION}</small>}
          </section>
        )}

        {tela === 'intro' && <Introducao t={t} concluir={() => agir('concluirIntro')} />}

        {tela === 'producao' && (
          <section className="jdb-producao">
            <IconeRecurso moeda="cerveja" />
            <h2>{t('cerveja')}</h2>
            <output aria-label={t('cerveja')}>{saldo.cerveja}</output>
            <p>{t('aguardandoRua')}</p>
            {saldo.cerveja >= PRIMEIRA_CERVEJA && (
              <button type="button" className="jdb-preview-principal" onClick={() => agir('sairParaRua')}>{t('sairParaRua')}</button>
            )}
            {acelerada && <OpcoesVelocidade velocidade={velocidade} t={t} agir={agir} />}
          </section>
        )}

        {ativo && (
          <>
            {!(tela === 'mapa' && dentro && LOJAS[local]) && <div className="jdb-hud">
              <span><IconeRecurso moeda="cerveja" />{t('cerveja')} <strong>{saldo.cerveja}</strong></span>
              {saldo.notas > 0 && <span><IconeRecurso moeda="notas" />{t('notas')} <strong>{saldo.notas}</strong></span>}
              {saldo.fragmentos > 0 && <span><IconeRecurso moeda="fragmentos" />{t('fragmentos')} <strong>{saldo.fragmentos}</strong></span>}
              <span>{t(noite ? 'noite' : 'dia')} · {duracao(proximoHorario(segundos))}</span>
              {acelerada && <OpcoesVelocidade velocidade={velocidade} t={t} agir={agir} />}
            </div>}
            {(estado.batalha || estado.resultado) && (
              <button type="button" className="jdb-luta-recuar" onClick={() => agir(estado.batalha ? 'acompanhar' : 'verResultado')}>
                <img src={arteJack(estado.batalha ? 'nav-atividades' : 'nav-diario')} alt="" />
                {t(estado.batalha ? 'acompanharPercurso' : 'verResultado')}
              </button>
            )}
            {estado.erro && <p className="jdb-preview-erro" role="status">{t(estado.erro)}</p>}
          </>
        )}

        {tela === 'mapa' && (
          <section className="jdb-mundo">
            {dentro ? (
              LOJAS[local] ? (
                <>
                  <Loja key={local} local={local} estado={estado} t={t}
                    nomeLocal={nomeLocal} descricao={descricao} agir={agir} voltar={() => setDentro(false)} />
                  {local === 'porto' && rotaLiberada(estado, 'porto') && (
                    <div className="jdb-loja-rota jdb-preview-painel jdb-preview-conteudo">{mostrarRota('porto')}</div>
                  )}
                </>
              ) : (
              <section className="jdb-interacao jdb-preview-painel jdb-preview-conteudo">
                {interior && <img className="jdb-preview-interior" src={interior} alt="" />}
                <div className="jdb-preview-retrato">
                  {retrato && <img src={retrato} alt="" width="64" height="64" />}
                  <div><h2>{nomeLocal(local)}</h2><p>{descricao(local)}</p></div>
                </div>
                {acaoLocal && (
                  <button type="button" className="jdb-preview-principal" onClick={() => agir('interagir')}>
                    {nomeObjetivo(acaoLocal, t)}
                  </button>
                )}
                {(LOCAIS_DAS_ROTAS[local] ?? []).filter(id => rotaLiberada(estado, id)).map(id => mostrarRota(id))}
                {local === 'oficina' && saldo.material > 0 && (
                  <>
                    <h3>{t('projetos')}</h3>
                    {estado.flags.rotaBoteco || estado.flags.rotaOficina
                      ? <p>{t('projetoEscolhido')}</p>
                      : Object.keys(SERVICOS).map(mostrarCompra)}
                  </>
                )}
                <div className="jdb-preview-acoes">
                  <button type="button" data-jdb-voltar onClick={() => setDentro(false)}>{t('voltarRua')}</button>
                </div>
              </section>
              )
            ) : (
              <>
                <div className="jdb-cidade-titulo">
                  <h2>{t(cidade)}</h2>
                  <span>{t('ato')} {estado.ato}</span>
                </div>
                <MapaSvg key={cidade} estado={estado} noite={noite} nomeLocal={nomeLocal} t={t}
                  reduzido={preferencias.movimento} selecionar={selecionarLocal} visitar={() => setDentro(true)} />
                <button type="button" className="jdb-ajuda" aria-expanded={mostrarDica}
                  onClick={() => setMostrarDica(valor => !valor)}>{t('botaoDica')}</button>
                {mostrarDica && <p className="jdb-nota">{dica(objetivo)}</p>}
              </>
            )}
          </section>
        )}

        {tela === 'viagem' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('viagem')}</h2>
            {IDS_CIDADES.map(id => (
              <article className="jdb-expedicao" key={id}>
                <img className="jdb-expedicao-arte" src={arteJack(`${id}-noite`)} alt="" />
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
            {Object.keys(estado.rotas).length ? Object.keys(estado.rotas).map(id => mostrarRota(id, true)) : <p>{t('nenhuma')}</p>}
          </section>
        )}

        {tela === 'bolsa' && <Bolsa estado={estado} t={t} descricao={descricao} agir={agir} />}

        {tela === 'batalha' && estado.batalha && <Batalha batalha={estado.batalha} velocidade={velocidade} t={t} agir={agir} />}

        {tela === 'resultado' && estado.resultado && <ResultadoBatalha resultado={estado.resultado} t={t} agir={agir} />}

        {tela === 'diario' && (
          <Diario estado={estado} objetivo={objetivo} nomeObjetivo={nomeObjetivo}
            t={t} dica={dica} eventoNome={eventoNome} duracao={duracao} />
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
              <button type="button" onClick={() => setOpcoes(true)}>{t('opcoes')}</button>
              <button type="button" onClick={sair}>{t('titulo')}</button>
              {acelerada && <button type="button" onClick={() => { if (window.confirm(t('confirmar'))) abrir(slot, true) }}>{t('reiniciar')}</button>}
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
        {ativo && (
          <nav className="jdb-doca" aria-label={t('mapa')}>
            {sessoes.map(id => (
              <button type="button" key={id} aria-pressed={tela === id} onClick={() => {
                if (id === 'mapa') setDentro(false)
                agir('tela', id)
              }}>
                {arteJack(`nav-${id}`) && <img src={arteJack(`nav-${id}`)} alt="" width="30" height="30" />}
                <span>{t(id)}</span>
              </button>
            ))}
          </nav>
        )}
          </>
        )}
      </div>
    </main>
  )
}
