import { Helmet } from 'react-helmet-async'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { ORIGEM_PORTAL } from '../../lib/storeHost'
import { MolduraLoja } from './componentes'
import { ROTA_LOJA } from './loja'

// 404 da loja. Antes, um caminho desconhecido no subdomínio caía no portal
// (ou mostrava o 404 do Lutas de Ilusão), e quem estava comprando saía da loja.
// O link para o portal fica como saída para quem chegou por um link antigo.
export default function StoreNaoEncontrada() {
  const { t } = useLanguage()
  const { pathname, search } = useLocation()
  return (
    <MolduraLoja>
      <Helmet>
        <title>{t('store.nao_encontrada.titulo')} · {t('store.marca')}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="ls-vazio ls-nao-encontrada">
        <h1 className="ls-pagina__nome">{t('store.nao_encontrada.titulo')}</h1>
        <p>{t('store.nao_encontrada.texto')}</p>
        <div className="ls-nao-encontrada__acoes">
          <Link to={ROTA_LOJA || '/'} className="if-btn if-btn--primary">{t('store.nav.inicio')}</Link>
          <Link to={`${ROTA_LOJA}/buscar`} className="if-btn if-btn--ghost">{t('store.vitrine.explorar')}</Link>
        </div>
        <a className="ls-nao-encontrada__portal" href={ORIGEM_PORTAL + pathname + search}>{t('store.nao_encontrada.portal')}</a>
      </section>
    </MolduraLoja>
  )
}
