import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { BASE_LOJA, RECUPERANDO_SENHA } from '../../lib/storeHost'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import Login from '../platform/Login'
import Cadastro from '../platform/Cadastro'
import { Ico, MolduraLoja } from './componentes'
import cliente from '../games/LDI/arte/4.2_vitoria_desperado-1.webp'
import dev from '../games/LDI/arte/3.3_dia9-1.webp'
import creator from '../games/LDI/arte/3.est.3-2.webp'
import './LdiStore.css'
import './StoreAcesso.css'

const areas = [
  { id: 'cliente', arte: cliente, icone: 'controle', rota: BASE_LOJA + '/conta' },
  { id: 'dev', arte: dev, icone: 'codigo', rota: BASE_LOJA + '/criador' },
  // Área de creator da própria loja (links de divulgação, afiliados). Não é o /creators do portal.
  { id: 'creator', arte: creator, icone: 'video', rota: BASE_LOJA + '/creator' },
]

export default function StoreAcesso({ cadastro = false }) {
  const { t } = useLanguage()
  const { user, perfil, carregando, logout } = useAuth()
  const [params, definir] = useSearchParams()
  const area = areas.find(a => a.id === params.get('area')) || areas[0]
  const retorno = params.get('voltar')
  const voltar = ['carrinho', 'desejos'].includes(retorno)
  // Convite de estúdio para creator (/creator?convite=...) atravessa o login e o cadastro.
  const convite = /^[a-f0-9]{32}$/.test(params.get('convite') || '') ? params.get('convite') : null
  const destino = a => a.id === 'cliente' && voltar ? BASE_LOJA + '/' + retorno
    : a.id === 'creator' && convite ? a.rota + '?convite=' + convite : a.rota
  const outraPagina = BASE_LOJA + '/' + (cadastro ? 'login' : 'cadastro') + '?' + params
  const Formulario = cadastro ? Cadastro : Login
  const conectado = user && !RECUPERANDO_SENHA
  const nome = perfil?.nome || perfil?.username || user?.email?.split('@')[0]
  const titulo = t('store.acesso.escolher')

  function selecionar(id) {
    const novos = new URLSearchParams(params)
    novos.set('area', id)
    definir(novos, { replace: true })
  }

  const opcoes = areas.map(a => {
    const sub = a.id === 'cliente' && voltar ? retorno : a.id
    const conteudo = <>
      <img className="ac-arte" src={a.arte} alt="" />
      <span className="ac-simbolo"><Ico nome={a.icone} /></span>
      <span className="ac-texto">
        <strong>{t('store.acesso.' + a.id)}</strong>
        <span>{t('store.acesso.' + sub + '_sub')}</span>
      </span>
      <span className="ac-indicador"><Ico nome={conectado ? 'setaDir' : 'check'} /></span>
    </>
    return conectado
      ? <Link key={a.id} className="ac-opcao" to={destino(a)}>{conteudo}</Link>
      : <label key={a.id} className="ac-opcao">
          <input type="radio" name="area" checked={area.id === a.id} onChange={() => selecionar(a.id)} />
          {conteudo}
        </label>
  })

  return (
    <MolduraLoja semBusca classe="ls-acesso">
      {carregando ? <div className="route-loading" aria-busy="true" /> : conectado ? (
        <section className="ac-painel">
          <Helmet><title>{titulo} · {t('store.marca')}</title></Helmet>
          <header className="ac-topo">
            <div>
              <span className="ls-rotulo">{t('store.marca')}</span>
              <h1 className="ls-pagina__nome">{titulo}</h1>
            </div>
            <div className="ac-conta">
              <span className="ac-avatar" aria-hidden="true">{nome?.[0]?.toUpperCase()}</span>
              <div><strong>{nome}</strong><span>{user.email}</span></div>
              <button type="button" onClick={logout}><Ico nome="sair" />{t('site.perfil.sair')}</button>
            </div>
          </header>
          <nav className="ac-links" aria-label={titulo}>{opcoes}</nav>
        </section>
      ) : (
        <div className="ac-entrada">
          <section>
            <span className="ls-rotulo">{t('store.marca')}</span>
            <h2 className="ls-pagina__nome">{titulo}</h2>
            <div className="ac-escolha" role="radiogroup" aria-label={titulo}>{opcoes}</div>
          </section>
          <Formulario destino={destino(area)} outraPagina={outraPagina} seletor={<span className="ls-rotulo">{t('store.acesso.' + area.id)}</span>} />
        </div>
      )}
    </MolduraLoja>
  )
}
