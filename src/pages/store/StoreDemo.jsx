// Demo WebGL de um parceiro no navegador (/ldi-store/:slug/demo).
// A demo é código de outro estúdio: fica no R2, num domínio só dela (ORIGEM_DEMOS),
// e roda num iframe com sandbox, longe do login e dos cookies do portal.
// O endurecimento (criptografia da build, cabeçalhos do Worker) fica para a
// fase da demo; ver docs/agentes/LOJA_LDI.md, "Demo no navegador".
import { Helmet } from 'react-helmet-async'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { BotaoCarrinho, Ico, MolduraLoja, Preco } from './componentes'
import { ROTA_LOJA, jogoPorSlug, nomeDoJogo, urlDaDemo, useCatalogo } from './loja'
import './LdiStore.css'

export default function StoreDemo() {
  const { slug } = useParams()
  const { t, locale } = useLanguage()
  const jogo = jogoPorSlug(useCatalogo(), slug)
  const url = jogo ? urlDaDemo(jogo) : null
  const externa = url && !url.startsWith('/')

  return (
    <MolduraLoja semBusca classe="ls--demo">
      <Helmet><title>{jogo ? `${nomeDoJogo(jogo, locale)} · Demo` : t('store.marca')}</title><meta name="robots" content="noindex" /></Helmet>
      {jogo && (
        <div className="ls-demo__barra">
          <Link to={`${ROTA_LOJA}/${jogo.slug}`} className="ls-link"><Ico nome="seta" /> {nomeDoJogo(jogo, locale)}</Link>
          <span className="ls-demo__compra"><Preco jogo={jogo} /><BotaoCarrinho jogo={jogo} origem="demo" /></span>
        </div>
      )}
      <div className="ls-demo__palco">
        {externa
          ? <iframe src={url} title={t('store.demo.titulo')} sandbox="allow-scripts allow-same-origin allow-pointer-lock" allow="fullscreen; gamepad; autoplay" referrerPolicy="no-referrer" />
          : <p className="ls-vazio">{t('store.demo.sem_demo')}</p>}
      </div>
    </MolduraLoja>
  )
}
