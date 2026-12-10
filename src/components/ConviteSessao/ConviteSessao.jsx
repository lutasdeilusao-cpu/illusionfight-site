import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { trackEvent } from '../../lib/analytics'
import { jaConvidouNestaSessao, marcarConviteSessao } from '../../lib/conviteSessao'
import './ConviteSessao.css'

/* Convite de conta grátis em todo o site pra quem navega sem conta (10/12/2026).
   Aparece uma vez por sessão, num canto, sem travar nada: depois de um tempo
   navegando por conteúdo, inclusive lendo um episódio do webtoon. Nunca na home (tem cartão próprio), no Watch (lá o
   convite é pro canal), no cadastro/login, no admin, nem no meio de partida.
   Cada evento leva placement "sessao_<área>" e a página. */

const FORA = [
  /^\/$/, /^\/watch/, /^\/cadastro/, /^\/login/, /^\/perfil/, /^\/admin/, /^\/assinar/,
  /^\/c\//, /^\/custos/, /^\/tama\//, /^\/preview-privado/, /^\/prototype/,
  /^\/games\/ldi-gangues/, // o jogo tem convite próprio (GanguesAvisoConta)
  /^\/games\/multiplayer/, /^\/games\/toptrumps\/multiplayer/, // partida ao vivo
]

function area(caminho) {
  if (/^\/(webtoon|web-shard)/.test(caminho)) return 'webtoon'
  if (/^\/historias/.test(caminho)) return 'historias'
  if (/^\/(games|leaderboard|quiz)/.test(caminho)) return 'games'
  if (/^\/(universos|personagens)/.test(caminho)) return 'universo'
  return 'site'
}

// dentro de um jogo a pessoa está jogando: espera mais pra não atrapalhar
const espera = (caminho) => (/^\/games\/./.test(caminho) ? 60000 : 25000)

export default function ConviteSessao({ leitura = false }) {
  const { t } = useLanguage()
  const { user, carregando } = useAuth()
  const { pathname } = useLocation()
  const caminho = pathname.replace(/^\/(pt|en|es)(?=\/|$)/, '') || '/'
  // em modo leitura só no webtoon: o leitor de texto já convida no meio do capítulo, e jogo/protótipo em tela cheia não é lugar
  const leituraOk = !leitura || /^\/webtoon\//.test(caminho)
  const elegivel = !carregando && !user && leituraOk && !FORA.some(r => r.test(caminho))
  const caminhoRef = useRef(caminho)
  caminhoRef.current = caminho
  const [aberto, setAberto] = useState(null) // { placement, area, pagina }

  // O tempo corre enquanto a pessoa navega por páginas elegíveis (não zera ao
  // trocar de página); sai pra uma página fora e o tempo recomeça.
  useEffect(() => {
    if (!elegivel || aberto || jaConvidouNestaSessao()) return undefined
    const id = setTimeout(() => {
      if (jaConvidouNestaSessao()) return
      const pagina = caminhoRef.current
      const a = area(pagina)
      const placement = `sessao_${a}`
      marcarConviteSessao(placement)
      console.log(`[ConviteSessao] visto: ${placement} em ${pagina}`)
      trackEvent('signup_prompt_view', { placement, pagina })
      setAberto({ placement, area: a, pagina })
    }, espera(caminhoRef.current))
    return () => clearTimeout(id)
  }, [elegivel, aberto])

  // logou/criou conta ou foi pra uma página fora: some sem contar como "fechou"
  useEffect(() => { if (aberto && !elegivel) setAberto(null) }, [aberto, elegivel])

  const fechar = (via) => {
    trackEvent('signup_prompt_dismiss', { placement: aberto.placement, pagina: aberto.pagina, via })
    setAberto(null)
  }

  useEffect(() => {
    if (!aberto) return undefined
    const tecla = (e) => { if (e.key === 'Escape') fechar('esc') }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  if (!aberto) return null
  const { placement, pagina } = aberto
  return (
    <aside className="convite-sessao" role="dialog" aria-modal="false" aria-labelledby="convite-sessao-titulo">
      <button type="button" className="convite-sessao__x" aria-label={t('convite_sessao.fechar')} onClick={() => fechar('x')}>×</button>
      <span className="convite-sessao__eyebrow">{t('convite_conta_home.eyebrow')}</span>
      <p className="convite-sessao__titulo" id="convite-sessao-titulo">{t(`convite_sessao.titulo_${aberto.area}`)}</p>
      <ul className="convite-sessao__lista">
        {['item1', 'item2', 'item3'].map(k => <li key={k}>{t(`convite_conta_home.${k}`)}</li>)}
      </ul>
      <p className="convite-sessao__texto">{t('convite_conta_home.texto')}</p>
      <div className="convite-sessao__acoes">
        <Link to="/cadastro" className="if-btn if-btn--amber" onClick={() => { trackEvent('signup_cta_click', { placement, pagina }); setAberto(null) }}>{t('convite_conta_home.criar')}</Link>
        <button type="button" className="if-btn if-btn--ghost" onClick={() => fechar('agora_nao')}>{t('convite_sessao.agora_nao')}</button>
      </div>
      <Link to="/login" className="convite-sessao__entrar" onClick={() => { trackEvent('signup_login_click', { placement, pagina }); setAberto(null) }}>{t('convite_conta_home.entrar')}</Link>
    </aside>
  )
}
