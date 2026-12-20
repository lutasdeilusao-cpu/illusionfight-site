// Lista de desejos (/ldi-store/desejos): rápida no aparelho, espelhada na conta.
import { useState } from 'react'
import { MISSAO_COMPARAR, registrarComparacao, useJogador } from './jogador'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { BotaoCarrinho, Capa, Ico, MolduraLoja, Preco, Selos } from './componentes'
import { ROTA_LOJA, descontoAtivo, registrarEvento, urlDaDemo, vendavel, jogoPorSlug, nomeDoJogo, textoDoJogo, useCatalogo, useDesejos } from './loja'
import './LdiStore.css'
import './Comparador.css'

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
          <p className="ls-sub">{itens.length ? t(itens.length === 1 ? 'store.desejos.um_item' : 'store.desejos.total', { n: itens.length }) : t('store.desejos.sub')}</p>
        </header>

        <p className={`ls-desejos__conta${user ? ' is-on' : ''}`}>
          {user ? t('store.desejos.com_conta') : <>{t('store.desejos.sem_conta')} <Link to={ROTA_LOJA + '/login?voltar=desejos'}>{t('store.desejos.entrar')}</Link></>}
        </p>

        {itens.length > 0 && <Comparador key={JSON.stringify(lista)} itens={itens} />}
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
                    {descontoAtivo(j) > 0 && <span className="ls-desejo-item__promo">{t('store.desejos.em_promocao', { n: descontoAtivo(j) })}</span>}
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
            <Link to={ROTA_LOJA || '/'} className="if-btn if-btn--primary">{t('store.desejos.vazio_cta')}</Link>
          </div>
        )}
      </section>
    </MolduraLoja>
  )
}

function Comparador({ itens }) {
  const { t, locale } = useLanguage()
  const jogador = useJogador()
  const [selecao, selecionar] = useState([])
  const [aberto, abrir] = useState(false)
  const feita = MISSAO_COMPARAR.progresso(jogador) > 0
  const primeiro = jogoPorSlug(itens, selecao[0]) || itens[0]
  const segundo = jogoPorSlug(itens, selecao[1]) || itens.find(j => j.slug !== primeiro.slug)
  const par = [primeiro, segundo].filter(Boolean)
  const trocar = (i, slug) => {
    selecionar(par.map((j, indice) => indice === i ? slug : j.slug))
    abrir(false)
  }
  const comparar = () => {
    abrir(!aberto)
    if (aberto) return
    registrarComparacao()
    registrarEvento('filtro', { origem: 'comparar_desejos', params: { jogos: par.map(j => j.slug) } })
  }
  const campos = [
    ['generos', 'filtros.genero'], ['plataformas', 'jogo.plataformas'],
    ['modos', 'jogo.modos'], ['idiomas', 'jogo.idiomas'],
  ]

  return (
    <section className="ls-duelo" aria-labelledby="duelo-titulo">
      <header>
        <h2 id="duelo-titulo">{t('store.jogador.missoes.comparar.nome')}</h2>
        <span><Ico nome={feita ? 'check' : 'mais'} />{feita ? t('store.escolha.feita') : t('store.escolha.missao', { xp: MISSAO_COMPARAR.xp })}</span>
      </header>
      {par.length < 2 ? (
        <Link className="ls-link" to={ROTA_LOJA || '/'}>{t('store.escolha.salvar')}</Link>
      ) : (
        <>
          <div className="ls-duelo__par">
            {par.map((j, i) => (
              <div className="ls-duelo__jogo" key={i}>
                <Link to={`${ROTA_LOJA}/${j.slug}`} aria-label={nomeDoJogo(j, locale)}><Capa key={j.slug} jogo={j} prioridade /></Link>
                <label>
                  <strong>{nomeDoJogo(j, locale)}</strong>
                  {itens.length > 2 && (
                    <select aria-label={t('store.escolha.jogo', { n: i + 1 })} value={j.slug} onChange={e => trocar(i, e.target.value)}>
                      {itens.map(item => <option key={item.slug} value={item.slug} disabled={item.slug === par[1-i].slug}>{nomeDoJogo(item, locale)}</option>)}
                    </select>
                  )}
                </label>
                <Preco jogo={j} />
              </div>
            ))}
          </div>
          <button type="button" className="ls-duelo__botao" onClick={comparar} aria-expanded={aberto}>
            {t(aberto ? 'store.escolha.fechar' : 'store.escolha.comparar')}
          </button>
          {aberto && (
            <div className="ls-duelo__dados">
              {campos.map(([campo, titulo]) => (
                <div key={campo}>
                  <h3>{t(`store.${titulo}`)}</h3>
                  {JSON.stringify(par[0][campo]) === JSON.stringify(par[1][campo]) ? (
                    <p>{par[0][campo]?.map(v => t(`store.${campo}.${v}`)).join(' · ') || '—'}</p>
                  ) : (
                    <div className="ls-duelo__par">
                      {par.map(j => <span key={j.slug}>{j[campo]?.map(v => t(`store.${campo}.${v}`)).join(', ') || '—'}</span>)}
                    </div>
                  )}
                </div>
              ))}
              <div className="ls-duelo__par">
                {par.map(j => {
                  const demo = urlDaDemo(j)
                  const ficha = `${ROTA_LOJA}/${j.slug}`
                  return (
                    <div key={j.slug} role="group" aria-label={nomeDoJogo(j, locale)}>
                      {demo && <Link className="ls-link" to={demo.startsWith('/') ? demo : `${ficha}/demo`}
                        onClick={() => registrarEvento('jogar', { jogo: j.slug, origem: 'comparar_desejos', params: { demo: true } })}>{t('store.jogo.demo_cta')}</Link>}
                      {vendavel(j) ? <BotaoCarrinho jogo={j} origem="comparar_desejos" /> : <Link className="if-btn if-btn--ghost" to={ficha}>{t('store.banner.cta_ver')}</Link>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
