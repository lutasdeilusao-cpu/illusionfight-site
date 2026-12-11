// Esconde-esconde nos 5 cômodos (Unity: ModoEsconde.cs + OverlayConviteEsconde + TelaSantuario).
// Retrato: toca direto no objeto; desliza/abas trocam de cômodo; botão Dica embaixo.
// Teclado: setas escolhem, Enter investiga, Q/E trocam de cômodo, H dica, Esc sai. Mouse: clique.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { getCriaturaById } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import {
  ESCONDE_COMODOS,
  ESCONDE_REGRAS,
  calcularDica,
  iniciarSessaoRetorno,
  pontosEsconderijo,
} from '../engine/tamaRetorno'
import { tamaAsset } from '../engine/tamaAssets'
import { sfx } from '../sfx'
import TamaSprite6x from './TamaSprite6x'
import TamaTutorial from './TamaTutorial'
import '../Tama2Esconde.css'

const DICIONARIOS = import.meta.glob('../conteudo/i18n/{pt,en,es,ja,ko,zh-Hans,zh-Hant}.json', { import: 'default' })

// Arte da Unity (Resources/Art): molduras, faixas, balão, botões e VFX. Nada de emoji nem painel chapado.
const url = (c) => { const u = tamaAsset(c); return u ? `url("${u}")` : 'none' }
const arteCss = () => ({
  '--esc-painel': url('UI/painel'),
  '--esc-faixa': url('UI/faixa-aviso'),
  '--esc-abas': url('UI/faixa-abas'),
  '--esc-botao': url('UI/botao-normal'),
  '--esc-botao-foco': url('UI/botao-foco'),
  '--esc-balao': url('UI/balao-fala'),
  '--esc-balao-pensa': url('UI/balao-pensa'),
  '--esc-balao-grito': url('UI/balao-grito'),
  '--esc-luz': url('VFX/particula-luz'),
})
const img = (c) => tamaAsset(c) || undefined

function arteComodo(comodo, periodo) {
  return tamaAsset(comodo === 'sala' ? `Cenarios/cenario-${periodo}` : `Cenarios/comodo-${comodo}-${periodo}`)
}

/** Textos da Unity (conteudo/i18n, 7 idiomas) com queda para o i18n do site (PT/EN/ES). */
function useEscondeT() {
  const { t, locale } = useLanguage()
  const [dic, setDic] = useState({})
  useEffect(() => {
    let vivo = true
    const carregar = async (id) => {
      const f = DICIONARIOS[`../conteudo/i18n/${id}.json`]
      return f ? f() : null
    }
    Promise.all([carregar(locale), locale === 'pt' ? null : carregar('pt')]).then(([a, b]) => {
      if (vivo) setDic({ a, b })
    })
    return () => { vivo = false }
  }, [locale])
  return useCallback((chave, params = {}) => {
    const achar = (raiz) => chave.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), raiz)
    const bruto = [dic.a, dic.b].map(achar).find((v) => typeof v === 'string')
    if (bruto === undefined) return t(chave, params)
    return bruto.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? params[k] : `{${k}}`))
  }, [dic, t])
}

function ConviteEsconde({ pet, te, onProcurar, onDepois }) {
  const botao = useRef(null)
  useEffect(() => {
    botao.current?.focus()
    sfx.abrirPainel()
    const tecla = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onDepois() }
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); e.stopImmediatePropagation(); onProcurar() }
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [onProcurar, onDepois])
  const nome = pet.apelido || getCriaturaById(pet.criaturaId).nome
  return (
    <div className="t2-esc-convite-fundo" style={arteCss()} role="dialog" aria-modal="true" aria-labelledby="t2-esc-convite-titulo">
      <div className="t2-esc-convite">
        <h2 id="t2-esc-convite-titulo">{te('tama.esconde.conviteTitulo')}</h2>
        <div className="t2-esc-convite-pet" aria-hidden="true">
          <TamaSprite6x criaturaId={pet.criaturaId} reacao="feliz" size={150} />
        </div>
        <p>{te('tama.esconde.conviteFala', { nome })}</p>
        <div className="t2-esc-convite-botoes">
          <button ref={botao} type="button" className="t2-esc-btn is-foco" onClick={onProcurar}>
            {te('tama.esconde.procurar')}
          </button>
          <button type="button" className="t2-esc-btn" onClick={onDepois}>
            {te('tama.esconde.depois')}
          </button>
        </div>
      </div>
    </div>
  )
}

function Exploracao({ pet, missao, periodo, te, t, onFim }) {
  const concluirMissaoRetorno = useTama2Store((s) => s.concluirMissaoRetorno)
  const [comodo, setComodo] = useState('sala')
  const [foco, setFoco] = useState(0)
  const [checados, setChecados] = useState(() => new Set())
  const [fala, setFala] = useState('')
  const [tremer, setTremer] = useState('')
  const [pulsar, setPulsar] = useState('')
  const [tipoFala, setTipoFala] = useState('')
  const [achou, setAchou] = useState(null)
  const errados = useRef(0)
  const proxDica = useRef(0)
  const cena = useRef(null)
  const swipe = useRef(null)
  const bloqueiaClique = useRef(false)
  const pontos = useMemo(() => pontosEsconderijo(comodo), [comodo])
  const criatura = getCriaturaById(pet.criaturaId)
  const nome = pet.apelido || criatura.nome
  const idxComodo = ESCONDE_COMODOS.indexOf(comodo)

  useEffect(() => { setFoco(Math.floor(pontos.length / 2)) }, [pontos])
  useEffect(() => { sfx.abrirPainel() }, [])

  const trocarComodo = useCallback((destino) => {
    if (achou || destino === comodo) return
    sfx.swipe()
    setComodo(destino)
    setFala('')
    setPulsar('')
  }, [achou, comodo])

  const passoComodo = useCallback((d) => {
    const n = ESCONDE_COMODOS.length
    trocarComodo(ESCONDE_COMODOS[(idxComodo + d + n) % n])
  }, [idxComodo, trocarComodo])

  const investigar = useCallback((ponto) => {
    if (achou || !ponto) return
    if (comodo === missao.comodo && ponto.id === missao.esconderijo) {
      const res = concluirMissaoRetorno()
      if (!res.ok) return
      sfx.conclusao()
      sfx.vozPet(criatura.slug, 'feliz')
      setAchou({ res, ponto })
      setFala(te('tama.esconde.achou')); setTipoFala('is-grito')
      return
    }
    setChecados((c) => new Set(c).add(`${comodo}:${ponto.id}`))
    sfx.movelBalanca()
    setTremer(ponto.id)
    setTimeout(() => setTremer(''), 300)
    setFala(te('tama.esconde.erro')); setTipoFala('')
  }, [achou, comodo, missao, concluirMissaoRetorno, criatura.slug, te])

  const pedirDica = useCallback(() => {
    if (achou) return
    const agora = Date.now()
    if (agora < proxDica.current) { sfx.erro(); return }
    proxDica.current = agora + ESCONDE_REGRAS.cooldownDicaSeg * 1000
    sfx.vozPet(criatura.slug, 'chamando')
    const d = calcularDica({
      comodoAtual: comodo, comodoEscondido: missao.comodo, esconderijo: missao.esconderijo,
      foco: pontos[foco], errados: errados.current,
    })
    errados.current = d.erradosNovo
    setTipoFala(d.chave === 'dicaComodoFrio' || d.chave === 'dicaComodoMorno' ? '' : 'is-pensa')
    setFala(te(`tama.esconde.${d.chave}`, { comodo: t(`tama.casa.${missao.comodo}`) }))
    const alvo = d.pulsarComodo ? `c:${d.pulsarComodo}` : d.quente ? `p:${missao.esconderijo}` : ''
    setPulsar(alvo)
    if (alvo) setTimeout(() => setPulsar(''), 1500)
  }, [achou, comodo, missao, pontos, foco, criatura.slug, te, t])

  // Achou: sai sozinho depois de alguns segundos (ou no botão Continuar)
  useEffect(() => {
    if (!achou) return undefined
    const id = setTimeout(onFim, ESCONDE_REGRAS.saidaAposAcharSeg * 1000 + 2500)
    return () => clearTimeout(id)
  }, [achou, onFim])

  // Teclado: capturado antes do Santuario (setas/Enter já têm outro uso lá)
  useEffect(() => {
    const tecla = (e) => {
      const k = e.key.toLowerCase()
      const mapa = {
        arrowleft: () => setFoco((f) => (f - 1 + pontos.length) % Math.max(1, pontos.length)),
        arrowup: () => setFoco((f) => (f - 1 + pontos.length) % Math.max(1, pontos.length)),
        arrowright: () => setFoco((f) => (f + 1) % Math.max(1, pontos.length)),
        arrowdown: () => setFoco((f) => (f + 1) % Math.max(1, pontos.length)),
        enter: () => (achou ? onFim() : investigar(pontos[foco])),
        ' ': () => (achou ? onFim() : investigar(pontos[foco])),
        q: () => passoComodo(-1),
        e: () => passoComodo(1),
        pageup: () => passoComodo(-1),
        pagedown: () => passoComodo(1),
        h: pedirDica,
        escape: onFim,
      }
      if (!mapa[k] || e.target?.closest?.('dialog[open]')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      mapa[k]()
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [pontos, foco, achou, investigar, passoComodo, pedirDica, onFim])

  // Deslizar na cena troca de cômodo
  const aoApertar = (e) => { swipe.current = { x: e.clientX, y: e.clientY }; bloqueiaClique.current = false }
  const aoSoltar = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      bloqueiaClique.current = true
      passoComodo(dx < 0 ? 1 : -1)
    }
  }

  const escondido = comodo === missao.comodo ? pontos.find((p) => p.id === missao.esconderijo) : null

  return (
    <div className="t2-esc" style={arteCss()} role="dialog" aria-modal="true" aria-label={te('tama.esconde.titulo')}>
      <div className="t2-esc-miolo">
        <header className="t2-esc-topo">
          <h2>{te('tama.esconde.titulo')}</h2>
          <button type="button" className="t2-esc-btn t2-esc-sair" onClick={onFim}>
            {t('tama.esconde.btnSair')}
          </button>
        </header>

        <nav className="t2-esc-abas" aria-label={t('tama.esconde.comodosAria')}>
          {ESCONDE_COMODOS.map((id) => (
            <button
              key={id}
              type="button"
              className={`t2-esc-aba ${id === comodo ? 'is-atual' : ''} ${pulsar === `c:${id}` ? 'is-pulso' : ''}`}
              aria-current={id === comodo ? 'location' : undefined}
              onClick={() => trocarComodo(id)}
            >
              {t(`tama.casa.${id}`)}
            </button>
          ))}
        </nav>

        <div
          ref={cena}
          className="t2-esc-cena"
          style={{ '--esc-bg': `url("${arteComodo(comodo, periodo)}")` }}
          role="group"
          aria-label={t('tama.esconde.cenaAria')}
          onPointerDown={aoApertar}
          onPointerUp={aoSoltar}
          onPointerCancel={() => { swipe.current = null }}
        >
          {pontos.map((p, i) => (
            <button
              key={`${comodo}-${p.id}`}
              type="button"
              className={[
                't2-esc-ponto',
                i === foco && !achou ? 'is-foco' : '',
                checados.has(`${comodo}:${p.id}`) ? 'is-checado' : '',
                tremer === p.id ? 'is-tremer' : '',
                pulsar === `p:${p.id}` ? 'is-quente' : '',
              ].join(' ')}
              style={{
                left: `${(p.x - p.w / 2) * 100}%`,
                top: `${(1 - p.y - p.h / 2) * 100}%`,
                width: `${p.w * 100}%`,
                height: `${p.h * 100}%`,
              }}
              aria-label={te(`tama.esconde.movel.${p.id}`)}
              onClick={() => {
                if (bloqueiaClique.current) { bloqueiaClique.current = false; return }
                setFoco(i)
                investigar(p)
              }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setFoco(i) }}
            >
              {i === foco && !achou && (
                <>
                  <img className="t2-esc-estrela" src={img('VFX/particula-estrela')} alt="" />
                  <span className="t2-esc-placa">{te(`tama.esconde.movel.${p.id}`)}</span>
                </>
              )}
              {checados.has(`${comodo}:${p.id}`) && <img className="t2-esc-marca" src={img('UI/selo-completo')} alt="" />}
            </button>
          ))}

          {achou && (
            <div className="t2-esc-ganhos">
              <span className="t2-esc-ganho">+{achou.res.moedas}<img src={img('Icones/st-moeda')} alt="" /></span>
              <span className="t2-esc-ganho is-xp">+{achou.res.xp} XP</span>
            </div>
          )}
          {achou && escondido && (
            <div
              className="t2-esc-achado"
              style={{ left: `${escondido.ex * 100}%`, top: `${(1 - escondido.ey) * 100}%` }}
            >
              <TamaSprite6x criaturaId={pet.criaturaId} reacao="feliz" size={96} />
              <img className="t2-esc-brilho" src={img('VFX/particula-brilho')} alt="" />
            </div>
          )}
        </div>

        <div className="t2-esc-fala" aria-live="polite">
          {fala ? (
            <div className={`t2-esc-balao ${tipoFala}`} key={fala}><strong>{nome}:</strong> {fala}</div>
          ) : (
            <p className="t2-esc-ajuda">{t('tama.esconde.dicaToque')}</p>
          )}
        </div>

        <ul className="t2-esc-chips" aria-label={t('tama.esconde.objetosAria')}>
          {pontos.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className={`t2-esc-btn t2-esc-chip ${i === foco && !achou ? 'is-foco' : ''} ${checados.has(`${comodo}:${p.id}`) ? 'is-checado' : ''}`}
                onClick={() => { setFoco(i); investigar(p) }}
              >
                {te(`tama.esconde.movel.${p.id}`)}
              </button>
            </li>
          ))}
        </ul>

        <footer className="t2-esc-rodape">
          {achou ? (
            <button type="button" className="t2-esc-btn is-foco t2-esc-dica" onClick={onFim} autoFocus>
              {t('tama.esconde.continuar')}
            </button>
          ) : (
            <button type="button" className="t2-esc-btn is-foco t2-esc-dica" onClick={pedirDica}>
              {t('tama.esconde.btnDica')}
            </button>
          )}
          <p className="t2-esc-teclas">{t('tama.esconde.dicaTeclado')}</p>
        </footer>
      </div>
    </div>
  )
}

/** Monta uma vez dentro do Santuario: vigia a missão, mostra o convite e a exploração. */
export default function EscondeEsconde({ periodo = 'dia' }) {
  const { t } = useLanguage()
  const te = useEscondeT()
  const missao = useTama2Store((s) => s.missaoRetorno)
  const pets = useTama2Store((s) => s.pets)
  const tutorialsSeen = useTama2Store((s) => s.tutorialsSeen)
  const tutorialsSkipped = useTama2Store((s) => s.tutorialsSkipped)
  const qaOpen = useTama2Store((s) => s.qaOpen)
  const creditosOpen = useTama2Store((s) => s.creditosOpen)
  const [fase, setFase] = useState('nenhuma') // nenhuma | convite | tutorial | busca
  const [adiado, setAdiado] = useState(false)
  const missaoBusca = useRef(null)

  const petUid = (missao || missaoBusca.current)?.petUid
  const pet = petUid ? pets.find((p) => p.uid === petUid) : null
  const santuarioLivre = tutorialsSkipped || tutorialsSeen.santuario

  // Registra o tempo fora (volta ao app depois de >= 30 min convida)
  useEffect(() => {
    iniciarSessaoRetorno(useTama2Store.getState().pets)
    const sair = () => useTama2Store.getState().registrarSaida()
    const visivel = () => { if (document.hidden) sair() }
    window.addEventListener('pagehide', sair)
    document.addEventListener('visibilitychange', visivel)
    return () => {
      window.removeEventListener('pagehide', sair)
      document.removeEventListener('visibilitychange', visivel)
    }
  }, [])

  const livre = fase === 'nenhuma' && !adiado && santuarioLivre && !qaOpen && !creditosOpen
  useEffect(() => {
    if (!livre) return undefined
    const checar = () => {
      if (document.hidden || document.querySelector('dialog[open], .t2-modal-backdrop')) return
      if (useTama2Store.getState().verificarMissaoRetorno()) setFase('convite')
    }
    checar()
    const id = setInterval(checar, 3000)
    return () => clearInterval(id)
  }, [livre])

  useEffect(() => {
    if (fase !== 'nenhuma' || !santuarioLivre || qaOpen || creditosOpen) return undefined
    const abrir = () => {
      if (document.hidden || !useTama2Store.getState().verificarMissaoRetorno(false, true)) return
      setAdiado(false)
      setFase('convite')
    }
    window.addEventListener('tama:abrir-esconde', abrir)
    return () => window.removeEventListener('tama:abrir-esconde', abrir)
  }, [fase, santuarioLivre, qaOpen, creditosOpen])

  // Missão sumiu (concluída, pet saiu/dormiu, expirou): fecha tudo
  useEffect(() => {
    if (!missao && fase !== 'nenhuma' && fase !== 'busca') setFase('nenhuma')
  }, [missao, fase])

  // Avisa o Santuario (bloqueia teclado/controle dele enquanto o convite/busca está aberto)
  useEffect(() => {
    useTama2Store.setState({ escondeAberto: fase !== 'nenhuma' })
    return () => useTama2Store.setState({ escondeAberto: false })
  }, [fase])

  // QA: evento global para forçar o convite (menu QA / testes)
  useEffect(() => {
    const forcar = () => {
      setAdiado(false)
      if (useTama2Store.getState().forcarMissaoRetornoQA()) setFase('convite')
    }
    window.addEventListener('tama-esconde-qa', forcar)
    return () => window.removeEventListener('tama-esconde-qa', forcar)
  }, [])

  const comecar = useCallback(() => {
    missaoBusca.current = useTama2Store.getState().iniciarBuscaRetorno()
    setFase(missaoBusca.current ? 'busca' : 'nenhuma')
  }, [])

  const procurar = useCallback(() => {
    sfx.confirmar()
    const st = useTama2Store.getState()
    if (!st.tutorialsSkipped && !st.tutorialsSeen.esconde) setFase('tutorial')
    else comecar()
  }, [comecar])

  const depois = useCallback(() => {
    sfx.voltar()
    setAdiado(true)
    setFase('nenhuma')
  }, [])

  const fim = useCallback(() => {
    sfx.fecharPainel()
    // Saiu sem achar: missão continua; convite só volta na próxima vez que abrir o Santuario
    setAdiado(Boolean(useTama2Store.getState().missaoRetorno))
    setFase('nenhuma')
  }, [])

  if (fase === 'tutorial') {
    return (
      <TamaTutorial
        lesson="esconde"
        onDismiss={(todos) => {
          useTama2Store.getState().dismissTutorial('esconde', todos)
          comecar()
        }}
      />
    )
  }
  if (fase === 'convite' && missao && pet) {
    return <ConviteEsconde pet={pet} te={te} onProcurar={procurar} onDepois={depois} />
  }
  if (fase === 'busca' && pet) {
    const m = missao || missaoBusca.current
    return <Exploracao pet={pet} missao={m} periodo={periodo} te={te} t={t} onFim={fim} />
  }
  return null
}
