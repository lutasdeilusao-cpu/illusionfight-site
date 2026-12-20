// "Como você recebe" (/ldi-store/como-voce-recebe): a página de transparência
// financeira para o desenvolvedor. Só texto: divisão 90/10 sobre o líquido,
// verdades do Creem (internacional, merchant of record) e do Stripe Connect
// (Brasil/Pix, em integração) e os termos de aceite do desenvolvedor.
// Os números vivem no i18n (store.como_recebe) e devem acompanhar as tabelas
// vigentes dos meios de pagamento.
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { MolduraLoja } from './componentes'
import { ROTA_LOJA } from './loja'
import './LdiStore.css'

export default function StoreComoRecebe() {
  const { t } = useLanguage()
  const lista = (chave) => (t(chave) || []).map?.((p, i) => <li key={i}>{p}</li>)
  return (
    <MolduraLoja semBusca classe="ls--como-recebe">
      <Helmet>
        <title>{`${t('store.como_recebe.titulo')} · ${t('store.marca')}`}</title>
        <meta name="description" content={t('store.como_recebe.sub')} />
      </Helmet>

      <section className="ls-envie__heroi">
        <span className="ls-rotulo">{t('store.como_recebe.rotulo')}</span>
        <h1 className="ls-pagina__nome">{t('store.como_recebe.titulo')}</h1>
        <p className="ls-envie__sub">{t('store.como_recebe.sub')}</p>
      </section>

      <section className="ls-envie__promessas">
        <h2 className="ls-titulo">{t('store.como_recebe.divisao_titulo')}</h2>
        <p className="ls-envie__sub">{t('store.como_recebe.divisao')}</p>
      </section>

      <section className="ls-envie__promessas">
        <h2 className="ls-titulo">{t('store.como_recebe.creem_titulo')}</h2>
        <ul className="ls-compra__garantias ls-pd-regras">{lista('store.como_recebe.creem')}</ul>
      </section>

      <section className="ls-envie__promessas">
        <h2 className="ls-titulo">{t('store.como_recebe.stripe_titulo')}</h2>
        <ul className="ls-compra__garantias ls-pd-regras">{lista('store.como_recebe.stripe')}</ul>
      </section>

      <section className="ls-envie__promessas">
        <h2 className="ls-titulo">{t('store.como_recebe.sem_promessa_titulo')}</h2>
        <p className="ls-envie__sub">{t('store.como_recebe.sem_promessa')}</p>
      </section>

      <section className="ls-envie__promessas">
        <h2 className="ls-titulo">{t('store.como_recebe.aceite_titulo')}</h2>
        <ul className="ls-compra__garantias ls-pd-regras">{lista('store.como_recebe.aceite')}</ul>
        <div className="ls-envie__heroi-botoes">
          <Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="if-btn if-btn--primary">{t('store.como_recebe.voltar_envie')}</Link>
          <Link to={`${ROTA_LOJA}/criador`} className="if-btn if-btn--ghost">{t('store.como_recebe.voltar_criador')}</Link>
        </div>
      </section>
    </MolduraLoja>
  )
}
