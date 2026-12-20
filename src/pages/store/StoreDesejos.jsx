// Lista de desejos (/ldi-store/desejos): rápida no aparelho, espelhada na conta.
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { Capa, Ico, MolduraLoja, Preco, Selos } from './componentes'
import { ROTA_LOJA, jogoPorSlug, nomeDoJogo, textoDoJogo, useCatalogo, useDesejos } from './loja'
import './LdiStore.css'

export default function StoreDesejos() {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const jogos = useCatalogo()
  const { lista, alternar } = useDesejos(user?.id)
  const itens = lista.map(s => jogoPorSlug(jogos, s)).filter(Boolean)

  return (
    <MolduraLoja aba="desejos">
      <Helmet>
        <title>{`${t('store.desejos.titulo')} · ${t('store.marca')}`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="ls-desejos">
        <header className="ls-desejos__topo">
          <h1 className="ls-pagina__nome">{t('store.desejos.titulo')}</h1>
          <p className="ls-sub">{itens.length ? t('store.desejos.total', { n: itens.length }) : t('store.desejos.sub')}</p>
        </header>

        <p className={`ls-desejos__conta${user ? ' is-on' : ''}`}>
          {user ? t('store.desejos.com_conta') : <>{t('store.desejos.sem_conta')} <Link to="/login">{t('store.desejos.entrar')}</Link></>}
        </p>

        {itens.length ? (
          <ul className="ls-desejos__lista">
            {itens.map(j => (
              <li key={j.slug} className="ls-desejo-item">
                <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-desejo-item__link">
                  <span className="ls-desejo-item__capa"><Capa jogo={j} /></span>
                  <span className="ls-desejo-item__info">
                    <Selos jogo={j} />
                    <span className="ls-card__nome">{nomeDoJogo(j, locale)}</span>
                    <span className="ls-card__tagline">{textoDoJogo(j, locale).tagline}</span>
                    {j.desconto > 0 && <span className="ls-desejo-item__promo">{t('store.desejos.em_promocao', { n: j.desconto })}</span>}
                  </span>
                  <span className="ls-desejo-item__preco"><Preco jogo={j} /></span>
                </Link>
                <button type="button" className="ls-icone-botao" onClick={() => alternar(j.slug, 'lista_desejos')} aria-label={`${t('store.desejos.remover')}: ${nomeDoJogo(j, locale)}`}>
                  <Ico nome="fechar" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="ls-vazio">
            <span className="ls-vazio__coracao"><Ico nome="coracao" /></span>
            <p>{t('store.desejos.vazio')}</p>
            <Link to={ROTA_LOJA} className="if-btn if-btn--primary">{t('store.desejos.vazio_cta')}</Link>
          </div>
        )}
      </section>
    </MolduraLoja>
  )
}
