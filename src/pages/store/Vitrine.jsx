import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { MolduraLoja, PlayerMidia } from './componentes'
import { usePosse } from './creem'
import { ROTA_LOJA, useCatalogo, useDesejos, nomeDoJogo, textoDoJogo, logoDoJogo, capaDoJogo } from './loja'
import './LdiStore.css'
import './Vitrine.css'

export default function Vitrine({ modo = 'inicio' }) {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const { slug } = useParams()
  const [params] = useSearchParams()
  const busca = params.get('q')?.toLowerCase().trim()
  const conta = modo === 'conta'
  const pedido = conta ? params.get('compra') : null
  const posse = usePosse(user?.id, pedido)
  const tem = id => posse.some(p => p.jogo_slug === id && p.status === 'ativa')
  const desejos = useDesejos(user?.id)
  const catalogo = useCatalogo()
  const [pronta, setPronta] = useState(false)
  useEffect(() => {
    supabase.functions.invoke('store',{body:{action:'availability'}}).then(({data})=>setPronta(data?.ready === true))
  }, [])
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState(false)
  const jogos = catalogo.filter(j => {
    if (slug) return j.slug === slug
    if (conta) return tem(j.slug)
    if (modo === 'desejos') return desejos.tem(j.slug)
    return !busca || [nomeDoJogo(j,locale), j.estudio, ...(j.generos || [])].join(' ').toLowerCase().includes(busca)
  })
  const titulo = slug && jogos.length ? nomeDoJogo(jogos[0],locale) : modo === 'inicio' ? t('store.vitrine.explorar') : t('store.nav.'+modo)
  async function acessar(j) {
    setOcupado(true)
    setErro(false)
    try {
      const action = tem(j.slug) ? 'download' : 'checkout'
      const { data,error } = await supabase.functions.invoke('store',{body:{action,slug:j.slug,...j.oferta}})
      if (error || !data?.url) throw Error()
      window.location.assign(data.url)
    } catch { setErro(true) }
    finally { setOcupado(false) }
  }
  return <MolduraLoja aba={modo} busca={busca || ''}>
    <Helmet><title>{titulo} · {t('store.marca')}</title></Helmet>
    <div className="vtr">
      <aside>{t('store.segura.teste')}</aside>
      {!slug && <h1>{titulo}</h1>}
      {conta && !user && <Link className="if-btn if-btn--primary" to="/login">{t('store.segura.login')}</Link>}
      {pedido && user && !tem(pedido) && <p role="status">{t('store.segura.espera')}</p>}
      {!jogos.length && !pedido && (!conta || user) && <p>{t('store.segura.vazia')}</p>}
      <div className="vtr-grid">
        {jogos.map((j,i) => {
          const nome = nomeDoJogo(j,locale)
          const texto = textoDoJogo(j,locale)
          const logo = logoDoJogo(j,locale)
          const link = ROTA_LOJA+'/'+j.slug
          const ativo = tem(j.slug)
          return <article key={j.slug}>
            <Link className="vtr-cover" to={link} aria-label={nome}>
              <img src={capaDoJogo(j)} alt="" loading={i?'lazy':'eager'} fetchPriority={i?'auto':'high'} />
              {logo && <img className="vtr-logo" src={logo} alt="" />}
            </Link>
            <div className="vtr-info">
              <small>{j.estudio} {j.classificacao && ' · '+j.classificacao}</small>
              {slug ? <h1>{nome}</h1> : <h2><Link to={link}>{nome}</Link></h2>}
              <p>{texto.tagline}</p>
              {j.oferta && !ativo && <strong>{new Intl.NumberFormat(locale,{style:'currency',currency:j.oferta.currency,currencyDisplay:'code'}).format(j.oferta.price/100)}</strong>}
              {(ativo || j.oferta) && <p>{t('store.segura.build')}</p>}
              <div className="vtr-actions">
                {ativo || j.oferta ? !pronta ? <small>{t('store.segura.indisponivel')}</small> : user ?
                  <button type="button" className="if-btn if-btn--primary" disabled={ocupado} onClick={()=>acessar(j)}>
                    {t(ativo?'store.segura.baixar':'store.segura.comprar')}
                  </button> : <Link className="if-btn if-btn--primary" to="/login">{t('store.segura.login')}</Link>
                  : !slug && <Link className="if-btn if-btn--primary" to={link}>{t('store.banner.cta_ver')}</Link>}
                {j.slug === 'ldi-lendas' && <Link className="if-btn if-btn--ghost" to="/games/ldi">{t('store.segura.jogar')}</Link>}
                <button className="if-btn if-btn--ghost" type="button" aria-label={t('store.nav.desejos')} aria-pressed={desejos.tem(j.slug)} onClick={()=>desejos.alternar(j.slug,'vitrine')}>{desejos.tem(j.slug)?'♥':'♡'}</button>
              </div>
            </div>
          </article>
        })}
      </div>
      {erro && <p role="alert">{t('store.segura.erro')}</p>}
      {slug && jogos.map(j => <section key={j.slug}>
        <PlayerMidia jogo={j} />
        {textoDoJogo(j,locale).sobre?.map(p=><p key={p}>{p}</p>)}
        {textoDoJogo(j,locale).recursos?.length > 0 && <div>
          <h2>{t('store.jogo.recursos')}</h2>
          <ul>{textoDoJogo(j,locale).recursos.map(r=><li key={r}>{r}</li>)}</ul>
        </div>}
        {j.requisitos && <div className="ls-jogo-requisitos">
          <h2>{t('store.jogo.requisitos')}</h2>
          <dl>{['so','cpu','ram','video','espaco'].filter(k=>j.requisitos[k]).map(k=>
            <div key={k}><dt>{t('store.jogo.req_'+k)}</dt><dd>{j.requisitos[k]}</dd></div>
          )}</dl>
        </div>}
      </section>)}
      <p><Link to={ROTA_LOJA+'/envie-seu-jogo'}>{t('store.nav.envie')}</Link> · <Link to={ROTA_LOJA+'/como-voce-recebe'}>{t('store.como_recebe.botao')}</Link></p>
      <aside>{t('store.segura.privacidade')} <Link to="/contato">{t('store.segura.ajuda')}</Link></aside>
    </div>
  </MolduraLoja>
}
