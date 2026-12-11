// OverlayEmprego (web, retrato primeiro): escolha do dia -> introdução -> tutorial (1ª vez) -> sessão -> resumo com pagamento.
// Equivalente do OverlayEmprego.cs da Unity; as regras de pagamento ficam em engine/tamaEmpregos.js (store: concluirSessaoEmprego).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTama2Store } from '../../store/useTama2Store'
import { useTeclasEconomia } from '../EconomiaTrabalhoHost'
import { estiloArteUi, IconeX, Peca, Placa, BotaoAcao, sfx, useEmpregosI18n } from './EmpregoBase'
import { carregarEmprego, empregoImplementado } from './empregosRegistro'
import { EMPREGOS } from '../../engine/tamaEmpregos'

/** Navegação por teclado/controle das folhas (foco geométrico entre os botões). Montada só fora da sessão. */
function NavegacaoFolha({ raiz, voltar }) {
  const mover = useCallback((dx, dy) => {
    const botoes = Array.from(raiz.current?.querySelectorAll('button:not(:disabled)') || []).filter((b) => b.offsetParent)
    if (!botoes.length) return
    const atual = botoes.indexOf(document.activeElement)
    if (atual < 0) { botoes[0].focus(); return }
    const c = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
    const [cx, cy] = c(botoes[atual])
    let melhor = null
    let dist = Infinity
    botoes.forEach((b, i) => {
      if (i === atual) return
      const [x, y] = c(b)
      const ddx = x - cx
      const ddy = y - cy
      const frente = dx ? ddx * dx : ddy * dy
      if (frente <= 4) return
      const d = frente + Math.abs(dx ? ddy : ddx) * 2.5
      if (d < dist) { dist = d; melhor = b }
    })
    if (melhor) { melhor.focus(); sfx.navegar() }
  }, [raiz])
  useTeclasEconomia({
    cima: () => mover(0, -1), baixo: () => mover(0, 1), esq: () => mover(-1, 0), dir: () => mover(1, 0),
    ok: () => { const a = document.activeElement; if (a && raiz.current?.contains(a) && a.tagName === 'BUTTON') a.click(); else raiz.current?.querySelector('.is-destaque')?.click() },
    voltar,
  })
  useEffect(() => { // foco inicial: ação principal
    const b = raiz.current?.querySelector('.is-destaque') || raiz.current?.querySelector('button:not(:disabled)')
    b?.focus({ preventScroll: true })
  }, [raiz])
  return null
}

function Folha({ titulo, children, className = '' }) {
  return (
    <section className={`emp-folha ${className}`} role="dialog" aria-modal="true" aria-label={titulo}>
      <h2 className="emp-folha-titulo">{titulo}</h2>
      {children}
    </section>
  )
}

export default function OverlayEmprego({ inicial = null, onFechar }) {
  const { t, tc, locale } = useEmpregosI18n()
  const trabalho = useTama2Store((s) => s.trabalho)
  const vistos = useTama2Store((s) => s.tutorialsSeen)
  const disponiveis = useTama2Store((s) => s.empregosDisponiveisHoje)
  const doDiaFn = useTama2Store((s) => s.empregoDoDia)
  const primeiroFn = useTama2Store((s) => s.primeiroTurnoPendente)
  const escolherEmprego = useTama2Store((s) => s.escolherEmprego)
  const concluir = useTama2Store((s) => s.concluirSessaoEmprego)
  const dismiss = useTama2Store((s) => s.dismissTutorial)

  const [fase, setFase] = useState('escolha') // escolha | intro | tutorial | jogando | pagamento
  const [id, setId] = useState(null)
  const [mod, setMod] = useState(null)
  const [sessao, setSessao] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [pag, setPag] = useState(null)
  const [tempo, setTempoEstado] = useState(null)
  const [cabecalho, setCabecalho] = useState('')
  const [toast, setToast] = useState(null)
  const raiz = useRef(null)
  const modal = useRef(null)
  const fimRef = useRef(false)
  const timerToast = useRef(0)
  const tempoRef = useRef(null)

  const doDia = doDiaFn()
  const lista = useMemo(() => disponiveis(), [disponiveis, trabalho, fase]) // eslint-disable-line react-hooks/exhaustive-deps

  const abrirIntro = useCallback((novo) => {
    setId(novo); setFase('intro'); setMod(null)
    carregarEmprego(novo).then(setMod).catch(() => setMod(false))
  }, [])

  useEffect(() => { // entrada: emprego do dia > emprego pedido > lista
    const alvo = doDiaFn()
    if (alvo && empregoImplementado(alvo)) abrirIntro(alvo)
    else if (inicial && empregoImplementado(inicial) && !alvo) abrirIntro(inicial)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearTimeout(timerToast.current), [])

  const iniciar = useCallback(() => {
    fimRef.current = false
    tempoRef.current = null
    setTempoEstado(null); setCabecalho(''); setConfirmando(false); setPag(null)
    setSessao((n) => n + 1); setFase('jogando')
    sfx.minigameInicio()
  }, [])

  const comecarTurno = () => {
    if (!doDiaFn() && !escolherEmprego(id)) { sfx.erro(); return }
    if (!vistos?.[`emprego_${id}`]) { sfx.abrirPainel(); setFase('tutorial'); return }
    iniciar()
  }

  const fimTutorial = () => { dismiss(`emprego_${id}`, false); iniciar() }

  const finalizar = useCallback((resumo) => {
    if (fimRef.current) return
    fimRef.current = true
    const r = concluir(id, resumo.desempenho, resumo.feito || null)
    if (!r.ok) { sfx.erro(); setFase('intro'); return }
    setPag({ ...r, resumo: { ...resumo, desempenho: Math.max(0, Math.min(100, Math.round(resumo.desempenho))) } })
    setFase('pagamento')
    if (resumo.desempenho >= 50) sfx.minigameVitoria(); else sfx.conclusao()
    setTimeout(() => sfx.moeda(), 260)
  }, [concluir, id])

  const api = useMemo(() => ({
    finalizar,
    setTempo: (s) => { const v = Math.max(0, Math.ceil(s)); if (tempoRef.current !== v) { tempoRef.current = v; setTempoEstado(v) } },
    setCabecalho: (s) => setCabecalho(s || ''),
    toast: (msg) => { clearTimeout(timerToast.current); setToast({ msg, k: Math.random() }); timerToast.current = setTimeout(() => setToast(null), 1500) },
  }), [finalizar])

  // Esc / Backspace / B durante a sessão = pedir para desistir (com confirmação)
  useEffect(() => {
    if (fase !== 'jogando') return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' && e.key !== 'Backspace') return
      e.preventDefault(); e.stopImmediatePropagation()
      setConfirmando((v) => !v)
    }
    window.addEventListener('keydown', onKey, true)
    let raf = 0
    let antes = false
    const poll = () => {
      const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean)
      const b = Boolean(pad?.buttons[1]?.pressed)
      if (b && !antes) setConfirmando((v) => !v)
      antes = b
      raf = requestAnimationFrame(poll)
    }
    raf = requestAnimationFrame(poll)
    return () => { window.removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf) }
  }, [fase])

  const voltarDaFolha = () => {
    sfx.voltar()
    if (fase === 'escolha' || fase === 'pagamento') onFechar()
    else if (fase === 'intro') { if (doDia) onFechar(); else { setFase('escolha'); setId(null) } }
    else if (fase === 'tutorial') fimTutorial()
  }

  const Jogo = mod && mod.default
  const textos = mod && mod.textos
  const nome = id ? t(`tama.empregos.catalogo.${id}.nome`) : ''
  const primeiro = primeiroFn()
  const folha = fase !== 'jogando'

  const rank = (n) => (n >= 85 ? 'rankOuro' : n >= 60 ? 'rankPrata' : n >= 35 ? 'rankBronze' : 'rankSobreviveu')

  return (
    <div className="emp-raiz" ref={raiz} style={estiloArteUi()} data-fase={fase}>
      <div className="emp-coluna">
        {folha && <NavegacaoFolha key={fase} raiz={raiz} voltar={voltarDaFolha} />}

        {fase === 'escolha' && (
          <Folha titulo={t('tama.empregos.titulo')}>
            <p className="emp-folha-sub">{t('tama.empregos.subtituloEscolha', { n: lista.length })}</p>
            <div className="emp-folha-rolagem">
              <ul className="emp-lista">
                {lista.map((e) => {
                  const pronto = empregoImplementado(e)
                  return (
                    <li key={e}>
                      <button type="button" className="emp-card" disabled={!pronto} onClick={() => { sfx.confirmar(); abrirIntro(e) }}>
                        <Peca emprego={e} nome="icone" />
                        <strong>{t(`tama.empregos.catalogo.${e}.nome`)}</strong>
                        <small>{pronto ? t(`tama.empregos.catalogo.${e}.curta`) : tc('emBreve')}</small>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="emp-folha-sub">{t('tama.empregos.avisoRotacao')}</p>
            </div>
            <div className="emp-acoes">
              <BotaoAcao onAcao={onFechar}>{t('tama.empregos.voltarSantuario')}</BotaoAcao>
            </div>
          </Folha>
        )}

        {fase === 'intro' && id && (
          <Folha titulo={nome}>
            <div className="emp-intro-banner">
              <Peca emprego={id} nome="cenario" className="cen" />
              <Peca emprego={id} nome="icone" className="ico" />
            </div>
            <div className="emp-folha-rolagem">
              <p className="emp-texto">{t(`tama.empregos.catalogo.${id}.intro`)}</p>
              <p className="emp-humor">{t(`tama.empregos.catalogo.${id}.humor`)}</p>
              <p className="emp-folha-sub">{t(primeiro ? 'tama.empregos.pagamentoPrimeiro' : 'tama.empregos.pagamentoExtra')}</p>
            </div>
            <div className="emp-acoes">
              <BotaoAcao destaque onAcao={comecarTurno} desabilitado={mod === null}>{t('tama.empregos.comecarTurno')}</BotaoAcao>
              <BotaoAcao onAcao={() => { sfx.voltar(); if (doDia) onFechar(); else { setFase('escolha'); setId(null) } }}>
                {doDia ? t('tama.empregos.sair') : t('tama.empregos.trocarEmprego')}
              </BotaoAcao>
            </div>
          </Folha>
        )}

        {fase === 'tutorial' && id && (
          <Folha titulo={t(`tama.tutorial.emprego_${id}.title`)}>
            <div className="emp-tut-demo"><Peca emprego={id} nome="icone" /></div>
            <div className="emp-folha-rolagem">
              <p className="emp-texto">{textos ? (textos[locale]?.tutorial ?? textos.en?.tutorial ?? textos.pt?.tutorial) : ''}</p>
            </div>
            <div className="emp-acoes">
              <BotaoAcao destaque onAcao={fimTutorial}>{t('tama.tutorial.continue')}</BotaoAcao>
              <BotaoAcao onAcao={fimTutorial}>{t('tama.tutorial.skip')}</BotaoAcao>
            </div>
          </Folha>
        )}

        {fase === 'jogando' && Jogo && (
          <>
            <div className="emp-topo">
              <Placa>{nome}</Placa>
              <Placa>{tempo == null ? '' : t('tama.empregos.tempoRestante', { s: tempo })}</Placa>
              <BotaoAcao className="emp-x" onAcao={() => setConfirmando(true)} aria-label={tc('desistir')}><IconeX /></BotaoAcao>
            </div>
            <div className="emp-sub">{cabecalho && <Placa>{cabecalho}</Placa>}</div>
            <Jogo key={sessao} api={api} pausado={confirmando} />
            {toast && <div className="emp-toast" key={toast.k}><Placa>{toast.msg}</Placa></div>}
            {confirmando && (
              <div className="emp-fundo-modal" ref={modal}>
                <NavegacaoFolha raiz={modal} voltar={() => setConfirmando(false)} />
                <Folha titulo={tc('desistir')}>
                  <p className="emp-texto" style={{ textAlign: 'center' }}>{t('tama.empregos.confirmarDesistir')}</p>
                  <div className="emp-acoes">
                    <BotaoAcao destaque onAcao={() => setConfirmando(false)}>{tc('continuar')}</BotaoAcao>
                    <BotaoAcao onAcao={() => { fimRef.current = true; setConfirmando(false); setFase('intro') }}>{tc('encerrar')}</BotaoAcao>
                  </div>
                </Folha>
              </div>
            )}
          </>
        )}
        {fase === 'jogando' && !Jogo && <Placa>…</Placa>}

        {fase === 'pagamento' && pag && (
          <Folha titulo={t('tama.empregos.pagamentoTitulo')} className="emp-pagamento">
            <div className="emp-chuva" aria-hidden="true">
              {Array.from({ length: Math.min(7, Math.max(3, Math.floor(pag.moedasTrabalho / 8))) }).map((_, i) => (
                <Peca key={i} arte="Icones/ic-trabalho" style={{ left: `${30 + i * 7}%`, animationDelay: `${i * 0.08}s`, '--dx': `${(i - 3) * 18}px` }} />
              ))}
            </div>
            <p className="emp-rank">{t(`tama.empregos.${rank(pag.resumo.desempenho)}`)}</p>
            <p className="emp-nota">{t('tama.empregos.notaFormato', { nota: pag.resumo.desempenho })}</p>
            <div className="emp-pago"><Peca arte="Icones/ic-trabalho" /><span>+{pag.moedasTrabalho}</span></div>
            <p className="emp-detalhe">{t('tama.empregos.valorRecebido', { total: pag.moedasTrabalho, base: Math.max(0, pag.moedasTrabalho - pag.bonus), bonus: pag.bonus })}</p>
            {pag.primeiraDoDia && <p className="emp-detalhe">{t('tama.empregos.primeiroTurnoBadge')}</p>}
            {pag.resumo.destaque && <p className="emp-humor" style={{ textAlign: 'center' }}>{pag.resumo.destaque}</p>}
            <div className="emp-acoes">
              <BotaoAcao destaque onAcao={() => { sfx.confirmar(); iniciar() }}>{t('tama.empregos.jogarDeNovo')}</BotaoAcao>
              <BotaoAcao onAcao={onFechar}>{t('tama.empregos.voltarSantuario')}</BotaoAcao>
            </div>
          </Folha>
        )}
      </div>
    </div>
  )
}

export { EMPREGOS }
