// Página do launcher próprio da LDI (/ldi-store/launcher). Simulada: nenhum
// arquivo para baixar ainda; os botões ficam "em breve". Plano do launcher em
// docs/agentes/LOJA_LDI.md ("LDI Store Launcher").
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { Ico, MolduraLoja } from './componentes'
import { ROTA_LOJA } from './loja'
import './LdiStore.css'

const SISTEMAS = ['windows', 'mac', 'linux']
const RECURSOS = [['baixar', 'biblioteca'], ['relogio', 'atualiza'], ['controle', 'offline'], ['escudo', 'sem_drm']]

export default function StoreLauncher() {
  const { t } = useLanguage()
  return (
    <MolduraLoja semBusca>
      <Helmet>
        <title>{`${t('store.launcher.titulo')} · ${t('store.marca')}`}</title>
        <meta name="description" content={t('store.launcher.sub')} />
      </Helmet>
      <section className="ls-launcher">
        <div className="ls-launcher__heroi">
          <span className="ls-rotulo">{t('store.launcher.rotulo')}</span>
          <h1 className="ls-pagina__nome">{t('store.launcher.titulo')}</h1>
          <p className="ls-launcher__sub">{t('store.launcher.sub')}</p>
          <div className="ls-launcher__sistemas">
            {SISTEMAS.map(s => (
              <button key={s} type="button" className="if-btn ls-btn-launcher" disabled>
                <Ico nome="baixar" /><span>{t(`store.plataformas.${s}`)}</span><small>{t('store.selo.em_breve')}</small>
              </button>
            ))}
          </div>
          <p className="ls-compra__nota">{t('store.launcher.nota')}</p>
        </div>
        <div className="ls-launcher__janela" aria-hidden="true">
          <div className="ls-launcher__barra"><span /><span /><span /><b>{t('store.marca').toUpperCase()}</b></div>
          <div className="ls-launcher__corpo">
            <div className="ls-launcher__lado">{['biblioteca', 'loja', 'downloads', 'amigos'].map(k => <span key={k} className={k === 'biblioteca' ? 'is-on' : ''}>{t(`store.launcher.menu.${k}`)}</span>)}</div>
            <div className="ls-launcher__jogos">{Array.from({ length: 6 }, (_, i) => <span key={i} className="ls-launcher__jogo" />)}</div>
          </div>
        </div>
        <ul className="ls-garantias ls-garantias--launcher">
          {RECURSOS.map(([ico, k]) => <li key={k}><Ico nome={ico} /><span><b>{t(`store.launcher.recursos.${k}`)}</b>{t(`store.launcher.recursos.${k}_sub`)}</span></li>)}
        </ul>
        <p className="ls-launcher__voltar"><Link to={ROTA_LOJA || '/'} className="ls-link">{t('store.jogo.voltar')}</Link></p>
      </section>
    </MolduraLoja>
  )
}
