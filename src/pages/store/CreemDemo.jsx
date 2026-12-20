// Demonstração local do checkout. Não coleta cartão nem se conecta ao Creem.
import { useEffect, useRef } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { Capa } from './componentes'
import { formatarPreco, nomeDoJogo } from './loja'
import './CreemDemo.css'

export function CheckoutCreemDemo({ pedido, confirmar, cancelar }) {
  const { t, locale } = useLanguage()
  const ref = useRef(null)
  const fmt = valor => formatarPreco(valor, locale, pedido.moeda)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog className="ls-creem" ref={ref} aria-labelledby="creem-titulo" onCancel={cancelar}>
      <header><b>{t('store.marca')}</b><span>Creem · {t('store.campos.demo')}</span></header>
      <h2 id="creem-titulo">{t('store.creem.titulo')}</h2>
      <ul>
        {pedido.itens.map(j => (
          <li key={j.slug}>
            <Capa jogo={j} />
            <div><strong>{nomeDoJogo(j, locale)}</strong><small>{j.estudio}</small></div>
            <b>{fmt(j.preco)}</b>
          </li>
        ))}
      </ul>
      <dl>
        {pedido.ofertas > 0 && <div><dt>{t('store.carrinho.ofertas')}</dt><dd>−{fmt(pedido.ofertas)}</dd></div>}
        {pedido.descPacotes > 0 && <div><dt>{t('store.carrinho.pacotes')}</dt><dd>−{fmt(pedido.descPacotes)}</dd></div>}
        {pedido.cupom && <div><dt>{t('store.cupons.' + pedido.cupom.id)}</dt><dd>−{fmt(pedido.cupom.desconto)}</dd></div>}
        <div><dt>{t('store.carrinho.total')} · {pedido.moeda}</dt><dd>{fmt(pedido.total)}</dd></div>
      </dl>
      <div className="ls-creem__cartao"><span>{t('store.creem.cartao')}</span><b>•••• 4242</b></div>
      <p>{t('store.creem.teste')}</p>
      <button type="button" className="if-btn if-btn--primary" onClick={confirmar}>{t('store.creem.confirmar', { valor: fmt(pedido.total) })}</button>
      <button type="button" className="if-btn if-btn--ghost" onClick={cancelar}>{t('store.creem.cancelar')}</button>
    </dialog>
  )
}

export function RecibosCreemDemo({ recibos }) {
  const { t, locale } = useLanguage()
  if (!recibos?.length) return null
  return (
    <details className="ls-recibos">
      <summary>{t('store.creem.recibos')} · Creem ({recibos.length})</summary>
      {recibos.map(r => (
        <article key={r.id}>
          <b>{r.id} · {new Date(r.em).toLocaleDateString(locale)} · {formatarPreco(r.total, locale, r.moeda)}</b>
          {r.produtos.map(p => <div key={p.id}>{p.nome} <small>{p.id}</small></div>)}
        </article>
      ))}
    </details>
  )
}
