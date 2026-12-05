import { useState } from 'react'
import { arteJack } from './arte'
import { atributosJack, itemAtivo } from './combate'
import { ITENS } from './world'
import './Bolsa.css'

export default function Bolsa({ estado, t, descricao, agir }) {
  const [selecionado, setSelecionado] = useState(null)
  const equipamento = [
    ...(estado.flags.bengala ? ['bengala'] : []),
    ...Object.keys(estado.itens).filter(id => ITENS[id]),
  ]
  const item = equipamento.includes(selecionado) ? selecionado : equipamento[0]
  const equipado = item === 'bengala' || (item && itemAtivo(estado, item))
  const podeEquipar = ITENS[item]?.equipamento
  const atributos = atributosJack(estado)
  const nomeItem = id => t(id === 'bengala' ? 'nomeBengala' : id)
  const recursos = Object.entries(estado.saldo).filter(([id, valor]) => id === 'cerveja' || valor > 0)

  return (
    <section className="jdb-bolsa" aria-labelledby="jdb-bolsa-titulo">
      <h2 id="jdb-bolsa-titulo">{t('bolsa')}</h2>
      <div className="jdb-bolsa-grade">
        <div className="jdb-bolsa-personagem">
          <img src={arteJack('luta-jack') ?? arteJack('jack-idle')} alt="" />
          <dl>
            {Object.entries({ vida: ['vida', 'estado-vida'], ataque: ['ataque', 'acao-golpear'], defesa: ['defesa', 'acao-guardar'] })
              .map(([id, [rotulo, icone]]) => (
                <div key={id}><dt><img src={arteJack(icone)} alt="" />{t(rotulo)}</dt><dd>{atributos[id]}</dd></div>
              ))}
          </dl>
        </div>
        <div className="jdb-bolsa-itens">
          <h3>{t('equipamento')}</h3>
          <div className="jdb-bolsa-celulas">
            {equipamento.map(id => (
              <button key={id} type="button" aria-label={nomeItem(id)} aria-pressed={item === id} onClick={() => setSelecionado(id)}>
                <img src={arteJack(`icone-${id}`)} alt="" />
              </button>
            ))}
          </div>
          {item ? (
            <div className="jdb-bolsa-detalhe">
              <h3>{nomeItem(item)}</h3>
              <p>{descricao(item)}</p>
              {equipado && <small>{t(podeEquipar || item === 'bengala' ? 'equipado' : 'melhoriaAtiva')}</small>}
              {podeEquipar && (
                <button type="button" onClick={() => agir('equipar', item)}>{t(equipado ? 'retirarEquipamento' : 'equipar')}</button>
              )}
            </div>
          ) : <p>{t('semEquipamento')}</p>}
        </div>
      </div>
      <dl aria-label={t('recursos')} className="jdb-bolsa-estoque">
        {recursos.map(([id, valor]) => (
          <div key={id}>
            <dt><img src={arteJack(`icone-${id}`)} alt="" />{t(id)}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
