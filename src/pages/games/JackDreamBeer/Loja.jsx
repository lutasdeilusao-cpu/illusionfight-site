import { useState } from 'react'
import { arteJack } from './arte'
import { ITENS, LOJAS } from './world'
import { restricaoDeCompra } from './bando'
import { DadosDoItem } from './Progresso'
import Datilo from './Datilo'
import './Loja.css'

export default function Loja({ local, estado, t, nomeLocal, descricao, agir, voltar }) {
  const [foco, selecionar] = useState(null)
  const mercadorias = LOJAS[local]
  const bengala = local === 'paje' && !estado.flags.bengala
  const item = ITENS[foco]
  const comprado = !!estado.itens[foco]
  const restricao = item && !comprado ? restricaoDeCompra(estado, foco) : null
  const frase = comprado ? 'lojaEntregue' : `falaLoja-${local}`
  const moeda = bengala ? null : ITENS[mercadorias[0]].moeda

  return (
    <section className="jdb-loja" aria-labelledby="jdb-loja-titulo">
      <header className="jdb-loja-topo">
        <button type="button" data-jdb-voltar onClick={voltar}><img src={arteJack('nav-mapa')} alt="" />{t('voltarRua')}</button>
        <h2 id="jdb-loja-titulo">{nomeLocal(local)}</h2>
        {moeda && (
          <span className="jdb-loja-saldo">
            <img src={arteJack(`icone-${moeda}`)} alt="" />{estado.saldo[moeda]} {t(moeda)}
          </span>
        )}
      </header>
      <figure className="jdb-loja-cena">
        <img className="jdb-loja-arte" src={arteJack(`loja-${local}`) ?? arteJack(`local-${local}`) ?? arteJack(`lugar-${local}`)} alt="" />
        <figcaption aria-live="polite"><Datilo texto={t(bengala ? 'falaLoja-bengala' : frase)} /></figcaption>
        <div className="jdb-loja-balcao">
          {bengala ? (
            <button type="button" className="jdb-loja-objeto" onClick={() => agir('interagir')}>
              <img src={arteJack('icone-bengala')} alt="" />
              <span>{t('bengala')}</span>
            </button>
          ) : mercadorias.map(id => (
            <button key={id} type="button" className="jdb-loja-objeto" aria-pressed={id === foco}
              aria-label={t(id)} data-comprado={!!estado.itens[id]} onClick={() => selecionar(id)}>
              <img src={arteJack(`icone-${id}`) ?? arteJack('nav-bolsa')} alt="" />
              <span className="jdb-etiqueta">{estado.itens[id] ? '✓' : <><img src={arteJack(`icone-${ITENS[id].moeda}`)} alt="" />{ITENS[id].preco}</>}</span>
            </button>
          ))}
        </div>
      </figure>
      {item && (
        <div className="jdb-loja-oferta">
          <div>
            <h3>{t(foco)}</h3>
            <p>{descricao(foco)}</p>
            <DadosDoItem id={foco} t={t} restricao={restricao} />
          </div>
          <button type="button" className="jdb-preview-principal"
            disabled={comprado || Boolean(restricao) || estado.saldo[item.moeda] < item.preco} onClick={() => agir('comprar', foco)}>
            {comprado ? t('comprado') : (
              <><img src={arteJack(`icone-${item.moeda}`)} alt="" /> {t('comprar')} · {item.preco} {t(item.moeda)}</>
            )}
          </button>
        </div>
      )}
    </section>
  )
}
