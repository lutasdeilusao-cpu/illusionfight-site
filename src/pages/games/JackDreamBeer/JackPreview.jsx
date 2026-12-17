import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { JACK_PREVIEW_VERSION } from '../../../config/version'
import { useAuth } from '../../../context/AuthContext'
import { ADMIN_EMAILS } from '../../../config/launch'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import {
  bloqueioDestino, bloqueioLocal, bloqueioRota, clima, destinoLiberado, eNoite, interacaoLocal, limiteAuto, PRIMEIRA_CERVEJA,
  obstaculoParaIniciar, perigo, precisaDeDica, proximoHorario, rotaLiberada, rotasAssistiveis, tarefaAtual, treinoAtual, VELOCIDADES,
} from './engine'
import { CIDADES, ESPOLIO_DO_RIVAL, IDS_CIDADES, LOCAL_DA_TAREFA, LOJAS, LOJA_CURA, LOCAIS_DAS_ROTAS, ROTAS, SERVICOS } from './world'
import { linguagem, textoBloqueio } from './text'
import { Batalha, ResultadoBatalha, TipoExpedicao } from './Batalha'
import { AlternarCura } from './Cura'
import Bolsa from './Bolsa'
import Loja from './Loja'
import ProducaoCerveja from './ProducaoCerveja'
import { IconeMoeda } from './IconeCerveja'
import { BOCK, CERVEJAS, PREDIOS_CERVEJA } from './cervejas'
import Diario from './Diario'
import Slots from './Slots'
import { CONFRONTOS, DEGRAU, NIVEL_MAX, fatorPremio, nivelAberto, nivelDe, nivelMinimoDaRota, trechoAtual } from './combate'
import { nivelDoBando } from './progressao'
import { AvisosNivel, XpMembro } from './Progresso'
import Cena, { fundoCidade } from './Cena'
import { pontoDoLocal } from './caminhada'
import Chuva from './Chuva'
import Datilo from './Datilo'
import { Ausencia, DicaParado, MiniJack, useAusencia, useAvisos, usePip } from './Vigia'
import { arteJack } from './arte'
import useEntradaPreview from './useEntradaPreview'
import useJornada, { SLOT_ACELERADO } from './useJornada'
import { silenciar } from './Som'
import { carregarPreferencias, guardarPreferencias, Introducao, OpcoesJack } from './Apresentacao'
import './JackPreview.css'
import './JackNoir.css'
import './TravessiasAutomaticas.css'
import './JackDesktop.css'

const TELAS = ['mapa', 'viagem', 'atividades', 'bolsa', 'diario', 'menu']

function useResumosAutomaticos(resultados) {
  const [resumos, setResumos] = useState({})
  const anteriores = useRef(resultados)
  const tempos = useRef(new Map())
  useEffect(() => {
    const timers = tempos.current
    return () => { for (const timer of timers.values()) clearTimeout(timer) }
  }, [])
  useEffect(() => {
    const anterioresDaRodada = anteriores.current
    anteriores.current = resultados
    const novos = Object.entries(resultados).filter(([id, resumo]) => anterioresDaRodada[id] !== resumo)
    if (!novos.length) return
    setResumos(atuais => ({ ...atuais, ...Object.fromEntries(novos) }))
    for (const [id] of novos) {
      clearTimeout(tempos.current.get(id))
      tempos.current.set(id, setTimeout(() => {
        tempos.current.delete(id)
        setResumos(({ [id]: removido, ...restantes }) => restantes)
      }, 2000))
    }
  }, [resultados])
  return resumos
}

const espolioDaRota = id => [...new Set(CONFRONTOS[id].map(e => ESPOLIO_DO_RIVAL[e.rival]).filter(Boolean))]


const ICONE_CLIMA = { chuva: 'clima-chuva', garoa: 'clima-chuva', neve: 'clima-neve', nevasca: 'clima-neve', nevoa: 'clima-nevoa', limpo: null }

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
  const { t, descricao, dica: dicaBase, nomeLocal } = useMemo(() => linguagem(locale), [locale])
  const { user, perfil } = useAuth()
  const { estado, slot, acelerada, agir, abrir, apagar, sair, salvar, carregar, registros, status } = useJornada(user?.id)
  // QA (só no modo acelerado do admin): o bot lê o estado para decidir o que tocar na tela; nunca escreve por aqui
  useEffect(() => {
    if (!acelerada) return undefined
    window.__jdbQA = { estado, nivelDoBando: nivelDoBando(estado) }
    return () => { delete window.__jdbQA }
  }, [acelerada, estado])
  const [dentro, setDentro] = useState(false)
  const [rotaEscolhida, setRotaEscolhida] = useState(null)
  const [localTocado, setLocalTocado] = useState(null)
  const [opcoes, setOpcoes] = useState(false)
  const [escolhendoSlot, setEscolhendoSlot] = useState(false)
  const [preferencias, setPreferencias] = useState(carregarPreferencias)
  silenciar(preferencias.mudo)
  const alterarPreferencia = (chave, valor) => {
    const novas = { ...preferencias, [chave]: valor }
    setPreferencias(novas)
    guardarPreferencias(novas)
  }
  const container = useRef(null)
  const formatoSaldo = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const formatoCurto = useMemo(() => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }), [locale])
  const { tela, velocidade, segundos, cidade, local, saldo } = estado
  const ativo = slot !== null && !['intro', 'producao', 'batalha', 'resultado'].includes(tela)
  const entradaDoJogo = tela === 'titulo'
  const resumos = useResumosAutomaticos(estado.resultadosAuto)
  const assistiveis = rotasAssistiveis(estado)
  const rotaAssistida = assistiveis.includes(rotaEscolhida) || (rotaEscolhida && resumos[rotaEscolhida])
    ? rotaEscolhida : assistiveis[0] ?? Object.keys(resumos)[0]
  const atividadeAssistida = estado.rotas[rotaAssistida]
  const batalhaAuto = atividadeAssistida?.batalha
  const rotaAtual = tela === 'batalha' ? estado.batalha : tela === 'resultado' ? estado.resultado : tela === 'automaticas' ? batalhaAuto : null
  const distanciaFundo = rotaAtual?.desfecho === 'vitoria' ? 100 : rotaAtual?.distancia ?? 0
  const fundoBatalha = rotaAtual ? arteJack(trechoAtual(rotaAtual.rota, distanciaFundo).arte) : null
  const fundo = entradaDoJogo ? arteJack('abertura') : fundoBatalha ?? fundoCidade(cidade, eNoite(segundos))
  const logo = arteJack('logo')
  const sessoes = TELAS.filter(id => id === 'mapa' || id === 'menu' ||
    (id === 'viagem' && destinoLiberado(estado, 'feira')) ||
    (id === 'atividades' && Object.keys(estado.rotas).length > 0) ||
    (id === 'bolsa' && (estado.flags.bengala || Object.keys(estado.itens).length > 0)) ||
    (id === 'diario' && estado.concluidas.onibus))
  if (assistiveis.length || tela === 'automaticas') sessoes.splice(sessoes.indexOf('atividades') + 1, 0, 'automaticas')
  const assistir = id => {
    setRotaEscolhida(id)
    agir('tela', 'automaticas')
  }
  const trocarAuto = id => {
    const abrirPalco = CONFRONTOS[id] && !estado.rotas[id]?.auto
    if (abrirPalco) setRotaEscolhida(id)
    agir('auto', id, abrirPalco ? 'assistir' : undefined)
  }
  const selecionarLocal = id => {
    setDentro(false)
    agir('local', id)
  }
  const localDoCartao = CIDADES[cidade].locais.includes(localTocado) ? localTocado : local
  const travaDoLocal = bloqueioLocal(estado, localDoCartao)
  const rotasDoCartao = LOCAIS_DAS_ROTAS[localDoCartao] ?? []
  const travaDasRotas = localDoCartao !== LOJA_CURA && rotasDoCartao.length && rotasDoCartao.every(id => !rotaLiberada(estado, id))
    ? bloqueioRota(estado, rotasDoCartao[0]) : null
  const motivoLocal = textoBloqueio(travaDoLocal ?? travaDasRotas, t)
  const acessoCerveja = travaDoLocal?.chave === 'bloqueioAcessoCerveja' ? travaDoLocal : null
  const noite = eNoite(segundos)
  const objetivo = tarefaAtual(estado)
  const treino = treinoAtual(estado)
  const dica = id => id === 'treino' && treino
    ? dicaBase('treino').replace('{rota}', t(treino.rota)).replace('{nivel}', treino.nivel)
    : dicaBase(id)
  const acaoLocal = interacaoLocal(estado)
  const localObjetivo = objetivo === 'treino' && treino
    ? Object.entries(LOCAIS_DAS_ROTAS).find(([, rotas]) => rotas.includes(treino.rota))?.[0]
    : LOCAL_DA_TAREFA[objetivo]
  const objetivoAqui = localObjetivo && CIDADES[cidade].locais.includes(localObjetivo)
  const destaque = objetivoAqui ? localObjetivo : null
  const tempoAgora = clima(cidade, segundos)
  const listaExpedicoes = Object.keys(ROTAS).filter(id => estado.rotas[id] || rotaLiberada(estado, id))
  const expedicoesAtivas = Object.entries(estado.rotas).filter(([, rota]) => rota.proximo != null)
  const rodando = {}
  for (const [lugar, ids] of Object.entries(LOCAIS_DAS_ROTAS)) {
    for (const id of ids) {
      const r = estado.rotas[id]
      if (r?.proximo != null && r.estado === 'andamento') {
        const total = Math.max(1, r.proximo - (r.inicio ?? r.proximo - ROTAS[id].duracao))
        rodando[lugar] = 1 - (r.proximo - segundos) / total
      }
    }
  }
  const automaticas = Object.values(estado.rotas).filter(r => r.auto).length
  const pip = usePip()
  const avisos = useAvisos(estado, t, ativo)
  const [ausencia, fecharAusencia] = useAusencia(estado, ativo)
  // Marca quando o objetivo atual começou (para oferecer dica a quem fica parado 48 h)
  useEffect(() => {
    if (ativo && estado.dica?.alvo !== objetivo) agir('dica', 'marcar')
  }, [ativo, objetivo]) // eslint-disable-line react-hooks/exhaustive-deps
  const mostrarDica = ativo && tela !== 'batalha' && !ausencia && precisaDeDica(estado)
  // Se o objetivo está travado por nível, a dica diz o motivo e como treinar
  const travaDoObjetivo = mostrarDica && ROTAS[objetivo] ? bloqueioRota(estado, objetivo) : null
  const textoDaDica = [objetivo === 'final' ? t('final') : dica(objetivo), textoBloqueio(travaDoObjetivo, t),
    travaDoObjetivo?.nivel ? t('dicaTreinar').replace('{nivel}', travaDoObjetivo.nivel) : null].filter(Boolean).join(' ')
  const interior = arteJack(`local-${local}`)
  const retrato = arteJack({ paje: 'retrato-paje', delegacia: 'retrato-nina', escritorio: 'retrato-duarte', clube: 'retrato-rei', ilha: 'retrato-kronos', radio: 'retrato-freddy', pensao: 'retrato-lenna', alfaiataria: 'retrato-shuntaro' }[local] ?? 'retrato-jack')
  const viajar = id => {
    setDentro(false)
    setLocalTocado(null)
    agir('viajar', id)
    agir('tela', 'mapa')
  }

  useEntradaPreview(container)
  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  useEffect(() => {
    const pagina = container.current?.querySelector('.jdb-preview-pagina')
    if (pagina) pagina.scrollTop = 0
  }, [tela])

  useEffect(() => {
    if (document.activeElement !== document.body) return
    if (opcoes) {
      container.current?.querySelector('.jdb-opcoes button')?.focus({ preventScroll: true })
    } else if (tela === 'batalha') {
      container.current?.querySelector('.jdb-luta-recuar')?.focus({ preventScroll: true })
    } else if (tela === 'automaticas') {
      container.current?.querySelector('.jdb-automaticas-rotas button[aria-pressed="true"]')?.focus({ preventScroll: true })
    } else if (tela === 'mapa') {
      container.current?.querySelector(dentro ? ':is(.jdb-interior, .jdb-loja) button:not(:disabled)' : '.jdb-cena')
        ?.focus({ preventScroll: true })
    }
  }, [dentro, opcoes, tela])

  function mostrarRota(id, vitrine = false) {
    const atividade = estado.rotas[id]
    const rodadas = estado.concluidas[id] ?? 0
    const emPercurso = estado.batalha?.rota === id
    const tempo = atividade?.proximo == null ? null : atividade.proximo - segundos
    const rota = ROTAS[id]
    const bloqueio = emPercurso || tempo !== null ? null : textoBloqueio(bloqueioRota(estado, id), t)
    const podeAssistir = assistiveis.includes(id)
    const obstaculo = bloqueio || emPercurso || podeAssistir ? null : obstaculoParaIniciar(estado, id)
    const imagem = arteJack(`luta-${id}`) ?? arteJack(`via-${id}-1`) ?? arteJack(id === 'boteco' || id === 'rotaBoteco' ? 'local-boteco' :
      id === 'rotaOficina' ? 'local-oficina' : 'local-cais')
    const total = tempo === null ? 0 : Math.max(1, atividade.proximo - (atividade.inicio ?? atividade.proximo - rota.duracao))
    const fichas = (objeto, sinal) => Object.entries(objeto).map(([moeda, valor]) => (
      <span key={moeda} className="jdb-ficha" data-sinal={sinal}>
        <IconeMoeda moeda={moeda} t={t} /><span className="jdb-sr">{t(moeda)}</span>{sinal}{valor}
      </span>
    ))
    const farm = CONFRONTOS[id] && !bloqueio
    const nivel = farm ? nivelDe(estado, id) : 1
    const aberto = farm ? nivelAberto(estado, id) : 1
    const risco = farm ? perigo(estado, id, nivel) : 0
    const premioVisto = Object.fromEntries(Object.entries(rota.premio).map(([m, v]) => [m, Math.round(v * fatorPremio(nivel))]))
    const estadoTicket = emPercurso ? 'batalha' : atividade?.estado ?? 'livre'
    return (
      <article className="jdb-ticket" data-estado={estadoTicket} data-auto={!!atividade?.auto} key={id}>
        <img className="jdb-ticket-arte" src={imagem} alt="" />
        <div className="jdb-ticket-corpo">
          <h3>{t(id)}</h3>
          <div className="jdb-ticket-fichas">
            <img className="jdb-ticket-tipo" src={arteJack(CONFRONTOS[id] ? 'acao-golpear' : 'nav-viagem')} alt={t(CONFRONTOS[id] ? 'confronto' : 'entrega')} />
            {!CONFRONTOS[id] && <span className="jdb-ficha"><img src={arteJack('estado-tempo')} alt="" />{duracao(rota.duracao)}</span>}
            {fichas(rota.custo, '−')}
            {fichas(premioVisto, '+')}
          </div>
          {farm && (
            <div className="jdb-ticket-nivel">
              <button type="button" aria-label={t('nivelAnterior')} disabled={nivel <= 1} onClick={() => agir('nivel', id, nivel - 1)}>◀</button>
              <span>{t('nivel')} {nivel}<small>/{aberto}</small></span>
              <button type="button" aria-label={t('nivelSeguinte')} disabled={nivel >= aberto} onClick={() => agir('nivel', id, nivel + 1)}>▶</button>
              <span className="jdb-perigo" data-perigo={risco} title={t(`perigo-${risco}`)}>
                {'☠'.repeat(Math.max(1, risco))}<small>{t(`perigo-${risco}`)}</small>
              </span>
            </div>
          )}
          {farm && aberto < NIVEL_MAX && (
            <small className="jdb-item-nivel">
              {t('perigoRequerNivel').replace('{nivel}', nivelMinimoDaRota(id, aberto + 1))}
            </small>
          )}
          {farm && (
            <div className="jdb-ticket-espolio" aria-label={t('espolio')}>
              {espolioDaRota(id).map(e => <img key={e} src={arteJack(`espolio-${e}`)} alt={t(e)} title={t(e)} />)}
              {DEGRAU[id] >= BOCK.degrauMin && nivelDoBando(estado) >= BOCK.nivel && (
                <span title={t('fonteEscura')} aria-label={t('fonteEscura')}><IconeMoeda moeda="escura" t={t} /></span>
              )}
            </div>
          )}
          {emPercurso && <progress max={100} value={estado.batalha.distancia} aria-label={t('progressoPercurso')} />}
          {atividade && (
            <div className="jdb-expedicao-status">
              <span>{t(atividade.estado)}{atividade.auto ? ` · ${t('automatica')}` : ''}</span>
              {tempo !== null && (
                <>
                  <progress max={atividade.batalha ? 100 : total}
                    value={atividade.batalha?.distancia ?? Math.max(0, total - tempo)}
                    aria-label={t(atividade.batalha ? 'progressoPercurso' : 'chegaEm')} />
                  <span>{duracao(tempo)}</span>
                </>
              )}
            </div>
          )}
          {bloqueio ? <p className="jdb-motivo">{bloqueio}</p> : (
            <div className="jdb-ticket-acoes">
              {emPercurso
                ? <button type="button" className="jdb-preview-principal" onClick={() => agir('acompanhar')}>{t('acompanharPercurso')}</button>
                : podeAssistir
                  ? <button type="button" className="jdb-preview-principal" onClick={() => assistir(id)}>{t('assistir')}</button>
                : <button type="button" className="jdb-preview-principal" aria-disabled={obstaculo ? true : undefined}
                    aria-describedby={obstaculo ? `jdb-motivo-${id}` : undefined}
                    onClick={() => { if (!obstaculo) agir('rota', id) }}>{t(CONFRONTOS[id] ? 'iniciarBatalha' : 'iniciarRota')}</button>}
              {rodadas > 0 && (
                <button type="button" disabled={emPercurso} aria-pressed={!!atividade?.auto}
                  onClick={() => trocarAuto(id)}>
                  <img src={arteJack('nav-atividades')} alt="" />{t(atividade?.auto ? 'desligarAuto' : 'ligarAuto')}
                </button>
              )}
            </div>
          )}
          {obstaculo && <p id={`jdb-motivo-${id}`} className="jdb-motivo">{t(obstaculo)}</p>}
        </div>
        {vitrine && atividade?.auto && <span className="jdb-ticket-carimbo" aria-hidden="true" />}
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

  const resumo = resumos[rotaAssistida]
  const ganhos = resumo && [
    ...[...Object.entries(resumo.premio), ...Object.entries(resumo.espolio)]
      .map(([id, valor]) => `+${formatoSaldo.format(valor)} ${t(id)}`),
    ...(resumo.xp ? [`+${resumo.xp} XP`] : []),
  ]
  const avisoRodada = resumo && (
    <div className="jdb-automaticas-resumo" role="status" key={`${rotaAssistida}-${resumo.segundos}`}>
      <strong>{t(resumo.desfecho)}</strong>{ganhos.length > 0 && <span>{ganhos.join(' · ')}</span>}
    </div>
  )
  const opcoesDeRota = rotaAssistida ? [...new Set([...assistiveis, rotaAssistida])] : assistiveis
  const navegacaoAuto = opcoesDeRota.length > 0 && (
    <div className="jdb-automaticas-rotas" role="group" aria-label={t('automaticas')}>
      {opcoesDeRota.map(id => (
        <button key={id} type="button" aria-pressed={id === rotaAssistida} onClick={() => setRotaEscolhida(id)}>{t(id)}</button>
      ))}
    </div>
  )
  const painelAtivo = ativo || tela === 'batalha' || tela === 'resultado'
  const interiorDistribuido = tela === 'mapa' && dentro && !LOJAS[local] && !Object.hasOwn(PREDIOS_CERVEJA, local)
  const lateral = painelAtivo && (
    <aside className="jdb-lateral">
      {tela !== 'atividades' && expedicoesAtivas.length > 0 && (
        <section className="jdb-preview-painel">
          <h2>{t('atividades')}</h2>
          {expedicoesAtivas.map(([id, rota]) => (
            <article key={id} className="jdb-lateral-expedicao">
              <strong>{t(id)}</strong>
              <small>{t(rota.estado)}{rota.auto ? ` · ${t('automatica')}` : ''} · {duracao(rota.proximo - segundos)}</small>
              {assistiveis.includes(id) && (
                tela === 'automaticas' && rotaAssistida === id
                  ? rota.auto && <button type="button" onClick={() => trocarAuto(id)}>{t('desligarAuto')}</button>
                  : <button type="button" onClick={() => assistir(id)}>{t('assistir')}</button>
              )}
            </article>
          ))}
        </section>
      )}
      {tela !== 'diario' && sessoes.includes('diario') && (
        <section className="jdb-preview-painel">
          <h2>{t('diario')}</h2>
          <p>{nomeObjetivo(objetivo, t)}</p>
          <button type="button" onClick={() => agir('tela', 'diario')}>{t('verDiario')}</button>
        </section>
      )}
    </aside>
  )
  return (
    <main ref={container} className="jdb-preview" data-tela={tela} data-com-doca={ativo && !opcoes}
      data-texto={preferencias.texto} data-sem-movimento={preferencias.movimento}>
      {fundo && <img className="jdb-fundo" src={fundo} alt="" />}
      <Helmet>
        <title>{`Jack Dream Beer · ${t('menu')}`}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&family=Special+Elite&display=swap" />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="jdb-preview-pagina" data-conflito={status === 'conflitoSave' || undefined}
        data-colunas={painelAtivo && !entradaDoJogo && !opcoes}>
        {status && (
          <div role="status" className="jdb-preview-erro">
            {t(status)}
            {(status === 'erroSave' || status === 'savePendente') && <button type="button" onClick={slot !== null ? salvar : carregar}>{t('retry')}</button>}
            {status === 'conflitoSave' && <button type="button" onClick={sair}>{t('titulo')}</button>}
          </div>
        )}
        {opcoes ? (
          <OpcoesJack t={t} locale={locale} changeLocale={changeLocale}
            preferencias={preferencias} alterar={alterarPreferencia} fechar={() => setOpcoes(false)} />
        ) : (
          <>
        {entradaDoJogo && escolhendoSlot && (
          <Slots registros={registros} t={t} nomeLocal={nomeLocal} ocupado={status === 'carregando'}
            admin={perfil?.is_admin === true || ADMIN_EMAILS.includes(user?.email)
              || (import.meta.env.DEV && localStorage.getItem('ldi-qa-admin') === '1')}
            abrir={(id, novo) => { setEscolhendoSlot(false); abrir(id, false, novo) }} apagar={apagar} voltar={() => setEscolhendoSlot(false)} />
        )}
        {entradaDoJogo && !escolhendoSlot && (
          <section className="jdb-titulo">
            <h1>{logo ? <img src={logo} alt="Jack Dream Beer" /> : 'Jack Dream Beer'}</h1>
            <div className="jdb-titulo-acoes jdb-preview-acoes">
              <button type="button" className="jdb-preview-principal"
                disabled={status === 'carregando' || status === 'erroSave'}
                onClick={() => (modoQA ? abrir(SLOT_ACELERADO) : setEscolhendoSlot(true))}>
                {modoQA ? t('modoAcelerado') : t('inicio')}
              </button>
              <button type="button" onClick={() => setOpcoes(true)}>{t('opcoes')}</button>
            </div>
            {modoQA && <small>v{JACK_PREVIEW_VERSION}</small>}
          </section>
        )}

        {tela === 'intro' && <Introducao t={t} concluir={() => agir('concluirIntro')} />}

        {tela === 'producao' && (
          <section className="jdb-producao">
            <figure className="jdb-producao-quarto">
              <img src={arteJack('intro-sono')} alt="" />
              <Chuva tipo="chuva" parada={preferencias.movimento} />
              <div className="jdb-cena-filme" aria-hidden="true" />
            </figure>
            <div className="jdb-producao-caneca">
              <IconeRecurso moeda="cerveja" />
              <output aria-label={t('cerveja')}>{saldo.cerveja}</output>
            </div>
            <div className="jdb-balao">
              <img className="jdb-balao-retrato" src={arteJack('retrato-jack')} alt="" />
              <h2>Jack</h2>
              <Datilo texto={t('aguardandoRua')} parado={preferencias.movimento} />
            </div>
            {saldo.cerveja >= PRIMEIRA_CERVEJA && (
              <button type="button" className="jdb-preview-principal jdb-acao-grande" onClick={() => agir('sairParaRua')}>{t('sairParaRua')}</button>
            )}
            {acelerada && <OpcoesVelocidade velocidade={velocidade} t={t} agir={agir} />}
          </section>
        )}

        {painelAtivo && (
          <>
            <header className="jdb-hud" data-apenas-desktop={!ativo}>
              <div className="jdb-hud-recursos">
                {['notas', 'fragmentos'].filter(id => saldo[id] > 0).map(id => {
                  const inteiro = `${t(id)}: ${formatoSaldo.format(saldo[id])}`
                  return (
                    <span key={id} title={inteiro}>
                      <IconeRecurso moeda={id} />
                      <strong aria-hidden="true">{formatoCurto.format(saldo[id])}</strong>
                      <span className="jdb-sr">{inteiro}</span>
                    </span>
                  )
                })}
              </div>
              <div className="jdb-hud-relogio" title={`${t(noite ? 'noite' : 'dia')} · ${t(tempoAgora)}`}>
                <img src={arteJack(noite ? 'clima-lua' : 'clima-sol') ?? arteJack('estado-tempo')} alt={t(noite ? 'noite' : 'dia')} />
                {ICONE_CLIMA[tempoAgora] && arteJack(ICONE_CLIMA[tempoAgora]) && <img src={arteJack(ICONE_CLIMA[tempoAgora])} alt={t(tempoAgora)} />}
                <span>{duracao(proximoHorario(segundos))}</span>
              </div>
              <div className="jdb-hud-botoes">
                {ativo && pip.suportado && (
                  <button type="button" className="jdb-medalha jdb-medalha-p jdb-janela-mini" data-jdb-atalho="y" aria-pressed={!!pip.janela}
                    aria-label={t('janelaMini')} title={`${t('janelaMini')} (E / P)`} onClick={pip.alternar}>
                    <img src={arteJack('nav-mini') ?? arteJack('nav-atividades')} alt="" />
                  </button>
                )}

              </div>
              <div className="jdb-hud-cervejas" role="group" aria-label={t('tiposCerveja')}>
                {Object.values(CERVEJAS).filter(id => id === 'cerveja' || saldo[id] > 0).map(id => {
                  const total = `${t(id)}: ${formatoSaldo.format(saldo[id])}`
                  return (
                    <span key={id} title={total}>
                      <IconeMoeda moeda={id} t={t} />
                      <strong aria-hidden="true">{formatoCurto.format(saldo[id])}</strong>
                      <span className="jdb-sr">{total}</span>
                    </span>
                  )
                })}
              </div>
              {acelerada && (
                <div className="jdb-qa">
                  <button type="button" title={t('velocidade')} aria-label={`${t('velocidade')} ${velocidade}×`}
                    onClick={() => agir('velocidade', VELOCIDADES[(VELOCIDADES.indexOf(velocidade) + 1) % VELOCIDADES.length])}>
                    ⏩{velocidade}×
                  </button>
                  <button type="button" onClick={() => agir('qaBonus')} title="QA" aria-label="QA +">+<img src={arteJack('icone-cerveja')} alt="" /></button>
                </div>
              )}
              <div className="jdb-hud-party" aria-label={`${t('nivelBando')} ${nivelDoBando(estado)}`}>
                {estado.bando.party.map(id => (
                  <span key={id}>{t(`membro-${id}`)}<XpMembro membro={estado.bando.membros[id]} t={t} /></span>
                ))}
              </div>
            </header>
            {ativo && pip.aviso && <p className="jdb-preview-erro" role="status">{t(pip.aviso)}</p>}
            {ativo && (estado.batalha || estado.resultado) && (
              <button type="button" className="jdb-luta-recuar jdb-pendencia-manual" onClick={() => agir(estado.batalha ? 'acompanhar' : 'verResultado')}>
                <img src={arteJack(estado.batalha ? 'nav-atividades' : 'nav-diario')} alt="" />
                {t(estado.batalha ? 'acompanharPercurso' : 'verResultado')}
              </button>
            )}
            {ativo && estado.erro && <p className="jdb-preview-erro" role="status">{t(estado.erro)}</p>}
          </>
        )}

        <div className="jdb-centro" data-distribuido={tela === 'batalha' || tela === 'automaticas' ||
          (tela === 'mapa' && !dentro) || interiorDistribuido}>
        {tela === 'mapa' && (
          <section className="jdb-mundo" data-dentro={dentro} data-interior-distribuido={interiorDistribuido}>
            {dentro ? (
              Object.hasOwn(PREDIOS_CERVEJA, local) ? (
                <ProducaoCerveja key={local} local={local} estado={estado} t={t} agir={agir} voltar={() => setDentro(false)} />
              ) : LOJAS[local] ? (
                <>
                  <Loja key={local} local={local} estado={estado} t={t}
                    nomeLocal={nomeLocal} descricao={descricao} agir={agir} voltar={() => setDentro(false)} />
                  {acaoLocal && acaoLocal !== 'bengala' && (
                    <button type="button" className="jdb-preview-principal jdb-acao-grande" onClick={() => agir('interagir')}>
                      <img src={arteJack('estado-vitoria')} alt="" />{nomeObjetivo(acaoLocal, t)}
                    </button>
                  )}
                  <div className="jdb-tickets">
                    {(LOCAIS_DAS_ROTAS[local] ?? []).map(id => mostrarRota(id, true))}
                  </div>
                </>
              ) : (
              <section className="jdb-interior" aria-labelledby="jdb-interior-t">
                <figure className="jdb-interior-palco">
                  {interior
                    ? <img src={interior} alt="" draggable="false" />
                    : <img src={fundoCidade(cidade, noite)} alt="" draggable="false" className="jdb-interior-recorte"
                        style={{ '--jdb-posicao-recorte': pontoDoLocal(cidade, local).map(valor => `${valor}%`).join(' ') }} />}
                  <Chuva tipo={tempoAgora === 'nevoa' ? null : tempoAgora} parada={preferencias.movimento} />
                </figure>
                <div className="jdb-interior-controles">
                  <div className="jdb-balao">
                    {retrato && <img className="jdb-balao-retrato" src={retrato} alt="" />}
                    <h2 id="jdb-interior-t">{nomeLocal(local)}</h2>
                    <Datilo texto={descricao(local)} parado={preferencias.movimento} />
                  </div>
                  {acaoLocal && (
                    <button type="button" className="jdb-preview-principal jdb-acao-grande" onClick={() => agir('interagir')}>
                      <img src={arteJack('estado-vitoria')} alt="" />{nomeObjetivo(acaoLocal, t)}
                    </button>
                  )}
                  <div className="jdb-tickets">
                    {(LOCAIS_DAS_ROTAS[local] ?? []).map(id => mostrarRota(id, true))}
                  </div>
                  {local === 'oficina' && saldo.material > 0 && (
                    <div className="jdb-tickets">
                      <h3>{t('projetos')}</h3>
                      {estado.flags.rotaBoteco || estado.flags.rotaOficina
                        ? <p>{t('projetoEscolhido')}</p>
                        : Object.keys(SERVICOS).map(mostrarCompra)}
                    </div>
                  )}
                  <button type="button" className="jdb-voltar" data-jdb-voltar onClick={() => setDentro(false)}>
                    <img src={arteJack('nav-mapa')} alt="" />{t('voltarRua')}
                  </button>
                </div>
              </section>
              )
            ) : (
              <>
                <Cena key={cidade} estado={estado} noite={noite} nomeLocal={nomeLocal} t={t} destaque={destaque}
                  rodando={rodando} reduzido={preferencias.movimento} selecionar={selecionarLocal}
                  aoEscolher={setLocalTocado} escolhido={localTocado} visitar={() => setDentro(true)} />
                <div className="jdb-balao jdb-balao-rua">
                  <img className="jdb-balao-retrato" src={arteJack('retrato-jack')} alt="" />
                  <h2>{nomeLocal(localDoCartao)}</h2>
                  {motivoLocal ? <p className="jdb-motivo" role="status">{motivoLocal}</p>
                    : localDoCartao !== local ? <p role="status">{t('indoParaLocal').replace('{local}', nomeLocal(localDoCartao))}</p>
                    : <Datilo texto={objetivo === 'final' ? t('final') : dica(objetivo)} parado={preferencias.movimento} />}
                  {acessoCerveja && (
                    <button type="button" className="jdb-preview-principal" data-jdb-abrir-acesso={localDoCartao}
                      disabled={saldo[acessoCerveja.alvo] < acessoCerveja.quantidade}
                      onClick={() => agir('abrirAcessoCerveja', localDoCartao)}>
                      {t('abrirAcessoCerveja')}
                    </button>
                  )}
                  {localDoCartao === local && !travaDoLocal && <button type="button" className="jdb-preview-principal" onClick={() => setDentro(true)}>
                    {t('visitar')}{LOCAL_DA_TAREFA[objetivo] === local && <span className="jdb-exclama" aria-hidden="true">!</span>}
                  </button>}
                </div>
              </>
            )}
          </section>
        )}

        {tela === 'viagem' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('viagem')}</h2>
            {IDS_CIDADES.map(id => (
              <article className="jdb-expedicao" key={id}>
                <img className="jdb-expedicao-arte" alt=""
                  src={destinoLiberado(estado, id) ? fundoCidade(id, true) : arteJack(`cena-${id}-apagada`) ?? fundoCidade(id, true)} />
                <div><h3>{t(id)}</h3><p>{descricao(id)}</p>
                  {!destinoLiberado(estado, id) && <p className="jdb-motivo">{textoBloqueio(bloqueioDestino(estado, id), t)}</p>}
                </div>
                {id === cidade ? <span>{t('aqui')}</span>
                  : destinoLiberado(estado, id) && <button type="button" onClick={() => viajar(id)}>{t('ir')}</button>}
              </article>
            ))}
          </section>
        )}

        {tela === 'atividades' && (
          <section className="jdb-preview-painel jdb-preview-conteudo">
            <h2>{t('atividades')}</h2>
            <p className="jdb-vagas">{t('vagasAuto')}: {Array.from({ length: limiteAuto(estado) }, (_, i) => (
              <img key={i} src={arteJack('nav-atividades')} alt="" data-livre={i >= automaticas} />
            ))}</p>
            {listaExpedicoes.length ? listaExpedicoes.map(id => mostrarRota(id, true)) : <p>{t('nenhuma')}</p>}
          </section>
        )}

        {tela === 'bolsa' && <Bolsa estado={estado} t={t} descricao={descricao} agir={agir} />}

        {tela === 'batalha' && estado.batalha && (
          <Batalha batalha={estado.batalha} membros={estado.bando.membros} velocidade={velocidade}
            estoque={estado.estoqueCura} curaAuto={estado.curaAuto} nivelBando={nivelDoBando(estado)}
            tutorialCuraVisto={estado.flags.tutorialCura} t={t} agir={agir} />
        )}

        {tela === 'automaticas' && (batalhaAuto ? (
          <Batalha key={`${rotaAssistida}-${batalhaAuto.inicio}`} batalha={batalhaAuto} membros={estado.bando.membros}
            velocidade={velocidade * Math.max(1, atividadeAssistida.ritmo)} automatica t={t}
            navegacao={navegacaoAuto} resumo={avisoRodada} />
        ) : (
          <section className="jdb-automaticas-espera jdb-preview-painel jdb-preview-conteudo">
            {navegacaoAuto}
            {atividadeAssistida?.estado === 'aguardando'
              ? <p>{t('aguardando')} · {duracao(atividadeAssistida.proximo - segundos)}</p>
              : <p>{t('semAutomaticas')}</p>}
            {avisoRodada}
          </section>
        ))}

        {tela === 'resultado' && estado.resultado && <ResultadoBatalha resultado={estado.resultado} t={t} agir={agir} />}

        {tela === 'diario' && (
          <Diario estado={estado} objetivo={objetivo} nomeObjetivo={nomeObjetivo} nomeLocal={nomeLocal}
            t={t} dica={dica} eventoNome={eventoNome} duracao={duracao} parado={preferencias.movimento} agir={agir} descricao={descricao} />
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
                  <button type="button" onClick={() => agir('qaBonus')}>+100 {t('cerveja')} · +30 {t('notas')} · +20 {t('fragmentos')}</button>
                </>
              )}
              {estado.concluidas.ilha > 0 && <button type="button" onClick={() => agir('tela', 'final')}>{t('fimDetalhes')}</button>}
              {avisos.suportado && (
                <button type="button" disabled={avisos.permitido} onClick={avisos.pedir}>
                  {t('avisos')}{avisos.permitido ? ' ✓' : avisos.bloqueado ? ` · ${t('avisosBloqueados')}` : ''}
                </button>
              )}
              {pip.suportado && <button type="button" className="jdb-janela-mini" aria-pressed={!!pip.janela} onClick={pip.alternar}>{t('janelaMini')}</button>}
              <AlternarCura ativa={estado.curaAuto} t={t} agir={agir} />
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
        </div>
        {lateral}
        {painelAtivo && (
          <nav className="jdb-doca" data-apenas-desktop={!ativo} aria-label={t('mapa')}>
            {sessoes.map(id => (
              <button type="button" key={id} aria-pressed={tela === id} aria-label={t(id)}
                data-destaque={id === 'viagem' && !objetivoAqui && objetivo !== 'final'} onClick={() => {
                if (id === 'mapa') { setDentro(false); setLocalTocado(null) }
                agir('tela', id)
              }}>
                {arteJack(id === 'automaticas' ? 'acao-golpear' : `nav-${id}`) &&
                  <img src={arteJack(id === 'automaticas' ? 'acao-golpear' : `nav-${id}`)} alt="" width="30" height="30" />}
                <span>{t(id)}</span>
              </button>
            ))}
          </nav>
        )}
          </>
        )}
      </div>
      <AvisosNivel avisos={estado.avisosNivel} slot={slot} t={t} />
      <Ausencia relatorio={ativo && tela !== 'batalha' ? ausencia : null} t={t} fechar={fecharAusencia} />
      <DicaParado aberta={mostrarDica} t={t} texto={textoDaDica}
        onde={localObjetivo ? `${nomeLocal(localObjetivo)} · ${t(Object.entries(CIDADES).find(([, c]) => c.locais.includes(localObjetivo))?.[0])}` : null}
        aceitar={() => agir('dica', 'adiar')} adiar={() => agir('dica', 'adiar')} />
      {ativo && <MiniJack janela={pip.janela} estado={estado} t={t} objetivo={objetivo} nomeObjetivo={nomeObjetivo}
        duracao={duracao} fechar={pip.fechar} />}
    </main>
  )
}
