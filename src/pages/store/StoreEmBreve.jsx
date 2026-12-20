import { Helmet } from 'react-helmet-async'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { ORIGEM_LOJA, ORIGEM_PORTAL } from '../../lib/storeHost'
import { prefixo } from '../../i18n/idiomasLoja'
import './LdiStore.css'

const PILARES = ['p1', 'p2', 'p3', 'p4']

// Loja fechada (beta privado): o que o público vê. A página inicial é indexada
// e tem prévia caprichada; as outras rotas mostram o mesmo convite sem índice,
// apontando o canonical para a inicial. A loja de verdade fica atrás do login.
export default function StoreEmBreve() {
  const { t, locale } = useLanguage()
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const inicio = pathname === '/' || pathname === ''
  const canonical = ORIGEM_LOJA + (prefixo(locale) || '') + '/'
  const trocarConta = async () => {
    await logout?.()
    navigate('/login')
  }
  return (
    <div className="ls ls-breve">
      <Helmet>
        <title>{t('store.fechada.seo_titulo')}</title>
        <meta name="description" content={t('store.fechada.seo_resumo')} />
        <meta name="robots" content={inicio ? 'index, follow' : 'noindex, follow'} />
        <link rel="canonical" href={canonical} />
      </Helmet>
      <div className="ls-breve__aurora" aria-hidden="true" />
      <header className="ls-breve__topo">
        <Link to="/" className="ls-marca" aria-label={t('store.marca')}>
          <span className="ls-marca__ldi">{t('store.campos.marca')}</span>
          <span className="ls-marca__store">{t('store.campos.store')}</span>
        </Link>
        {!user && <Link to="/login" className="ls-breve__entrar">{t('store.fechada.entrar')}</Link>}
      </header>

      <main className="ls-breve__palco">
        <p className="ls-breve__selo"><span aria-hidden="true" />{t('store.fechada.selo')}</p>
        <h1 className="ls-breve__titulo">{t('store.fechada.titulo')}</h1>
        <p className="ls-breve__texto">{t('store.fechada.texto')}</p>

        <ul className="ls-breve__pilares">
          {PILARES.map((p, i) => (
            <li key={p}>
              <span className="ls-breve__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <b>{t(`store.fechada.pilares.${p}.titulo`)}</b>
              <span>{t(`store.fechada.pilares.${p}.texto`)}</span>
            </li>
          ))}
        </ul>

        <div className="ls-breve__equipe">
          {user ? <>
            <p>{t('store.fechada.sem_acesso')}</p>
            <button type="button" className="if-btn if-btn--ghost" onClick={trocarConta}>{t('store.fechada.trocar')}</button>
          </> : <>
            <p>{t('store.fechada.equipe')}</p>
            <Link to="/login" className="if-btn if-btn--primary">{t('store.fechada.entrar')}</Link>
          </>}
        </div>
      </main>

      <footer className="ls-breve__rodape">
        <a href={ORIGEM_PORTAL}>{t('store.fechada.portal')}</a>
        <Link to="/termos">{t('store.rodape.termos')}</Link>
        <Link to="/privacidade">{t('store.rodape.privacidade')}</Link>
      </footer>
    </div>
  )
}
