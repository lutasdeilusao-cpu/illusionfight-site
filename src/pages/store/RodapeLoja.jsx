import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { ROTA_LOJA } from './loja'

export default function RodapeLoja() {
  const { t, locale, changeLocale } = useLanguage()
  return (
    <footer className="ls-rodape">
      <div className="ls-rodape__dentro">
        <div className="ls-rodape__marca">
          <span className="ls-marca"><span className="ls-marca__ldi">LDI</span><span className="ls-marca__store">STORE</span></span>
          <p>{t('store.rodape.frase')}</p>
        </div>
        <nav className="ls-rodape__links" aria-label={t('store.rodape.titulo')}>
          <Link to={`${ROTA_LOJA}/envie-seu-jogo`}>{t('store.nav.envie')}</Link>
          <Link to={`${ROTA_LOJA}/launcher`}>{t('store.nav.launcher')}</Link>
          <Link to={`${ROTA_LOJA}/painel-demo`}>{t('store.rodape.painel_demo')}</Link>
          <Link to={`${ROTA_LOJA}/conta`}>{t('store.nav.conta')}</Link>
          <Link to={`${ROTA_LOJA}/criador`}>{t('store.rodape.parceiro')}</Link>
          <Link to="/termos">{t('store.rodape.termos')}</Link>
          <Link to="/privacidade">{t('store.rodape.privacidade')}</Link>
          {['pt', 'en', 'es'].map(id => (
            <button key={id} type="button" className="ls-link" aria-label={t(`store.idiomas.${id}`)} aria-pressed={locale === id} onClick={() => changeLocale(id)}>{id.toUpperCase()}</button>
          ))}
        </nav>
      </div>
    </footer>
  )
}
