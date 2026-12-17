import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { arteJack } from './arte'
import { IconeMoeda } from './IconeCerveja'
import { ROTAS } from './world'

// "Vigia" é o modo de trabalho: janela mini sempre por cima (Picture-in-Picture),
// avisos do navegador e contador no título da aba quando algo pede decisão.

const ALERTAS = new Set(['interrompida', 'derrota', 'concluida', 'marco', 'vitoria'])

export function usePip() {
  const [janela, setJanela] = useState(null)
  const [aviso, setAviso] = useState(null)
  const abrindo = useRef(false)
  const suportado = typeof window !== 'undefined' && 'documentPictureInPicture' in window
  const fechar = useCallback(() => { janela?.close(); setJanela(null); setAviso(null) }, [janela])
  const alternar = useCallback(async evento => {
    if (!suportado || abrindo.current || evento.detail > 1) return
    if (janela && !janela.closed) { fechar(); return }
    abrindo.current = true
    setAviso('pipOcupado')
    try {
      const pip = await window.documentPictureInPicture.requestWindow({ width: 300, height: 380 })
      for (const folha of document.styleSheets) {
        try {
          const css = [...folha.cssRules].map(regra => regra.cssText).join('\n')
          const estilo = pip.document.createElement('style')
          estilo.textContent = css
          pip.document.head.appendChild(estilo)
        } catch {
          if (folha.href) {
            const link = pip.document.createElement('link')
            link.rel = 'stylesheet'
            link.href = folha.href
            pip.document.head.appendChild(link)
          }
        }
      }
      pip.document.body.className = 'jdb-pip-corpo'
      pip.addEventListener('pagehide', () => setJanela(aberta => aberta === pip ? null : aberta), { once: true })
      setJanela(pip)
      setAviso(null)
    } catch {
      setAviso('pipErro')
    } finally {
      abrindo.current = false
    }
  }, [fechar, janela, suportado])
  return { janela, alternar, fechar, suportado, aviso }
}

export function useAvisos(estado, t, ativo) {
  const visto = useRef(null)
  const [pendentes, setPendentes] = useState(0)
  const [permitido, setPermitido] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted')
  const ultimo = estado.eventos[0]
  const chave = ultimo ? `${ultimo.tipo}-${ultimo.alvo}-${ultimo.segundos}-${ultimo.total ?? 1}` : ''

  useEffect(() => {
    if (!ativo) { visto.current = null; return }
    if (visto.current === null) { visto.current = chave; return }
    if (chave === visto.current) return
    visto.current = chave
    if (!ultimo || !ALERTAS.has(ultimo.tipo)) return
    if (!document.hidden) return
    setPendentes(n => n + 1)
    if (permitido) {
      try {
        new Notification('Jack Dream Beer', {
          body: `${t(ultimo.tipo)} · ${t(ultimo.alvo)}`,
          icon: arteJack('retrato-jack'), tag: 'jdb', silent: true,
        })
      } catch { /* navegador sem suporte a aviso fora de service worker */ }
    }
  }, [chave, ativo, ultimo, permitido, t])

  useEffect(() => {
    const limpar = () => { if (!document.hidden) setPendentes(0) }
    document.addEventListener('visibilitychange', limpar)
    return () => document.removeEventListener('visibilitychange', limpar)
  }, [])

  useEffect(() => {
    const base = 'Jack Dream Beer'
    document.title = pendentes ? `(${pendentes}) ${base}` : base
  }, [pendentes])

  // Bloqueado = o navegador recusou; o botão passa a explicar em vez de ficar mudo
  const [bloqueado, setBloqueado] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'denied')
  const pedir = async () => {
    if (typeof Notification === 'undefined') return
    const resposta = await Notification.requestPermission()
    setPermitido(resposta === 'granted')
    setBloqueado(resposta === 'denied')
  }
  return { permitido, bloqueado, pedir, suportado: typeof Notification !== 'undefined' }
}

// Snapshot do que mudou enquanto a aba esteve escondida (ou o jogo fechado).
export function useAusencia(estado, ativo) {
  const [relatorio, setRelatorio] = useState(null)
  const saida = useRef(null)
  const inicial = useRef(false)
  useEffect(() => {
    if (ativo && !inicial.current && estado.ausencia) {
      inicial.current = true
      if (estado.ausencia.segundos >= 60) setRelatorio(estado.ausencia)
    }
    if (!ativo) inicial.current = false
  }, [ativo, estado.ausencia])
  const atual = useRef(estado)
  atual.current = estado
  useEffect(() => {
    if (!ativo) return
    const mudar = () => {
      const e = atual.current
      if (document.hidden) {
        saida.current = { segundos: e.segundos, saldo: { ...e.saldo }, concluidas: { ...e.concluidas } }
      } else if (saida.current) {
        const antes = saida.current
        saida.current = null
        setTimeout(() => setRelatorio(comparar(antes, atual.current)), 400)
      }
    }
    document.addEventListener('visibilitychange', mudar)
    return () => document.removeEventListener('visibilitychange', mudar)
  }, [ativo])
  return [relatorio, () => setRelatorio(null)]
}

export function comparar(antes, depois) {
  const segundos = depois.segundos - antes.segundos
  if (segundos < 60) return null
  const ganho = Object.fromEntries(Object.entries(depois.saldo)
    .map(([id, v]) => [id, v - (antes.saldo[id] ?? 0)]).filter(([, v]) => v !== 0))
  const rodadas = Object.fromEntries(Object.entries(depois.concluidas)
    .map(([id, v]) => [id, v - (antes.concluidas[id] ?? 0)]).filter(([, v]) => v > 0))
  const paradas = Object.entries(depois.rotas).filter(([, r]) => r.estado === 'interrompida').map(([id]) => id)
  return { segundos, ganho, rodadas, paradas }
}

export function tempoLongo(s) {
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60)
  return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`
}

export function Ausencia({ relatorio, t, fechar }) {
  // Teclas valem para a página inteira enquanto o aviso estiver aberto, mesmo com o foco fora dele
  useEffect(() => {
    if (!relatorio) return undefined
    const tecla = evento => {
      const caixa = document.querySelector('.jdb-ausencia')
      if (evento.key === 'Escape') { evento.preventDefault(); fechar() }
      else if (evento.key === 'Tab' && caixa) { evento.preventDefault(); caixa.querySelector('button')?.focus() }
    }
    document.addEventListener('keydown', tecla, true)
    return () => document.removeEventListener('keydown', tecla, true)
  }, [relatorio, fechar])
  if (!relatorio) return null
  const { segundos, ganho, rodadas, paradas } = relatorio
  return (
    <div className="jdb-ausencia" role="dialog" aria-modal="true" aria-labelledby="jdb-ausencia-t">
      <div className="jdb-balao jdb-ausencia-caixa">
        <img className="jdb-balao-retrato" src={arteJack('retrato-jack')} alt="" />
        <h2 id="jdb-ausencia-t">{t('enquantoFora')} · {tempoLongo(segundos)}</h2>
        <div className="jdb-ausencia-ganhos">
          {Object.entries(ganho).map(([id, v]) => (
            <span key={id} data-negativo={v < 0} title={t(id)}>
              <IconeMoeda moeda={id} t={t} /><span className="jdb-sr">{t(id)}</span>{v > 0 ? '+' : ''}{v}
            </span>
          ))}
        </div>
        {Object.keys(rodadas).length > 0 && (
          <p>{Object.entries(rodadas).map(([id, n]) => `${t(id)} ×${n}`).join(' · ')}</p>
        )}
        {paradas.length > 0 && <p className="jdb-ausencia-parou">{t('parouSemInsumo')}: {paradas.map(id => t(id)).join(', ')}</p>}
        <button type="button" className="jdb-preview-principal" autoFocus onClick={fechar}>{t('continuar')}</button>
      </div>
    </div>
  )
}

// Jogador parado 48 h no mesmo objetivo: pergunta se quer ajuda e, se sim, mostra o próximo passo.
export function DicaParado({ aberta, t, texto, onde, aceitar, adiar }) {
  const [vendo, setVendo] = useState(false)
  useEffect(() => { if (!aberta) setVendo(false) }, [aberta])
  useEffect(() => {
    if (!aberta) return undefined
    const tecla = evento => {
      const caixa = document.querySelector('.jdb-dica')
      if (evento.key === 'Escape') { evento.preventDefault(); adiar() }
      else if (evento.key === 'Tab' && caixa) { evento.preventDefault(); caixa.querySelector('button')?.focus() }
    }
    document.addEventListener('keydown', tecla, true)
    return () => document.removeEventListener('keydown', tecla, true)
  }, [aberta, adiar])
  if (!aberta) return null
  return (
    <div className="jdb-ausencia jdb-dica" role="dialog" aria-modal="true" aria-labelledby="jdb-dica-t">
      <div className="jdb-balao jdb-ausencia-caixa">
        <img className="jdb-balao-retrato" src={arteJack('retrato-paje')} alt="" />
        <h2 id="jdb-dica-t">{vendo ? t('dicaTitulo') : t('dicaPergunta')}</h2>
        {vendo ? (
          <>
            <p>{texto}</p>
            {onde && <p className="jdb-dica-onde">{t('dicaOnde').replace('{local}', onde)}</p>}
            <div className="jdb-dica-acoes">
              <button type="button" className="jdb-preview-principal" autoFocus onClick={aceitar}>{t('dicaEntendi')}</button>
            </div>
          </>
        ) : (
          <>
            <p>{t('dicaConvite')}</p>
            <div className="jdb-dica-acoes">
              <button type="button" className="jdb-preview-principal" autoFocus onClick={() => setVendo(true)}>{t('dicaSim')}</button>
              <button type="button" onClick={adiar}>{t('dicaNao')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function MiniJack({ janela, estado, t, objetivo, nomeObjetivo, duracao, fechar }) {
  if (!janela) return null
  const { saldo, rotas, segundos, batalha } = estado
  const ativas = Object.entries(rotas).filter(([, r]) => r.proximo != null || r.estado === 'interrompida')
  const ultimo = estado.eventos[0]
  return createPortal(
    <div className="jdb-mini">
      <div className="jdb-mini-hud">
        {['cerveja', 'notas', 'fragmentos'].filter(id => id === 'cerveja' || saldo[id] > 0).map(id => (
          <span key={id}><img src={arteJack(`icone-${id}`)} alt="" />{saldo[id]}</span>
        ))}
      </div>
      {batalha && (
        <div className="jdb-mini-rota" data-estado="batalha">
          <img src={arteJack('acao-golpear')} alt="" />
          <div><strong>{t(batalha.rota)}</strong><progress max={100} value={batalha.distancia} /></div>
          <span>{batalha.vida}♥</span>
        </div>
      )}
      {ativas.map(([id, r]) => {
        const total = Math.max(1, r.proximo - (r.inicio ?? r.proximo - ROTAS[id].duracao))
        return (
          <div key={id} className="jdb-mini-rota" data-estado={r.estado}>
            <img src={arteJack(r.estado === 'interrompida' ? 'acao-recuar' : r.auto ? 'nav-atividades' : 'nav-viagem')} alt="" />
            <div>
              <strong>{t(id)}</strong>
              {r.proximo != null ? <progress max={total} value={total - (r.proximo - segundos)} /> : <small>{t('interrompida')}</small>}
            </div>
            {r.proximo != null && <span>{duracao(Math.max(0, r.proximo - segundos))}</span>}
          </div>
        )
      })}
      {!ativas.length && !batalha && <p className="jdb-mini-vazio">{t('miniParado')}</p>}
      <p className="jdb-mini-objetivo"><img src={arteJack('nav-diario')} alt="" />{nomeObjetivo(objetivo, t)}</p>
      {ultimo && <p className="jdb-mini-evento">{t(ultimo.tipo)} · {t(ultimo.alvo)}{ultimo.total > 1 ? ` ×${ultimo.total}` : ''}</p>}
      <button type="button" className="jdb-preview-principal" onClick={() => { window.focus(); fechar() }}>{t('voltarJogo')}</button>
    </div>,
    janela.document.body,
  )
}
