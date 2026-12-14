// Super Trunfo LDI — fluxo por slot do Grande Cassino.
import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useReader } from '../../../../context/ReaderContext'
import { sfx } from '../../../../lib/sfx'
import { cartasDaCopa, COPAS, ELEMENTOS_COPA, obterCartasPorIds, PAGINAS_ALBUM, RETRATOS_RIVAIS, TODAS_CARTAS } from './catalogo'
import conquistas from './conteudo/conquistas.json'
import { AberturaPack } from './Carta'
import { CONFIG_TORRES, MODIFICADORES_KRONOS, chaveCopa, classificacaoCopa, deckTematico, progressoConquista } from './regras'
import { abrirPackPremio, calcularLimitesAposta, coletarCofre, comprarPack, contarEvento, depositarDiario, movimentarFichas, resgatarCasa } from './carteira'
import { MESAS_CASSINO, mesaDesbloqueada } from './nivel'
import { carregarSlot, criarSaveVazio, criarTutoriaisVazios, ETAPAS_ABERTURA, obterUltimoSlot, salvarSlot, salvarUltimoSlot } from './save'
import MesaPartida from './MesaPartida'
import CenaDialogo, { roteiroDe } from './telas/CenaDialogo'
import { TelaClassico, TelaMapa, TelaCampanhas, TelaCofre, TelaAcervo } from './telas/TelasHistoria'
import ArteImg from './telas/ArteImg'
import TelaTitulo from './telas/TelaTitulo'
import TelaSlots from './telas/TelaSlots'
import {
  TelaCarteira, TelaCreditos, TelaDeck, TelaLoja, TelaMesas,
  TelaOpcoes, TelaTutorial,
} from './telas/TelasSecundarias'
import './Confronto.css'
import './telas/Telas.css'
import './telas/CassinoArte.css'

const TORRES = roteiroDe('torres').torres
const ELEMENTO_SEMANA = () => ELEMENTOS_COPA[Math.floor(Date.now() / 604800000) % ELEMENTOS_COPA.length]

function verificarAcervo(save, avisos = null) {
  for (const [id, cartas] of Object.entries(PAGINAS_ALBUM)) {
    if (save.progresso.album[id] || !cartas.every(c => save.cartasIds.includes(c.id))) continue
    save = marcarProgresso(movimentarFichas(save, 250, 'album', id), 'album', id, new Date().toISOString())
    avisos?.push({ tipo: 'album', id, fichas: 250 })
  }
  for (const conquista of conquistas) {
    const total = Object.keys(save.progresso.conquistas).length
    if (save.progresso.conquistas[conquista.id] || progressoConquista(save, conquista.id, total) < conquista.meta) continue
    const data = new Date().toISOString()
    save = marcarProgresso(movimentarFichas(save, conquista.fichas, 'conquista', conquista.id), 'conquistas', conquista.id, data)
    avisos?.push({ tipo: 'conquista', id: conquista.id, nome: conquista.nome, fichas: conquista.fichas })
    if (conquista.id === 'platina') save = marcarProgresso(save, 'trofeus', 'platina', data)
  }
  return save
}

function marcarProgresso(save, grupo, id, valor) {
  return { ...save, progresso: { ...save.progresso, [grupo]: { ...save.progresso[grupo], [id]: valor } } }
}

function falasCopa(id, fase) {
  const roteiro = roteiroDe('copas').copas
  const falas = roteiro[`copa_${id === 'livre' ? 'mundial' : id}`][fase]
  return id === 'nivel50' ? [...falas, ...roteiro.copa_rua[fase]] : falas
}

function resolverMesaRapida(save) {
  const treino = MESAS_CASSINO[0]
  if (!save) return treino
  const candidata = MESAS_CASSINO.find(m => m.id === save.ultimaMesa) || treino
  const liberada = mesaDesbloqueada(candidata, save)
  const { livre, podeApostar } = calcularLimitesAposta(save.fichas, candidata)
  return liberada && (livre || podeApostar) ? candidata : treino
}

export default function Confronto() {
  const navegar = useNavigate()
  const { t, tt, locale } = useLanguage()
  const { setReaderMode } = useReader()
  const [tela, setTela] = useState('titulo')
  const [slot, setSlot] = useState(null)
  const [save, setSave] = useState(null)
  const [voltarCarteira, setVoltarCarteira] = useState('mapa')
  const [voltarDeck, setVoltarDeck] = useState('mapa')
  const [retomada, setRetomada] = useState(null)
  const [destinoAnterior, setDestinoAnterior] = useState(null)
  const [mesa, setMesa] = useState(null)
  const [deck, setDeck] = useState([])
  const [opcoes, setOpcoes] = useState(() => criarSaveVazio().opcoes)
  const [replay, setReplay] = useState(false)
  const [campanha, setCampanha] = useState(null)
  const [apresentacao, setApresentacao] = useState(null)
  const [premio, setPremio] = useState(null)
  const [coleta, setColeta] = useState(0)
  const [avisoAcervo, setAvisoAcervo] = useState(null)
  const saguao = () => setTela('mapa')
  const contextoPartida = useMemo(() => ({ mesa, deck, campanha, voltarDeck }), [mesa, deck, campanha, voltarDeck])

  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  useEffect(() => {
    if (!avisoAcervo) return undefined
    const timer = setTimeout(() => setAvisoAcervo(null), 4600)
    return () => clearTimeout(timer)
  }, [avisoAcervo])

  function gravar(atual, numero = slot) {
    const novos = []
    const salvo = salvarSlot(numero, verificarAcervo(atual, novos))
    setSave(salvo)
    if (novos.length) {
      setAvisoAcervo(novos[novos.length - 1])
      if (salvo?.opcoes?.sfx) sfx.victory?.()
    }
    return salvo
  }

  function mostrar(cena, falas, proxima) {
    if (falas?.length) setApresentacao({ cena, falas, proxima })
    else proxima()
  }

  function abrirCofre(numero, atual, manterColeta = false) {
    const resultado = coletarCofre(numero, atual)
    if (resultado.valor || !manterColeta) setColeta(resultado.valor)
    return resultado.save
  }

  function onEntrarSlot(numero, dados) {
    const inicial = dados || criarSaveVazio()
    const atualizado = gravar(abrirCofre(numero, depositarDiario(numero, inicial).save), numero)
    salvarUltimoSlot(numero)
    setSlot(numero)
    setOpcoes(atualizado.opcoes)
    setReplay(false)
    setVoltarCarteira('mapa')
    setDestinoAnterior(null)
    setRetomada(null)
    setCampanha(null)
    setPremio(null)
    const emCurso = atualizado.partidaEmCurso
    if (emCurso?.mesa && emCurso?.estado && emCurso.aposta === (atualizado.carteira.apostaPendente?.id ?? null)) {
      setMesa(emCurso.mesa)
      setDeck(emCurso.deck)
      setCampanha(emCurso.campanha)
      setVoltarDeck(emCurso.voltarDeck)
      setRetomada(emCurso.estado)
      setTela('partida')
      return
    }
    setTela(atualizado.partidasJogadas || atualizado.etapaAbertura === 'concluida' ? 'mapa' : atualizado.etapaAbertura)
  }

  function entrarDoTitulo() {
    const numero = slot ?? obterUltimoSlot() ?? 1
    const existente = carregarSlot(numero)
    const inicial = existente || salvarSlot(numero, criarSaveVazio())
    onEntrarSlot(numero, inicial)
  }

  function escolherCampanha(tipo, id, dificil = false, reiniciar = false, modEscolha = null) {
    const atual = carregarSlot(slot) ?? save
    const torre = tipo === 'torres'
    const config = torre ? CONFIG_TORRES[id] : COPAS[id]
    const anterior = atual.progresso[tipo][id]
    if (torre) {
      const registro = anterior ?? { fase: 0, recorde: 0 }
      if (registro.fase >= TORRES[id].andares.length && !reiniciar) return
      const fase = reiniciar ? 0 : registro.fase
      const andar = TORRES[id].andares[fase]
      dificil = reiniciar || registro.dificil === undefined ? dificil : registro.dificil
      const modSalvo = reiniciar || registro.modificador === undefined ? modEscolha : registro.modificador
      const modAtivo = modSalvo && modSalvo !== 'padrao'
        ? modSalvo
        : (id === 'torre_kronos' || dificil ? MODIFICADORES_KRONOS[fase] : null)
      setCampanha({ tipo, id, fase, config, dificil, reiniciar, modificador: modSalvo || 'padrao' })
      setMesa({
        id, tamDeck: config.tamanho, tetoNivel: config.teto, turnos: config.tamanho, apostaMin: 0,
        rival: andar.desafiante, arena: id, falas: [andar.fala], revanche: registro.revanche && !reiniciar,
        modificador: modAtivo,
        deckRival: deckTematico(TODAS_CARTAS, config.tamanho, RETRATOS_RIVAIS[andar.desafiante], dificil),
      })
      setVoltarDeck(tipo)
      setTela('deck')
      return
    }
    const nova = !anterior?.ativa
    const elemento = nova && id === 'elemental' ? ELEMENTO_SEMANA() : anterior?.elemento
    const registro = nova ? {
      ativa: true, fase: 0, dificil, elemento, invicta: true,
      chave: id === 'campeao' ? [[[null, config.chave[0]]]] : chaveCopa(config.chave, dificil),
      historico: anterior?.historico ?? [],
    } : anterior
    const { fase, chave } = registro
    const rival = chave[fase][0][1]
    const pool = cartasDaCopa(id, elemento)
    const elegiveis = pool.filter(c => atual.cartasIds.includes(c.id))
    if (elegiveis.length < 3) return
    const tamanho = elegiveis.length >= 5 ? 5 : 3
    setCampanha({ tipo, id, fase, config, registro, nova })
    setMesa({
      id, rival, arena: `arena_${id}`, turnos: tamanho, tamDeck: tamanho, tetoNivel: config.teto, apostaMin: 0,
      deckRival: deckTematico(pool, tamanho, RETRATOS_RIVAIS[rival], registro.dificil),
      modificador: registro.dificil ? MODIFICADORES_KRONOS[fase] : null,
    })
    setVoltarDeck(tipo)
    setTela('deck')
  }

  function iniciarPartida(selecionadas) {
    setRetomada(null)
    if (campanha) {
      const { tipo, id, fase, config, nova, registro, reiniciar, dificil } = campanha
      const atual = carregarSlot(slot) ?? save
      const taxa = tipo === 'torres' || nova ? config.taxa : 0
      if (atual.fichas < taxa) { setTela(tipo); return }
      const tentativa = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
      const corrente = atual.progresso[tipo][id]
      if ((tipo === 'torres' && !reiniciar && (corrente?.fase ?? 0) !== fase) ||
          (tipo === 'copas' && (nova ? corrente?.ativa : !corrente?.ativa || corrente.fase !== fase))) {
        setSave(atual)
        setTela(tipo)
        return
      }
      let proximo = taxa ? movimentarFichas(atual, -taxa, 'inscricao', id) : atual
      if (tipo === 'torres') {
        const torre = atual.progresso.torres[id]
        proximo = marcarProgresso(proximo, 'torres', id, {
          ...torre, fase, tentativa,
          dificil: reiniciar ? dificil : torre?.dificil ?? dificil,
          modificador: reiniciar ? campanha.modificador : torre?.modificador ?? campanha.modificador,
          recorde: torre?.recorde ?? 0,
        })
      } else proximo = marcarProgresso(proximo, 'copas', id, { ...(nova ? registro : corrente), tentativa })
      const novaCampanha = { ...campanha, tentativa }
      setCampanha(novaCampanha)
      gravar({
        ...proximo,
        partidaEmCurso: { mesa, deck: selecionadas, campanha: novaCampanha, voltarDeck, estado: {}, aposta: null },
      })
      if (tipo === 'copas') {
        const falas = [...(nova ? falasCopa(id, 'abertura') : []),
          ...(fase === registro.chave.length - 1 ? falasCopa(id, 'final') : [])]
        mostrar('copa', falas, () => setTela('partida'))
      } else setTela('partida')
    } else {
      const atual = carregarSlot(slot) ?? save
      gravar({
        ...atual,
        ultimaMesa: mesa.id,
        partidaEmCurso: { mesa, deck: selecionadas, campanha: null, voltarDeck, estado: {}, aposta: null },
      })
      setTela('partida')
    }
    setDeck(selecionadas)
  }

  function resultadoCampanha(atual, venceu, placar) {
    if (!campanha) return gravar(atual)
    const { tipo, id, fase } = campanha
    const corrente = atual.progresso[tipo][id]
    if (corrente?.tentativa !== campanha.tentativa || corrente.fase !== fase) return gravar(atual)
    const registro = { ...corrente, tentativa: null }
    const data = new Date().toISOString()
    let proximo = atual
    let premiar = false
    if (tipo === 'torres') {
      const altura = TORRES[id].andares.length
      const avancou = venceu ? fase + 1 : fase
      proximo = marcarProgresso(proximo, tipo, id, {
        ...registro, fase: avancou, recorde: Math.max(registro.recorde, avancou), revanche: !venceu,
      })
      if (venceu) proximo = movimentarFichas(proximo, 50 + (fase + 1) * 20, 'andar', id)
      premiar = avancou === altura
    } else {
      const total = registro.chave.length
      const invicta = registro.invicta && placar[1] === 0
      premiar = venceu && fase + 1 === total
      if (venceu && !premiar) {
        proximo = marcarProgresso(proximo, tipo, id, { ...registro, fase: fase + 1, invicta })
      } else {
        const { lugar, pontos, parte } = classificacaoCopa(venceu ? fase + 1 : fase, total, venceu)
        proximo = marcarProgresso(proximo, tipo, id, {
          ...registro, ativa: false, invicta,
          historico: [...registro.historico, { lugar, pontos, data, dificil: registro.dificil }],
        })
        const fichas = Math.round((campanha.config.taxa * (total === 1 ? 2 : 8) + 200) * parte)
        if (fichas) proximo = movimentarFichas(proximo, fichas, 'premio_copa', id)
        if (premiar) proximo = contarEvento(proximo, {
          copa_primeira: 1, copas_5: 1, copa_dificil: Number(registro.dificil), invicto_copa: Number(invicta),
        })
      }
    }
    if (premiar) {
      if (!proximo.progresso.trofeus[id]) proximo = marcarProgresso(proximo, 'trofeus', id, data)
      if (tipo === 'torres' || id === 'campeao') {
        if (id === 'campeao' && !proximo.cartasIds.includes(RETRATOS_RIVAIS.kronos)) {
          proximo = { ...proximo, cartasIds: [...proximo.cartasIds, RETRATOS_RIVAIS.kronos] }
        }
        const pack = abrirPackPremio(proximo)
        proximo = pack.save
        setPremio({ pack, trofeu: id, copa: tipo === 'copas' ? id : null })
      } else setPremio({ copa: id, trofeu: id })
    }
    return gravar(proximo)
  }

  function sairPartida() {
    const atual = carregarSlot(slot) ?? save
    setSave(salvarSlot(slot, { ...atual, partidaEmCurso: null }) ?? atual)
    setRetomada(null)
    const destino = campanha?.tipo ?? voltarDeck ?? 'mesas'
    setTela(destino)
    if (premio?.copa) {
      mostrar('premiacao', falasCopa(premio.copa, 'premiacao'), () => {
        if (!premio.pack) setPremio(null)
      })
    }
  }

  function onAlterarOpcoes(novas) {
    setOpcoes(novas)
    if (slot != null && save) setSave(salvarSlot(slot, { ...save, opcoes: novas }) || save)
  }

  function avancarAbertura() {
    const proxima = ETAPAS_ABERTURA[ETAPAS_ABERTURA.indexOf(tela) + 1]
    if (!replay && slot != null && save) {
      const atual = carregarSlot(slot) ?? save
      const etapaSalva = ETAPAS_ABERTURA.indexOf(atual.etapaAbertura)
      if (etapaSalva < ETAPAS_ABERTURA.indexOf(proxima)) {
        setSave(salvarSlot(slot, { ...atual, etapaAbertura: proxima }) ?? atual)
      } else {
        setSave(atual)
      }
    }
    if (proxima === 'concluida') {
      setTela(replay ? 'opcoes' : 'mapa')
      setReplay(false)
    } else {
      setTela(proxima)
    }
  }

  function irPeloMapa(id) {
    setDestinoAnterior(id)
    setVoltarCarteira('mapa')
    if (id === 'cofre' && slot != null && save) {
      gravar(abrirCofre(slot, depositarDiario(slot, save).save, true))
    } else if (['carteira', 'loja', 'colecao'].includes(id) && slot != null && save) {
      setSave(depositarDiario(slot, save).save)
    }
    setTela(id)
  }

  function jogarAgora() {
    const escolhida = resolverMesaRapida(save)
    setCampanha(null)
    setMesa(escolhida)
    setVoltarDeck('mapa')
    setTela('deck')
  }

  function resetarSlot(alvo) {
    if (slot == null || !save) return
    const atual = carregarSlot(slot) ?? save
    if (alvo === 'tutoriais') {
      setSave(salvarSlot(slot, { ...atual, tutoriaisVistos: criarTutoriaisVazios() }) || atual)
    } else if (alvo === 'campanhas') {
      setCampanha(null)
      setSave(salvarSlot(slot, { ...atual, progresso: { ...atual.progresso, torres: {}, copas: {} } }) || atual)
    } else if (alvo === 'conquistas') {
      setSave(salvarSlot(slot, { ...atual, progresso: { ...atual.progresso, conquistas: {} } }) || atual)
    }
  }

  const toastAcervo = avisoAcervo && (
    <button type="button" role="status" aria-live="polite"
      className={`st-toast-acervo${opcoes.reduzirMovimento ? ' is-sem-movimento' : ''}`}
      onClick={() => setAvisoAcervo(null)}>
      <ArteImg nome={avisoAcervo.tipo === 'album' ? 'ui/ficha_25_caveira' : `ui/conquista_${avisoAcervo.id}`}
        fallbackNome="trofeu_platina" className="st-toast-icone" decorativa />
      <span>
        <strong>{avisoAcervo.tipo === 'album' ? tt('cf.toast_album') : tt('cf.toast_conquista')}</strong>
        <small>
          {avisoAcervo.tipo === 'album' ? tt(`cf.e4_album_${avisoAcervo.id}`) : (avisoAcervo.nome?.[locale] ?? avisoAcervo.nome?.pt)}
          {' · '}+{avisoAcervo.fichas}
        </small>
      </span>
    </button>
  )

  const metaTitulo = `${t('site.games.nomes.trumps')} — Illusion Fight`
  const metaDesc = t('site.games.vitrine.trunfo')
  const helmet = (
    <Helmet>
      <title>{metaTitulo}</title>
      <meta name="description" content={metaDesc} />
      <meta property="og:title" content={metaTitulo} />
      <meta property="og:description" content={metaDesc} />
      <meta property="og:url" content="https://illusionfight.com/games/toptrumps/" />
      <meta property="og:image" content="https://illusionfight.com/og/toptrumps.jpg" />
      <meta property="og:type" content="website" />
    </Helmet>
  )

  const renderizarTela = () => {
    if (apresentacao) {
      return (
        <CenaDialogo
          key={apresentacao.cena}
          cena={apresentacao.cena}
          falas={apresentacao.falas}
          tt={tt}
          reduzirMovimento={opcoes.reduzirMovimento}
          onFechar={() => {
            setApresentacao(null)
            apresentacao.proxima()
          }}
        />
      )
    }
    if (premio?.pack && tela !== 'partida') return <AberturaPack compra={premio.pack} tt={tt} onFechar={() => setPremio(null)} />

    if (tela === 'classico') return <TelaClassico onFechar={avancarAbertura} tt={tt} />
    if (ETAPAS_ABERTURA.includes(tela)) {
      return (
        <CenaDialogo
          key={tela}
          cena={tela}
          tt={tt}
          onFechar={avancarAbertura}
          onPular={tela === 'abertura' ? () => {
            if (!replay) {
              const atual = carregarSlot(slot) ?? save
              setSave(salvarSlot(slot, { ...atual, etapaAbertura: 'concluida' }) ?? atual)
            }
            setTela(replay ? 'opcoes' : 'mapa')
            setReplay(false)
          } : undefined}
          reduzirMovimento={opcoes.reduzirMovimento}
        />
      )
    }

    if (tela === 'titulo') return <TelaTitulo onAvancar={entrarDoTitulo} tt={tt} />
    if (tela === 'slots') {
      return (
        <TelaSlots
          slotAtual={slot}
          onEntrarSlot={(n, d) => onEntrarSlot(n, d)}
          onVoltar={() => {
            if (slot != null && !carregarSlot(slot)) {
              setSlot(null)
              setSave(null)
              setTela('titulo')
              return
            }
            setTela(save ? 'opcoes' : 'titulo')
          }}
          tt={tt}
        />
      )
    }
    if (tela === 'tutorial') return <TelaTutorial onFechar={() => setTela('opcoes')} tt={tt} />
    if (tela === 'opcoes') {
      return (
        <TelaOpcoes
          opcoes={opcoes}
          onAlterar={onAlterarOpcoes}
          onVoltar={saguao}
          onTrocarSlot={() => setTela('slots')}
          onRever={() => { setReplay(true); setTela('abertura') }}
          onTutorial={() => setTela('tutorial')}
          onCreditos={() => setTela('creditos')}
          temSlot={slot != null && Boolean(save)}
          onResetarSlot={resetarSlot}
          tt={tt}
        />
      )
    }
    if (tela === 'creditos') return <TelaCreditos onVoltar={() => setTela('opcoes')} tt={tt} />

    if (!save) return <TelaTitulo onAvancar={entrarDoTitulo} tt={tt} />

    if (tela === 'mapa') {
      return (
        <>
          {toastAcervo}
          <TelaMapa
            save={save}
            destinoAnterior={destinoAnterior}
            mesaRapida={resolverMesaRapida(save)}
            onJogarAgora={jogarAgora}
            onDestino={irPeloMapa}
            onVoltar={() => setTela('titulo')}
            onSair={() => navegar('/games')}
            tt={tt}
            coleta={coleta}
            reduzir={opcoes.reduzirMovimento}
          />
        </>
      )
    }

    const cartas = obterCartasPorIds(save.cartasIds)
    if (['colecao', 'conquistas', 'trofeus'].includes(tela)) {
      return (
        <>
          {toastAcervo}
          <TelaAcervo key={tela} tela={tela} save={save} idioma={locale} onVoltar={saguao} onReplay={setTela} tt={tt} />
        </>
      )
    }
    if (tela === 'cofre') {
      return (
        <>
          {toastAcervo}
          <TelaCofre save={save} coleta={coleta} onColetar={() => gravar(abrirCofre(slot, save))} onVoltar={saguao} tt={tt} />
        </>
      )
    }
    if (['torres', 'copas'].includes(tela)) {
      return (
        <>
          {toastAcervo}
          <TelaCampanhas
            key={tela}
            tela={tela}
            torres={TORRES}
            save={save}
            idioma={locale}
            selecionada={campanha?.tipo === tela ? campanha.id : undefined}
            elemento={ELEMENTO_SEMANA()}
            onVoltar={saguao}
            onJogar={escolherCampanha}
            tt={tt}
          />
        </>
      )
    }
    if (tela === 'carteira') {
      return (
        <>
          {toastAcervo}
          <TelaCarteira save={save} onResgate={() => setSave(resgatarCasa(slot, save).save)} onVoltar={() => setTela(voltarCarteira)} tt={tt} />
        </>
      )
    }
    if (tela === 'loja') {
      return (
        <>
          {toastAcervo}
          <TelaLoja
            save={save}
            onComprar={id => {
              const resultado = comprarPack(slot, save, id)
              resultado.save = gravar(resultado.save)
              return resultado
            }}
            onVoltar={saguao}
            tt={tt}
          />
        </>
      )
    }
    if (tela === 'mesas') {
      return (
        <TelaMesas
          save={save}
          onMesa={escolhida => {
            setCampanha(null)
            setMesa(escolhida)
            setVoltarDeck('mesas')
            setTela('deck')
          }}
          onCarteira={() => {
            setVoltarCarteira('mesas')
            setSave(depositarDiario(slot, save).save)
            setTela('carteira')
          }}
          onVoltar={saguao}
          tt={tt}
        />
      )
    }
    if (tela === 'deck') {
      const pool = campanha?.tipo === 'copas'
        ? cartasDaCopa(campanha.id, campanha.registro.elemento).filter(c => save.cartasIds.includes(c.id))
        : cartas
      return (
        <TelaDeck
          cartas={pool}
          mesa={mesa}
          onJogar={iniciarPartida}
          onVoltar={() => setTela(campanha?.tipo ?? voltarDeck)}
          tt={tt}
        />
      )
    }

    return (
      <>
        {toastAcervo}
        <MesaPartida
          key={mesa.revancheId || 0}
          mesa={mesa}
          deck={deck}
          slot={slot}
          save={save}
          onSave={setSave}
          retomada={retomada}
          contexto={contextoPartida}
          onResultado={resultadoCampanha}
          trofeu={premio?.trofeu}
          onSairMesa={sairPartida}
          onRevanche={campanha ? null : rival => {
            setRetomada(null)
            setMesa({ ...mesa, rival, revanche: true, revancheId: (mesa.revancheId || 0) + 1 })
          }}
          tt={tt}
        />
      </>
    )
  }

  return <>{helmet}{renderizarTela()}</>
}
