// Carrinho (/ldi-store/carrinho): conta clara (preço cheio, ofertas, pacotes,
// total), sugestão de "leve também" e o botão de pagar. O pagamento entra
// pelo Creem (docs/agentes/LOJA_LDI.md); até lá o botão só registra a intenção.
import { useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { Capa, CardJogo, Ico, MolduraLoja, Preco, Selos, useAviso } from './componentes'
import { ROTA_LOJA, contaDoCarrinho, formatarPreco, nomeDoJogo, registrarEvento, textoDoJogo, useCarrinho, useCatalogo, vendavel } from './loja'
import './LdiStore.css'

export default function StoreCarrinho() {
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const { lista, tirar } = useCarrinho()
  const [Aviso, avisar] = useAviso()
  const conta = contaDoCarrinho(lista, jogos)
  const temExemplo = conta.itens.some(j => j.exemplo)
  const dinheiro = (c) => formatarPreco(c, locale)

  // Leve também: jogos vendáveis fora do carrinho, que dividem gênero com o que está nele.
  const leveTambem = useMemo(() => {
    const gostos = new Set(conta.itens.flatMap(j => j.generos || []))
    return jogos.filter(j => vendavel(j) && !lista.includes(j.slug))
      .map(j => ({ j, n: (j.generos || []).filter(g => gostos.has(g)).length }))
      .sort((a, b) => b.n - a.n).slice(0, 4).map(x => x.j)
  }, [jogos, lista, conta.itens])

  const pagar = () => {
    registrarEvento('checkout', { params: { itens: lista.length, total: conta.total } })
    avisar({ texto: t('store.carrinho.pagar_em_breve') })
  }

  return (
    <MolduraLoja aba="carrinho">
      <Helmet>
        <title>{`${t('store.carrinho.titulo')} · ${t('store.marca')}`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="ls-carrinho">
        <header className="ls-desejos__topo">
          <h1 className="ls-pagina__nome">{t('store.carrinho.titulo')}</h1>
          <p className="ls-sub">{conta.itens.length ? t('store.carrinho.n_itens', { n: conta.itens.length }) : t('store.carrinho.vazio_sub')}</p>
        </header>

        {conta.itens.length ? (
          <div className="ls-carrinho__grade">
            <ul className="ls-desejos__lista">
              {conta.itens.map(j => (
                <li key={j.slug} className="ls-desejo-item">
                  <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-desejo-item__link">
                    <span className="ls-desejo-item__capa"><Capa jogo={j} /></span>
                    <span className="ls-desejo-item__info">
                      <Selos jogo={j} />
                      <span className="ls-card__nome">{nomeDoJogo(j, locale)}</span>
                      <span className="ls-card__tagline">{textoDoJogo(j, locale).tagline}</span>
                    </span>
                    <span className="ls-desejo-item__preco"><Preco jogo={j} /></span>
                  </Link>
                  <button type="button" className="ls-icone-botao" onClick={() => tirar(j.slug)} aria-label={`${t('store.carrinho.tirar')}: ${nomeDoJogo(j, locale)}`}><Ico nome="fechar" /></button>
                </li>
              ))}
            </ul>

            <aside className="ls-resumo">
              <h2 className="ls-resumo__titulo">{t('store.carrinho.resumo')}</h2>
              <dl>
                <div><dt>{t('store.carrinho.preco_cheio')}</dt><dd>{dinheiro(conta.cheio)}</dd></div>
                {conta.ofertas > 0 && <div className="is-desconto"><dt>{t('store.carrinho.ofertas')}</dt><dd>-{dinheiro(conta.ofertas)}</dd></div>}
                {conta.descPacotes > 0 && <div className="is-desconto"><dt>{t('store.carrinho.pacotes')}</dt><dd>-{dinheiro(conta.descPacotes)}</dd></div>}
                <div className="ls-resumo__total"><dt>{t('store.carrinho.total')}</dt><dd>{dinheiro(conta.total)}</dd></div>
              </dl>
              {conta.cheio - conta.total > 0 && <p className="ls-resumo__economia">{t('store.carrinho.economizou', { valor: dinheiro(conta.cheio - conta.total) })}</p>}
              <p className="ls-resumo__dev"><Ico nome="coracao" cheio /> {t('store.carrinho.dev')}</p>
              {temExemplo && <p className="ls-resumo__aviso">{t('store.carrinho.aviso_exemplo')}</p>}
              <button type="button" className="if-btn if-btn--primary ls-cta" onClick={pagar}>{t('store.carrinho.pagar')}</button>
              <ul className="ls-compra__garantias">
                <li><Ico nome="relogio" />{t('store.jogo.reembolso')}</li>
                <li><Ico nome="baixar" />{t('store.jogo.sem_drm')}</li>
              </ul>
            </aside>
          </div>
        ) : (
          <div className="ls-vazio">
            <span className="ls-vazio__coracao"><Ico nome="carrinho" /></span>
            <p>{t('store.carrinho.vazio')}</p>
            <Link to={`${ROTA_LOJA}/buscar?preco=promocao`} className="if-btn if-btn--primary">{t('store.carrinho.ver_ofertas')}</Link>
          </div>
        )}

        {leveTambem.length > 0 && (
          <section className="ls-fileira">
            <header className="ls-fileira__topo"><div><span className="ls-rotulo">{t('store.carrinho.leve_rotulo')}</span><h2 className="ls-titulo">{t('store.carrinho.leve')}</h2></div></header>
            <ul className="ls-fileira__lista">{leveTambem.map(j => <li key={j.slug}><CardJogo jogo={j} origem="carrinho_leve" /></li>)}</ul>
          </section>
        )}
      </section>
      <Aviso />
    </MolduraLoja>
  )
}
