import { BASE_LOJA, RECUPERANDO_SENHA } from '../../lib/storeHost'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import Login from '../platform/Login'
import Cadastro from '../platform/Cadastro'
import { MolduraLoja } from './componentes'
import './LdiStore.css'

const destinos = {
  cliente: BASE_LOJA + '/conta',
  dev: BASE_LOJA + '/criador',
  creator: '/creators',
}

export default function StoreAcesso({ cadastro = false }) {
  const { t } = useLanguage()
  const { user, carregando, logout } = useAuth()
  const [params, definir] = useSearchParams()
  const area = Object.hasOwn(destinos, params.get('area')) ? params.get('area') : 'cliente'
  const retorno = params.get('voltar')
  const voltar = area === 'cliente' && ['carrinho', 'desejos'].includes(retorno)
  const destino = voltar ? BASE_LOJA + '/' + retorno : destinos[area]
  const outraPagina = BASE_LOJA + '/' + (cadastro ? 'login' : 'cadastro') + '?' + params
  const Formulario = cadastro ? Cadastro : Login
  const seletor = (
    <fieldset className="ls-acesso-areas">
      <legend>{t('store.acesso.area')}</legend>
      {Object.keys(destinos).map(id => (
        <label key={id}>
          <input type="radio" name="area" checked={area === id} onChange={() => {
            const novos = new URLSearchParams(params)
            novos.set('area', id)
            definir(novos, { replace: true })
          }} />
          <span>{t('store.acesso.' + id)}</span>
        </label>
      ))}
      <p>{t('store.acesso.' + (voltar ? retorno : area) + '_sub')}</p>
    </fieldset>
  )
  return (
    <MolduraLoja semBusca classe="ls-acesso">
      {!carregando && (user && !RECUPERANDO_SENHA ? (
        <section className="auth-page">
          <div className="auth-card">
            <h1 className="auth-titulo">{t('store.acesso.continuar')}</h1>
            <p className="auth-sub">{user.email}</p>
            {seletor}
            <Link className="if-btn if-btn--primary" to={destino}>{t('store.acesso.continuar')}</Link>
            <button className="auth-esqueci" type="button" onClick={logout}>{t('site.perfil.sair')}</button>
          </div>
        </section>
      ) : <Formulario destino={destino} outraPagina={outraPagina} seletor={seletor} />)}
    </MolduraLoja>
  )
}
