import { useState } from 'react'
import { arteJack } from './arte'
import { ITENS, ITENS_CURA, LOJAS, LOJA_CURA } from './world'
import { limiteEstoqueCura } from './engine'
import { restricaoDeCompra } from './bando'
import { DadosDoItem } from './Progresso'
import { IconeCura, TutorialCura } from './Cura'
import Datilo from './Datilo'
import './Loja.css'

export default function Loja({ local, estado, t, nomeLocal, descricao, agir, voltar }) {
  const [foco, selecionar] = useState(null)
  const mercadorias = LOJAS[local]
  const bengala = local === 'paje' && !estado.flags.bengala
  const balcaoCura = local === LOJA_CURA
  const cura = balcaoCura ? ITENS_CURA[foco] : null
  const item = ITENS[foco]
  const comprado = !!estado.itens[foco]
  const restricao = item && !comprado ? restricaoDeCompra(estado, foco) : null
  const frase = comprado ? 'lojaEntregue' : `falaLoja-${local}`
  const moeda = bengala ? null : balcaoCura ? 'cerveja' : ITENS[mercadorias[0]].moeda
  const limite = cura ? limiteEstoqueCura(estado, foco) : 0
  const cheio = cura && estado.estoqueCura[foco] >= limite
  const estoqueDe = id => t('estoqueCura').replace('{total}', estado.estoqueCura[id])
    .replace('{limite}', limiteEstoqueCura(estado, id))

  return (
    <section className="jdb-loja" data-balcao-cura={balcaoCura} aria-labelledby="jdb-loja-titulo">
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
          ) : !balcaoCura && mercadorias.map(id => (
            <button key={id} type="button" className="jdb-loja-objeto" aria-pressed={id === foco}
              aria-label={t(id)} data-comprado={!!estado.itens[id]} onClick={() => selecionar(id)}>
              <img src={arteJack(`icone-${id}`) ?? arteJack('nav-bolsa')} alt="" />
              <span className="jdb-etiqueta">{estado.itens[id] ? '✓' : <><img src={arteJack(`icone-${ITENS[id].moeda}`)} alt="" />{ITENS[id].preco}</>}</span>
            </button>
          ))}
        </div>
      </figure>
      {balcaoCura && (
        <>
          {!estado.flags.tutorialCura && <TutorialCura t={t} agir={agir} />}
          <div className="jdb-loja-curas" role="group" aria-label={t('curaDoBando')}>
            {mercadorias.map(id => (
              <button key={id} type="button" className="jdb-loja-item-cura" data-cura-item={id}
                aria-pressed={id === foco} aria-label={t(id)} onClick={() => selecionar(id)}>
                <IconeCura id={id} />
                <span>{t(id)}</span>
                <small>{limiteEstoqueCura(estado, id) ? estoqueDe(id) : `${t('nivelCurto')} ${ITENS_CURA[id].nivelMin}`}</small>
              </button>
            ))}
          </div>
          {cura && (
            <div className="jdb-loja-oferta">
              <div>
                <h3>{t(foco)}</h3>
                <p>
                  {t('curaRecupera').replace('{total}', cura.cura * 100)}
                  {cura.reanima && ` ${t('curaReanima').replace('{total}', cura.reanima * 100)}`}
                </p>
                {!limite && <p className="jdb-item-nivel">{t('bloqueioNivel').replace('{nivel}', cura.nivelMin)}</p>}
              </div>
              <button type="button" className="jdb-preview-principal" data-comprar-cura={foco}
                disabled={!limite || cheio || estado.saldo.cerveja < cura.preco} onClick={() => agir('comprar', foco)}>
                {limite && cheio ? t('estoqueCuraCheio') : (
                  <><img src={arteJack('icone-cerveja')} alt="" /> {t('comprar')} · {cura.preco} {t('cerveja')}</>
                )}
              </button>
            </div>
          )}
        </>
      )}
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
