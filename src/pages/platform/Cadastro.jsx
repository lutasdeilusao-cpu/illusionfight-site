import { NA_LOJA, ORIGEM_LOJA, ORIGEM_PORTAL } from '../../lib/storeHost'
import { runtimePlatform } from '../../lib/runtimePlatform'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { supabase } from '../../lib/supabase'
import { useLanguage } from '../../context/LanguageContext'
import { trackEvent } from '../../lib/analytics'
import './Login.css'
import { destinoPosLogin } from '../../lib/creatorConvite'

/* ══════════════════════════════════════════════════════════════
   CADASTRO — o mais simples possível
   Nome, email, senha. Sem país, sem telefone, sem confirmar senha,
   sem confirmação de email. O perfil é criado pela trigger do banco
   (handle_new_auth_user); o frontend não depende disso pra seguir.

   Regra de ouro daqui pra frente: NADA pode deixar o botão travado
   em "Cadastrando...". Todo caminho passa pelo finally.
   ══════════════════════════════════════════════════════════════ */

// sessionStorage lança em Safari privado / storage cheio. Nunca deixar
// isso derrubar o cadastro — foi o que travou a conta do teste real.
const guardarPendente = (dados) => {
  try { sessionStorage.setItem('ldi-cadastro-pendente', JSON.stringify(dados)) } catch { /* segue sem */ }
}

// Promise que rejeita depois de N ms — evita o "carregando pra sempre"
// se a rede engasgar no meio do signUp.
const comTimeout = (promise, ms, rotulo) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(`timeout:${rotulo}`)), ms)),
])

export default function Cadastro({ destino, outraPagina, seletor }) {
  const { t, locale } = useLanguage()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nome: '', email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [precisaConfirmar, setPrecisaConfirmar] = useState(false)

  const set = (campo) => (e) => setForm(s => ({ ...s, [campo]: e.target.value }))

  // De onde veio (10/12/2026: 52 abriram o cadastro e só 12 enviaram — a tela
  // genérica não lembrava o motivo). Gangues com gangue de convidado → "tua
  // gangue vai junto"; capítulo → "guardamos onde parou".
  const contexto = useMemo(() => {
    try {
      const de = sessionStorage.getItem('ldi-ultimo-conteudo') || ''
      if (/\/games\/ldi-gangues/.test(de)) {
        const nome = JSON.parse(localStorage.getItem('ldi-gangues-convidado:v1') || 'null')?.corpo?.gangName
        return { tipo: 'gangues', texto: nome ? t('site.cadastro.ctx_gangue', { nome }) : t('site.cadastro.ctx_gangue_sem_nome') }
      }
      if (/\/historias\//.test(de)) return { tipo: 'leitura', texto: t('site.cadastro.ctx_leitura') }
    } catch { /* sem storage */ }
    return null
  }, [t])

  useEffect(() => { trackEvent('signup_view', contexto ? { contexto: contexto.tipo } : {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const beneficios = useMemo(() => {
    const b = t('site.cadastro.beneficios')
    return {
      top: Array.isArray(b?.top) ? b.top : [],
      mais: Array.isArray(b?.mais) ? b.mais : [],
      mais_titulo: typeof b?.mais_titulo === 'string' ? b.mais_titulo : '',
      selo: typeof b?.selo === 'string' ? b.selo : '',
    }
  }, [t])
  const tocouRef = useRef(false)
  const primeiroToque = () => { if (tocouRef.current) return; tocouRef.current = true; trackEvent('signup_form_focus', contexto ? { contexto: contexto.tipo } : {}) }

  const validar = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return t('site.cadastro.email_invalido')
    if (form.senha.length < 6) return t('site.cadastro.senha_curta')
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErro('')
    const erroValidacao = validar()
    if (erroValidacao) { setErro(erroValidacao); return }

    setCarregando(true)
    trackEvent('signup_start')

    const email = form.email.trim().toLowerCase()
    // `locale` vai junto pra a conta nascer lembrando o idioma que a
    // pessoa já estava usando (padrão inglês, ou o que ela trocou no
    // menu antes de decidir criar conta) — é o que passa a persistir daqui
    // pra frente, em vez do idioma resetar a cada nova visita sem login.
    const dadosPerfil = { nome: form.nome.trim() || email.split('@')[0].slice(0, 30), locale: ['pt', 'es', 'en'].includes(locale) ? locale : 'en', ...(NA_LOJA && { store_locale: locale }), origem: runtimePlatform.isSteamDemo ? 'steam' : 'web' }
    guardarPendente(dadosPerfil)

    try {
      const { data, error } = await comTimeout(
        supabase.auth.signUp({
          email,
          password: form.senha,
          options: { emailRedirectTo: (NA_LOJA ? ORIGEM_LOJA : ORIGEM_PORTAL) + '/login', data: dadosPerfil },
        }),
        20000,
        'signup',
      )

      if (error) {
        // "User already registered" / "already been registered"
        if (/already\s*(been\s*)?registered|exists/i.test(error.message || '')) {
          trackEvent('signup_error', { error_code: 'email_taken' })
          setErro(t('site.cadastro.email_ja_existe'))
          return
        }
        trackEvent('signup_error', { error_code: error.code || 'signup_failed' })
        setErro((!NA_LOJA && error.message) || t('site.cadastro.erro_generico'))
        return
      }

      // Supabase devolve um "usuário" sem identities quando o email já existe
      // e a confirmação está ligada. Trata como email já cadastrado.
      const identities = data?.user?.identities
      if (Array.isArray(identities) && identities.length === 0) {
        trackEvent('signup_error', { error_code: 'email_taken' })
        setErro(t('site.cadastro.email_ja_existe'))
        return
      }

      trackEvent('signup_requested')

      // Confirmação de email está OFF → a sessão vem junto. Segue direto.
      if (data?.session?.user) {
        trackEvent('signup_complete')
        navigate(destino || destinoPosLogin(), { replace: !!destino })
        return
      }

      // Sem sessão: ou a confirmação foi religada no painel, ou o signUp
      // não persistiu. Tenta logar na hora — se a confirmação estiver OFF,
      // isto funciona e o cadastro termina sem tela intermediária.
      const { data: loginData, error: loginError } = await comTimeout(
        supabase.auth.signInWithPassword({ email, password: form.senha }),
        15000,
        'login',
      )

      if (loginData?.session?.user) {
        trackEvent('signup_complete', { via: 'auto_login' })
        navigate(destino || destinoPosLogin(), { replace: !!destino })
        return
      }

      // Só aqui é confirmação de email de verdade.
      trackEvent('signup_confirmation_required')
      if (loginError && !/email not confirmed/i.test(loginError.message || '')) {
        // login falhou por outro motivo, mas a conta foi criada — mostra a
        // tela de confirmação mesmo assim, é o caminho mais seguro.
      }
      setPrecisaConfirmar(true)
    } catch (err) {
      // Timeout, exceção de rede, storage — qualquer coisa cai aqui. Mas o
      // signUp/login grava a sessão ANTES da promise resolver: se já tem
      // sessão, o cadastro deu certo — entra em vez de mostrar erro.
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          trackEvent('signup_complete', { via: 'timeout_recovery' })
          navigate(destino || destinoPosLogin(), { replace: !!destino })
          return
        }
      } catch { /* segue pro erro */ }
      trackEvent('signup_error', { error_code: String(err?.message || 'exception').slice(0, 40) })
      setErro(t('site.cadastro.erro_generico'))
    } finally {
      setCarregando(false)
    }
  }

  if (precisaConfirmar) {
    return (
      <section className="auth-page">
        <Helmet><title>{`${t('site.cadastro.confirme_titulo')} — ${NA_LOJA ? t('store.marca') : 'Illusion Fight'}`}</title></Helmet>
        <div className="auth-card">
          <h1 className="auth-titulo">{t('site.cadastro.confirme_titulo')}</h1>
          <p className="auth-sub">{t('site.cadastro.confirme_mensagem')}</p>
          <p className="auth-link-text">
            <Link to={outraPagina || '/login'} className="auth-link">{t('site.cadastro.entrar_link')}</Link>
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-page">
      <Helmet><title>{`${t('site.cadastro.titulo')} — ${NA_LOJA ? t('store.marca') : 'Illusion Fight'}`}</title></Helmet>
      <div className="auth-card">
        <h1 className="auth-titulo">{t('site.cadastro.titulo')}</h1>
        {seletor || (contexto
          ? <p className="auth-sub auth-sub--contexto"><strong>{t('site.cadastro.ctx_titulo')}</strong> · {contexto.texto}</p>
          : <p className="auth-sub">{t('site.cadastro.subtitulo')}</p>)}
        {/* Por que criar conta (10/12/2026, pedido do Isaias): os 4 motivos fortes
            antes do formulário, o resto logo depois. Só o que existe de verdade:
            cascata de liberação (season-one-schedule.js) e saves dos jogos. */}
        {!seletor && beneficios.top.length > 0 && (
          <ul className="auth-beneficios">
            {beneficios.top.map(b => (
              <li key={b.titulo} className="auth-beneficio">
                <span className="auth-beneficio__icone" aria-hidden="true">{b.icone}</span>
                <span><strong>{b.titulo}</strong>{b.texto}</span>
              </li>
            ))}
          </ul>
        )}
        {erro && <p className="auth-erro">{erro}</p>}
        <form onSubmit={handleSubmit} onFocusCapture={primeiroToque}>
          <label className="auth-label">{t('site.cadastro.email')}
            <input type="email" className="auth-input" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="auth-label">{t('site.cadastro.senha')}
            <input type="password" className="auth-input" value={form.senha} onChange={set('senha')} autoComplete="new-password" minLength={6} required />
          </label>
          <label className="auth-label">{t('site.cadastro.nome')}
            <input type="text" className="auth-input" value={form.nome} onChange={set('nome')} autoComplete="name" />
          </label>
          <button className="auth-btn" type="submit" disabled={carregando}>
            {carregando ? t('site.cadastro.cadastrando') : t('site.cadastro.cadastrar')}
          </button>
          {beneficios.selo && <p className="auth-selo">{beneficios.selo}</p>}
          <p className="auth-privacidade-aviso">{t('site.cadastro.privacidade_aviso')}</p>
        </form>
        {!seletor && beneficios.mais.length > 0 && (
          <div className="auth-mais">
            <p className="auth-mais__titulo">{beneficios.mais_titulo}</p>
            <ul>{beneficios.mais.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
        )}
        <p className="auth-link-text">
          {t('site.cadastro.ja_tem_conta')} <Link to={outraPagina || '/login'} className="auth-link">{t('site.cadastro.entrar_link')}</Link>
        </p>
      </div>
    </section>
  )
}
