// "Envie seu jogo indie" (/ldi-store/envie-seu-jogo): a porta pública dos estúdios.
// Não tem cadastro de conta: o estúdio manda o mínimo (vídeo e demo jogável,
// os dois obrigatórios: decisão do Isaias em 20/12, toda vitrine tem "Jogue a
// demo agora") e a curadoria responde, com retorno completo mesmo na recusa. Conta de parceiro só nasce depois, criada
// pela LDI na central. Grava em store_submissoes (via Edge Function, leitura só admin).
//
// TEXTOS DE CONFIDENCIALIDADE E DIREITOS: RASCUNHO. Precisam da revisão de um
// advogado antes de publicar. Enquanto TERMOS_REVISADOS for false, a página
// mostra o aviso de rascunho em cima desses textos.
import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { CATALOGO_LOCAL, GENEROS, PLATAFORMAS, VAGAS_POR_GENERO } from './catalogo'
import { Ico, MolduraLoja } from './componentes'
import { ROTA_LOJA, idDoYoutube, registrarEvento } from './loja'
import './LdiStore.css'

export const TERMOS_REVISADOS = false
const ESTAGIOS = ['producao', 'demo', 'pronto', 'lancado']
const CONSOLES_PORTE = ['switch', 'switch2', 'xbox', 'playstation']
const PASSOS = ['envio', 'curadoria', 'conversa', 'loja']
const urlOk = (u) => /^https:\/\/\S+\.\S+/.test(u.trim())
// Vagas que sobram por gênero: conta os jogos de verdade do catálogo (os de exemplo não contam).
const ocupadas = (g) => CATALOGO_LOCAL.filter(j => !j.exemplo && (j.generos || []).includes(g)).length
const PROMESSAS = [['escudo', 'sigilo'], ['check', 'decisao'], ['fechar', 'retirar'], ['controle', 'parte']]
const VAZIO = { estudio: '', contato_nome: '', email: '', jogo: '', video: '', clipe: '', build: '', site: '', generos: [], plataformas: [], estagio: 'demo', mensagem: '', porte: false, porte_plataformas: [], aceite: false, sobrenome: '' }

export default function StoreEnvie() {
  const { t, locale } = useLanguage()
  const [f, setF] = useState(VAZIO)
  const [estado, setEstado] = useState({ fase: 'form' })
  const captcha = useRef(null)
  const chave = import.meta.env.VITE_TURNSTILE_SITE_KEY
  const [token, setToken] = useState('')
  useEffect(() => {
    if (!chave || !captcha.current) return
    let id
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    const render = () => {
      if (captcha.current) id = window.turnstile.render(captcha.current, {
        sitekey: chave, language: ({ 'zh-Hans': 'zh-cn', 'zh-Hant': 'zh-tw', pt: 'pt-br' })[locale] || locale, callback: setToken, 'expired-callback': () => setToken(''), size: 'flexible'
      })
    }
    if (window.turnstile) render()
    else { script.onload = render; document.head.append(script) }
    return () => { script.onload = null; script.remove(); if (id != null) window.turnstile?.remove(id) }
  }, [chave, locale])
  const yt = idDoYoutube(f.video)
  const videoOk = Boolean(yt) || /^https:\/\/\S+\.\S+/.test(f.video.trim())
  const muda = (k) => (e) => setF(x => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const alterna = (k, v) => setF(x => ({ ...x, [k]: x[k].includes(v) ? x[k].filter(y => y !== v) : [...x[k], v] }))

  const enviar = async (e) => {
    e.preventDefault()
    if (f.sobrenome) return // campo-isca: robô preenche, gente não vê
    if (!videoOk || !urlOk(f.clipe) || !urlOk(f.build) || !f.aceite) return
    setEstado({ fase: 'enviando' })
    const linha = {
      estudio: f.estudio.trim(), contato_nome: f.contato_nome.trim(), email: f.email.trim(), jogo: f.jogo.trim(),
      video: f.video.trim(), clipe: f.clipe.trim(), build: f.build.trim(), site: f.site.trim() || null,
      generos: f.generos, plataformas: f.plataformas, estagio: f.estagio, mensagem: f.mensagem.trim().slice(0, 2000) || null,
      quer_porte: f.porte, porte_plataformas: f.porte ? f.porte_plataformas : [],
      aceite_termos_versao: TERMOS_REVISADOS ? 'v1' : 'rascunho',
    }
    if (!token) { setEstado({fase:'form'}); return }
    const { error } = await supabase.functions.invoke('store', {body:{action:'submit',locale,row:linha,token}})
    if (error) {
      setToken('')
      window.turnstile?.reset(captcha.current)
      setEstado({fase:'form',erro:t('store.segura.erro')})
      return
    }
    registrarEvento('submissao', { params: { estagio: f.estagio, porte: f.porte } })
    setEstado({ fase: 'ok' })
  }

  return (
    <MolduraLoja semBusca classe="ls--envie">
      <Helmet>
        <title>{`${t('store.envie.titulo')} · ${t('store.marca')}`}</title>
        <meta name="description" content={t('store.envie.sub')} />
      </Helmet>

      <section className="ls-envie__heroi">
        <span className="ls-rotulo">{t('store.envie.rotulo')}</span>
        <h1 className="ls-pagina__nome">{t('store.envie.titulo')}</h1>
        <p className="ls-envie__sub">{t('store.envie.sub')}</p>
        <div className="ls-envie__heroi-botoes">
          <a href="#enviar" className="if-btn if-btn--primary">{t('store.envie.cta')}</a>
          <Link to={`${ROTA_LOJA}/como-voce-recebe`} className="if-btn if-btn--ghost">{t('store.como_recebe.botao')}</Link>
        </div>
        <p className="ls-envie__parceiro">{t('store.envie.ja_parceiro')} <Link to={`${ROTA_LOJA}/criador`} className="ls-link">{t('store.envie.entrar')}</Link></p>
      </section>

      <section className="ls-envie__passos">
        <h2 className="ls-titulo">{t('store.envie.passos_titulo')}</h2>
        <ol>
          {PASSOS.map((p, i) => (
            <li key={p}><span className="ls-envie__n">{String(i + 1).padStart(2, '0')}</span><b>{t(`store.envie.passos.${p}`)}</b><span>{t(`store.envie.passos.${p}_sub`)}</span></li>
          ))}
        </ol>
      </section>

      <section className="ls-envie__promessas">
        {!TERMOS_REVISADOS && <p className="ls-aviso">{t('store.envie.rascunho_juridico')}</p>}
        <h2 className="ls-titulo">{t('store.envie.promessas_titulo')}</h2>
        <ul className="ls-garantias">
          {PROMESSAS.map(([ico, k]) => <li key={k}><Ico nome={ico} /><span><b>{t(`store.envie.promessas.${k}`)}</b>{t(`store.envie.promessas.${k}_sub`)}</span></li>)}
        </ul>
      </section>

      {/* Curadoria de poucas vagas e retorno completo, mesmo na recusa. */}
      <section className="ls-envie__curadoria">
        <div>
          <span className="ls-rotulo">{t('store.envie.vagas.rotulo')}</span>
          <h2 className="ls-titulo">{t('store.envie.vagas.titulo')}</h2>
          <p className="ls-envie__sub">{t('store.envie.vagas.texto', { n: VAGAS_POR_GENERO })}</p>
          <ul className="ls-vagas">
            {GENEROS.map(g => {
              const usadas = Math.min(VAGAS_POR_GENERO, ocupadas(g))
              return (
                <li key={g} className={usadas >= VAGAS_POR_GENERO ? 'is-cheio' : ''}>
                  <span>{t(`store.generos.${g}`)}</span>
                  <span className="ls-vagas__pontos" aria-hidden="true">{Array.from({ length: VAGAS_POR_GENERO }, (_, i) => <i key={i} className={i < usadas ? 'is-on' : ''} />)}</span>
                  <small>{usadas >= VAGAS_POR_GENERO ? t('store.envie.vagas.cheio') : t('store.envie.vagas.livres', { n: VAGAS_POR_GENERO - usadas })}</small>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="ls-envie__retorno">
          <span className="ls-rotulo">{t('store.envie.retorno.rotulo')}</span>
          <h3>{t('store.envie.retorno.titulo')}</h3>
          <p>{t('store.envie.retorno.texto')}</p>
          <ul className="ls-compra__garantias">
            {['faltou', 'genero', 'de_novo'].map(k => <li key={k}><Ico nome="check" /><span>{t(`store.envie.retorno.itens.${k}`)}</span></li>)}
          </ul>
        </div>
      </section>

      {/* Porte com a LDI como publisher: opcional, só para quem marcar. Texto em rascunho (ver TERMOS_REVISADOS). */}
      <section className="ls-envie__porte">
        <div>
          <span className="ls-rotulo">{t('store.envie.porte.rotulo')}</span>
          <h2 className="ls-titulo">{t('store.envie.porte.titulo')}</h2>
          <p className="ls-envie__sub">{t('store.envie.porte.texto')}</p>
        </div>
        <ul className="ls-compra__garantias">
          {['consoles', 'lucro', 'so_porte', 'opcional'].map(k => <li key={k}><Ico nome="check" /><span>{t(`store.envie.porte.itens.${k}`)}</span></li>)}
        </ul>
      </section>

      <section id="enviar" className="ls-envie__form-area">
        {estado.fase === 'ok' ? (
          <div className="ls-envie__ok" role="status">
            <span className="ls-vazio__coracao"><Ico nome="check" /></span>
            <h2 className="ls-titulo">{t('store.envie.ok_titulo')}</h2>
            <p>{t('store.envie.ok_texto', { email: f.email })}</p>
            <button type="button" className="if-btn if-btn--ghost" onClick={() => { setF(VAZIO); setEstado({ fase: 'form' }) }}>{t('store.envie.outro')}</button>
          </div>
        ) : (
          !chave ? <p className="ls-aviso">{t('store.segura.pausa')} <Link to="/contato">{t('store.segura.ajuda')}</Link></p> :
          <form className="lp-form ls-envie__form"  onSubmit={enviar}>
            <h2 className="ls-titulo">{t('store.envie.form_titulo')}</h2>
            <p className="ls-sub">{t('store.envie.form_sub')}</p>

            <div className="lp-linha">
              <Campo rotulo={t('store.envie.campos.jogo')}><input required maxLength={80} value={f.jogo} onChange={muda('jogo')} /></Campo>
              <Campo rotulo={t('store.envie.campos.estudio')}><input required maxLength={80} value={f.estudio} onChange={muda('estudio')} /></Campo>
            </div>
            <div className="lp-linha">
              <Campo rotulo={t('store.envie.campos.contato_nome')}><input required maxLength={80} autoComplete="name" value={f.contato_nome} onChange={muda('contato_nome')} /></Campo>
              <Campo rotulo={t('store.envie.campos.email')}><input required type="email" maxLength={120} autoComplete="email" value={f.email} onChange={muda('email')} /></Campo>
            </div>

            <Campo rotulo={t('store.envie.campos.video')} ajuda={f.video ? (videoOk ? t('store.envie.campos.video_ok') : t('store.envie.campos.video_erro')) : t('store.envie.campos.video_ajuda')} erro={f.video && !videoOk} destaque>
              <input required inputMode="url" placeholder={t('store.campos.video')} value={f.video} onChange={muda('video')} />
            </Campo>
            {yt && <div className="lp-trailer"><img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" /></div>}
            {/* Clipe de 15 s: é ele que toca no banner da entrada da loja. */}
            <Campo rotulo={t('store.envie.campos.clipe')} ajuda={f.clipe && !urlOk(f.clipe) ? t('store.envie.campos.build_erro') : t('store.envie.campos.clipe_ajuda')} erro={Boolean(f.clipe) && !urlOk(f.clipe)} destaque>
              <input required inputMode="url" placeholder={t('store.campos.clipe')} value={f.clipe} onChange={muda('clipe')} />
            </Campo>
            <details className="ls-envie__termos ls-envie__regras" open>
              <summary>{t('store.envie.clipe.titulo')}</summary>
              <ul className="ls-compra__garantias">
                {['duracao', 'gameplay', 'mudo', 'formato', 'texto', 'direitos'].map(k => <li key={k}><Ico nome="check" /><span>{t(`store.envie.clipe.regras.${k}`)}</span></li>)}
              </ul>
            </details>
            <Campo rotulo={t('store.envie.campos.build')} ajuda={f.build && !urlOk(f.build) ? t('store.envie.campos.build_erro') : t('store.envie.campos.build_ajuda')} erro={Boolean(f.build) && !urlOk(f.build)} destaque>
              <input required inputMode="url" placeholder={t('store.campos.build')} value={f.build} onChange={muda('build')} />
            </Campo>
            <Campo rotulo={t('store.envie.campos.site')}><input inputMode="url" value={f.site} onChange={muda('site')} /></Campo>

            <Escolhas rotulo={t('store.envie.campos.generos')} itens={GENEROS} marcados={f.generos} nome={(g) => t(`store.generos.${g}`)} onAlternar={(g) => alterna('generos', g)} />
            <Escolhas rotulo={t('store.envie.campos.plataformas')} itens={PLATAFORMAS} marcados={f.plataformas} nome={(p) => t(`store.plataformas.${p}`)} onAlternar={(p) => alterna('plataformas', p)} />
            <fieldset className="ls-grupo">
              <legend>{t('store.envie.campos.estagio')}</legend>
              <div className="ls-grupo__chips">
                {ESTAGIOS.map(s => <button key={s} type="button" className={`ls-chip${f.estagio === s ? ' is-on' : ''}`} aria-pressed={f.estagio === s} onClick={() => setF(x => ({ ...x, estagio: s }))}>{t(`store.envie.estagios.${s}`)}</button>)}
              </div>
            </fieldset>
            <div className={`ls-envie__porte-caixa${f.porte ? ' is-on' : ''}`}>
              <label className="ls-envie__aceite">
                <input type="checkbox" checked={f.porte} onChange={muda('porte')} />
                <span><b>{t('store.envie.porte.caixa')}</b>{t('store.envie.porte.caixa_sub')}</span>
              </label>
              {f.porte && <Escolhas rotulo={t('store.envie.porte.quais')} itens={CONSOLES_PORTE} marcados={f.porte_plataformas} nome={(c) => t(`store.envie.porte.consoles.${c}`)} onAlternar={(c) => alterna('porte_plataformas', c)} />}
            </div>
            <Campo rotulo={t('store.envie.campos.mensagem')}><textarea rows={4} maxLength={2000} value={f.mensagem} onChange={muda('mensagem')} /></Campo>

            {/* Campo-isca contra robô: escondido de quem usa a tela. */}
            <label className="ls-isca" aria-hidden="true">{t('store.campos.sobrenome')}<input tabIndex={-1} autoComplete="off" value={f.sobrenome} onChange={muda('sobrenome')} /></label>

            <details className="ls-envie__termos">
              <summary>{t('store.envie.termos_titulo')}</summary>
              {!TERMOS_REVISADOS && <p className="ls-aviso">{t('store.envie.rascunho_juridico')}</p>}
              {(t('store.envie.termos') || []).map?.((p, i) => <p key={i}>{p}</p>)}
            </details>
            <label className="ls-envie__aceite">
              <input type="checkbox" checked={f.aceite} onChange={muda('aceite')} required />
              <span>{t('store.envie.aceite')}</span>
            </label>

            <div ref={captcha} />
            <p>{t('store.segura.privacidade')}</p>
            {estado.erro && <p className="lp-nota lp-nota--alerta" role="alert">{t('store.envie.erro', { erro: estado.erro })}</p>}
            <div className="lp-form__acoes">
              <button type="submit" className="if-btn if-btn--primary" disabled={!token || estado.fase === 'enviando' || !videoOk || !urlOk(f.clipe) || !urlOk(f.build) || !f.aceite}>
                {estado.fase === 'enviando' ? t('store.envie.enviando') : t('store.envie.enviar')}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="ls-envie__faq">
        <h2 className="ls-titulo">{t('store.envie.faq_titulo')}</h2>
        {['quanto', 'exclusivo', 'build', 'recusa', 'porte', 'prazo', 'retirar'].map(k => (
          <details key={k} className="ls-faq">
            <summary>{t(`store.envie.faq.${k}`)}</summary>
            <p>{t(`store.envie.faq.${k}_r`)}</p>
          </details>
        ))}
      </section>
    </MolduraLoja>
  )
}

function Campo({ rotulo, ajuda, erro, destaque, children }) {
  return (
    <label className={`lp-campo${erro ? ' is-erro' : ''}${destaque ? ' is-destaque' : ''}`}>
      <span className="lp-campo__rotulo">{rotulo}</span>
      {children}
      {ajuda && <span className="lp-campo__ajuda">{ajuda}</span>}
    </label>
  )
}
function Escolhas({ rotulo, itens, marcados, nome, onAlternar }) {
  return (
    <fieldset className="ls-grupo">
      <legend>{rotulo}</legend>
      <div className="ls-grupo__chips">
        {itens.map(i => <button key={i} type="button" className={`ls-chip${marcados.includes(i) ? ' is-on' : ''}`} aria-pressed={marcados.includes(i)} onClick={() => onAlternar(i)}>{nome(i)}</button>)}
      </div>
    </fieldset>
  )
}
