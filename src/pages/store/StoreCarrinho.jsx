// Carrinho (/ldi-store/carrinho): conta clara (preço cheio, ofertas, pacotes,
// total), sugestão de "leve também" e o botão de pagar. O pagamento entra
// pelo Creem (docs/agentes/LOJA_LDI.md); até lá o botão só registra a intenção.
import { useMemo, useRef, useState } from 'react'
import { CheckoutCreemDemo } from './CreemDemo'
import { useCompraLiberada } from './acessoLoja'
import { abrirCheckoutCreem, useCheckoutReal } from './creem'
import { useAuth } from '../../context/AuthContext'
import { Carteira, useCupons } from './Cupons'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { Confete } from './efeitos'
import { registrarCompra } from './jogador'
import { useLanguage } from '../../context/LanguageContext'
import { Capa, CardJogo, Ico, MolduraLoja, Preco, Selos, useAviso } from './componentes'
import { ROTA_LOJA, moedaDaLoja, compraSimulada, contaDoCarrinho, formatarPreco, nomeDoJogo, registrarEvento, textoDoJogo, useCarrinho, useCatalogo, vendavel } from './loja'
import './LdiStore.css'

export default function StoreCarrinho() {
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const { lista, tirar, limpar } = useCarrinho()
  const [compra, setCompra] = useState(null) // { fase: 'pagando' | 'festa', jogos, feitos, total }
  const [Aviso, avisar] = useAviso()
  const [revisao, revisar] = useState(null)
  const processando = useRef(false)
  const { user } = useAuth()
  const compraLiberada = useCompraLiberada()
  const comCreem = useCheckoutReal()
  const [indoAoCreem, setIndoAoCreem] = useState(false)
  const preferida = moedaDaLoja(locale)
  const conta = contaDoCarrinho(lista, jogos, preferida)
  const { moeda } = conta
  const misto = conta.itens.some(j => j.oferta) && conta.itens.length > 1
  const regional = conta.itens.some(j => j.precosRegionais)
  const cupons = useCupons(conta)
  const carteira = moeda === 'BRL' ? cupons : null
  const cupom = carteira?.ativo
  const total = carteira?.total ?? conta.total
  const temExemplo = conta.itens.some(j => j.exemplo)
  const dinheiro = (c) => formatarPreco(c, locale, moeda)

  // Leve também: jogos vendáveis fora do carrinho, que dividem gênero com o que está nele.
  const leveTambem = useMemo(() => {
    const gostos = new Set(conta.itens.flatMap(j => j.generos || []))
    return jogos.filter(j => vendavel(j) && !lista.includes(j.slug))
      .map(j => ({ j, n: (j.generos || []).filter(g => gostos.has(g)).length }))
      .sort((a, b) => b.n - a.n).slice(0, 4).map(x => x.j)
  }, [jogos, lista, conta.itens])

  const irAoCreem = (jogo) => {
    processando.current = true
    setIndoAoCreem(true)
    abrirCheckoutCreem(jogo.slug, jogo.oferta, locale).then(({ url, erro }) => {
      if (url) { window.location.assign(url); return }
      processando.current = false
      setIndoAoCreem(false)
      avisar({ texto: t(erro === 'ja_tem' ? 'store.creem.real.ja_tem' : 'store.creem.real.erro') })
    })
  }
  // Carrinho misto (jogo à venda + outros): o checkout aceita um jogo por pedido.
  // Antes o botão só ficava desligado e o cliente não sabia o que fazer.
  const pagarSo = (jogo) => {
    if (compra || processando.current) return
    if (!compraLiberada()) return
    if (!user) { avisar({ texto: t('store.creem.real.login') }); return }
    registrarEvento('checkout', { jogo: jogo.slug, params: { itens: 1, simulada: false, misto: true } })
    irAoCreem(jogo)
  }

  // No site: o Creem entra na próxima etapa. Na prévia (modo demonstração):
  // compra simulada, com comemoração, XP e os jogos indo para a biblioteca.
  const pagar = () => {
    if (compra || processando.current) return
    if (!compraLiberada()) return
    const pedido = contaDoCarrinho(lista, jogos, preferida)
    const atual = carteira?.calcular(Date.now(), pedido) ?? pedido
    if (atual.total !== total || atual.ativo?.id !== cupom?.id || pedido.moeda !== moeda ||
        (revisao && (revisao.total !== total || revisao.cupom?.id !== cupom?.id || revisao.moeda !== moeda ||
          revisao.itens.map(j => j.slug).join(',') !== pedido.itens.map(j => j.slug).join(',')))) {
      revisar(null)
      cupons?.revalidar()
      avisar({ texto: t('store.cupons.revisar') })
      return
    }
    // Checkout real (Creem, modo de teste): um jogo por pedido, conta logada.
    const reais = pedido.itens.filter(j => j.oferta)
    if (reais.length) {
      if (!user) { avisar({ texto: t('store.creem.real.login') }); return }
      if (pedido.itens.length > 1) { avisar({ texto: t('store.creem.real.um_por_vez') }); return }
      registrarEvento('checkout', { jogo: reais[0].slug, params: { itens: 1, simulada: false } })
      processando.current = true
      irAoCreem(reais[0])
      return
    }
    if (!revisao) registrarEvento('checkout', { params: { itens: conta.itens.length, total, moeda, simulada: compraSimulada(), cupom: cupom?.id } })
    if (!compraSimulada()) { avisar({ texto: t('store.carrinho.pagar_em_breve') }); return }
    if (!revisao) {
      revisar({ ...pedido, total, cupom })
      return
    }
    processando.current = true
    revisar(null)
    const itens = pedido.itens
    const recibo = {
      id: 'DEMO-' + Date.now().toString(36).toUpperCase(), em: new Date().toISOString(),
      produtos: itens.map(j => ({ id: j.produtoDemo, slug: j.slug, nome: nomeDoJogo(j, locale) })),
      moeda, total, cheio: pedido.cheio, cupom: cupom?.id,
    }
    setCompra({ fase: 'pagando' })
    setTimeout(() => {
      const feitos = registrarCompra(itens, cupom, recibo)
      limpar()
      processando.current = false
      setCompra({ fase: 'festa', recibo, jogos: itens, feitos, total, moeda, cupom })
    }, 1400)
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
          <p className="ls-sub">{conta.itens.length ? t(conta.itens.length === 1 ? 'store.carrinho.um_item' : 'store.carrinho.n_itens', { n: conta.itens.length }) : t('store.carrinho.vazio_sub')}</p>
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
                    <span className="ls-desejo-item__preco"><Preco jogo={j} moeda={moeda} /></span>
                  </Link>
                  <button type="button" className="ls-icone-botao" onClick={() => tirar(j.slug)} aria-label={`${t('store.carrinho.tirar')}: ${nomeDoJogo(j, locale)}`}><Ico nome="fechar" /></button>
                </li>
              ))}
            </ul>

            <aside className="ls-resumo">
              <h2 className="ls-resumo__titulo">{t('store.carrinho.resumo')}</h2>
              {carteira && <Carteira carteira={carteira} carrinho />}
              {moeda !== 'BRL' && <p className="ls-resumo__aviso">{t('store.carrinho.cupons_brl')}</p>}
              {regional && moeda !== preferida && <p className="ls-resumo__aviso">{t('store.carrinho.misto_brl')}</p>}
              {misto ? <div className="ls-resumo__misto">
                <p role="status">{t('store.creem.real.um_por_vez')}</p>
                {user && conta.itens.filter(j => j.oferta).map(j => (
                  <button key={j.slug} type="button" className="if-btn if-btn--ghost" onClick={() => pagarSo(j)} disabled={indoAoCreem}>
                    {t('store.creem.real.pagar_so', { nome: nomeDoJogo(j, locale) })}
                  </button>
                ))}
              </div> : <dl>
                <div><dt>{t('store.carrinho.preco_cheio')}</dt><dd>{dinheiro(conta.cheio)}</dd></div>
                {conta.ofertas > 0 && <div className="is-desconto"><dt>{t('store.carrinho.ofertas')}</dt><dd>-{dinheiro(conta.ofertas)}</dd></div>}
                {conta.descPacotes > 0 && <div className="is-desconto"><dt>{t('store.carrinho.pacotes')}</dt><dd>-{dinheiro(conta.descPacotes)}</dd></div>}
                {cupom && <div className="is-desconto"><dt>{t('store.cupons.linha', { nome: t(`store.cupons.${cupom.id}`) })}</dt><dd>−{dinheiro(cupom.desconto)}</dd></div>}
                <div className="ls-resumo__total" aria-live="polite"><dt>{t('store.carrinho.total')}</dt><dd>{dinheiro(total)}</dd></div>
              </dl>}
              {!misto && conta.cheio - total > 0 && <p className="ls-resumo__economia">{t('store.carrinho.economizou', { valor: dinheiro(conta.cheio - total) })}</p>}
              <p className="ls-resumo__dev"><Ico nome="coracao" cheio /> {t('store.carrinho.dev')}</p>
              {temExemplo && <p className="ls-resumo__aviso">{t('store.carrinho.aviso_exemplo')}</p>}
              {conta.itens.some(j => j.oferta) && <>
                <p className="ls-resumo__aviso">{t('store.segura.teste')}</p>
                <p className="ls-resumo__aviso">{t('store.segura.build')}</p>
              </>}
              {!user && conta.itens.some(j => j.oferta) ? <Link className="if-btn if-btn--primary ls-cta" to={ROTA_LOJA + '/login?voltar=carrinho'}>{t('store.segura.login')}</Link> :
              <button type="button" className="if-btn if-btn--primary ls-cta" onClick={pagar} disabled={indoAoCreem || misto}>{t(indoAoCreem ? 'store.creem.real.indo' : conta.itens.some(j => comCreem.has(j.slug)) ? 'store.creem.real.pagar' : compraSimulada() ? 'store.creem.continuar' : 'store.carrinho.pagar')}</button>}
              {!regional && <ul className="ls-compra__garantias">
                <li><Ico nome="relogio" />{t('store.jogo.reembolso')}</li>
                <li><Ico nome="baixar" />{t('store.jogo.sem_drm')}</li>
              </ul>}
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
      {revisao && <CheckoutCreemDemo pedido={revisao} confirmar={pagar} cancelar={() => revisar(null)} />}
      {compra && <Comemoracao compra={compra} onFechar={() => setCompra(null)} />}
    </MolduraLoja>
  )
}

function Comemoracao({ compra, onFechar }) {
  const { t, locale } = useLanguage()
  const xp = (compra.feitos || []).reduce((a, f) => a + (f.xp || 0), 0)
  const conquistas = (compra.feitos || []).filter(f => f.tipo === 'conquista' || f.tipo === 'missao')
  return (
    <div className="ls-festa" role="dialog" aria-modal="true" aria-label={t('store.carrinho.festa.titulo')}>
      {compra.fase === 'pagando' ? (
        <div className="ls-festa__caixa ls-festa__caixa--pagando">
          <span className="ls-festa__giro" aria-hidden="true" />
          <b>{t('store.carrinho.festa.pagando')}</b>
          <small>{t('store.carrinho.festa.simulada')}</small>
        </div>
      ) : (
        <>
          <Confete ativo />
          <div className="ls-festa__caixa">
            <span className="ls-festa__selo">{t('store.carrinho.festa.selo')} · Creem · {compra.recibo.id}</span>
            <h2 className="ls-festa__titulo">{t('store.carrinho.festa.titulo')}</h2>
            <p className="ls-festa__sub">{t('store.carrinho.festa.sub', { n: compra.jogos.length })}</p>
            <p className="ls-festa__sub">{t('store.cupons.recibo', { valor: formatarPreco(compra.total, locale, compra.moeda) })}</p>
            {compra.cupom && <p className="ls-resumo__economia">{t('store.cupons.aplicado', { nome: t(`store.cupons.${compra.cupom.id}`), valor: formatarPreco(compra.cupom.desconto, locale, compra.moeda) })}</p>}
            <ul className="ls-festa__jogos">
              {compra.jogos.map(j => <li key={j.slug}><Capa jogo={j} /><span>{nomeDoJogo(j, locale)}</span></li>)}
            </ul>
            <div className="ls-festa__xp"><b>+{xp} XP</b>{conquistas.map(f => <span key={f.id}><Ico nome="check" />{t(f.tipo === 'missao' ? `store.jogador.missoes.${f.id}.nome` : `store.jogador.conquistas.${f.id}.nome`)}</span>)}</div>
            <p className="ls-festa__dev"><Ico nome="coracao" cheio />{t('store.carrinho.festa.dev')}</p>
            <div className="ls-festa__botoes">
              <Link to={`${ROTA_LOJA}/conta`} className="if-btn if-btn--primary">{t('store.carrinho.festa.biblioteca')}</Link>
              <button type="button" className="if-btn if-btn--ghost" onClick={onFechar}>{t('store.carrinho.festa.continuar')}</button>
            </div>
            <small className="ls-festa__nota">{t('store.carrinho.festa.simulada')}</small>
          </div>
        </>
      )}
    </div>
  )
}
