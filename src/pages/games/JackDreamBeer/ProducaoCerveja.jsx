import { arteJack } from './arte'
import { BARRIL, CERVEJARIA, PREDIOS_CERVEJA, RECEITA_SONHO, abastecimento, rendimentoBarril } from './cervejas'
import { IconeMoeda } from './IconeCerveja'

const horario = segundos => [Math.floor(segundos / 3600), Math.floor(segundos % 3600 / 60), segundos % 60]
  .map(n => String(n).padStart(2, '0')).join(':')
const podePagar = (saldo, custo) => Object.entries(custo).every(([id, n]) => saldo[id] >= n)

function Precos({ custo, saldo, t }) {
  return (
    <ul className="jdb-receita">
      {Object.entries(custo).map(([id, n]) => (
        <li key={id} data-falta={saldo[id] < n}>
          <IconeMoeda moeda={id} t={t} />
          <span>{t(id)}</span>
          <strong>{n}</strong>
          {saldo[id] < n && <small>{t('faltaIngrediente').replace('{n}', n - saldo[id])}</small>}
        </li>
      ))}
    </ul>
  )
}

function Cervejaria({ estado, t, agir }) {
  const { saldo, cervejaria } = estado
  const { pilsenPorLote, capacidade, intervalo, melhorias } = CERVEJARIA
  const { pilsen, progresso } = cervejaria
  const teto = capacidade[cervejaria.capacidade] * pilsenPorLote
  const duracao = intervalo[cervejaria.velocidade]
  const carga = abastecimento(cervejaria, saldo)
  return (
    <>
      <p>{t('filaCervejaria').replace('{n}', pilsen).replace('{max}', teto)}</p>
      <p>{t('ritmoCervejaria').replace('{n}', pilsenPorLote).replace('{tempo}', horario(duracao))}</p>
      {pilsen > 0 && <p>{t('proximoMalte').replace('{tempo}', horario(duracao - progresso))}</p>}
      <button type="button" className="jdb-preview-principal" data-jdb-abastecer disabled={!carga}
        onClick={() => agir('abastecerCervejaria')}>{t('abastecerCervejaria').replace('{n}', carga)}</button>
      <div className="jdb-melhorias-cervejaria">
        {Object.entries(melhorias).map(([id, precos]) => {
          const preco = precos[cervejaria[id]]
          const proximo = id === 'capacidade' ? capacidade[cervejaria[id] + 1] * pilsenPorLote : horario(intervalo[cervejaria[id] + 1])
          return (
            <button key={id} type="button" className="jdb-preview-principal" data-jdb-melhorar-cerveja={id}
              disabled={!preco || saldo.puroMalte < preco} onClick={() => agir('melhorarCervejaria', id)}>
              {preco ? <>{t(`melhorarCerveja-${id}`).replace('{n}', proximo)} <small>{preco} {t('puroMalte')}</small></>
                : t(`maxCerveja-${id}`)}
            </button>
          )
        })}
      </div>
    </>
  )
}

function Barril({ estado, t, agir }) {
  const { barrilCarvalho, segundos, saldo } = estado
  if (barrilCarvalho.inicio === null) return (
    <>
      <p>{t('ritmoBarril').replace('{horas}', BARRIL.intervalo / 3600).replace('{max}', BARRIL.max)}</p>
      <Precos custo={BARRIL.custo} saldo={saldo} t={t} />
      <button type="button" className="jdb-preview-principal" data-jdb-encher-barril disabled={!podePagar(saldo, BARRIL.custo)}
        onClick={() => agir('encherBarril')}>{t('encherBarril')}</button>
    </>
  )
  const maturado = segundos - barrilCarvalho.inicio
  const rendimento = rendimentoBarril(barrilCarvalho, segundos)
  return (
    <>
      <p>{t('rendimentoBarril').replace('{n}', rendimento).replace('{max}', BARRIL.max)}</p>
      <progress max={BARRIL.intervalo * BARRIL.max} value={maturado} aria-label={t('maturacaoBarril')} />
      {rendimento < BARRIL.max && <p>{t('proximoBarril').replace('{tempo}', horario(BARRIL.intervalo - maturado % BARRIL.intervalo))}</p>}
      <button type="button" className="jdb-preview-principal" data-jdb-retirar-barril disabled={!rendimento}
        onClick={() => agir('retirarBarril')}>{t('retirarBarril').replace('{n}', rendimento)}</button>
    </>
  )
}

export default function ProducaoCerveja({ local, estado, t, agir, voltar }) {
  const imagem = arteJack(`predio-${local}`)
  const { custo } = PREDIOS_CERVEJA[local]
  const tutorial = !estado.flags[`tutorial-${local}`]
  const fecharTutorial = () => agir('tutorialCerveja', local)
  return (
    <section className="jdb-interior jdb-predio" aria-labelledby="jdb-predio-titulo">
      <figure className="jdb-predio-arte" data-predio={local}>{imagem && <img src={imagem} alt="" />}</figure>
      <div className="jdb-predio-cartao">
        <h2 id="jdb-predio-titulo">{t(local)}</h2>
        {tutorial ? (
          <>
            <p>{t(`tutorial-${local}`)}</p>
            <div className="jdb-preview-acoes">
              <button type="button" className="jdb-preview-principal" onClick={fecharTutorial}>{t('continuar')}</button>
              <button type="button" data-jdb-pular-cerveja onClick={fecharTutorial}>{t('pularCura')}</button>
            </div>
          </>
        ) : custo && !estado[local] ? (
          <>
            <Precos custo={custo} saldo={estado.saldo} t={t} />
            <button type="button" className="jdb-preview-principal" data-jdb-comprar-predio={local}
              disabled={!podePagar(estado.saldo, custo)} onClick={() => agir('comprarPredio', local)}>{t('comprar')}</button>
          </>
        ) : local === 'cervejaria' ? <Cervejaria estado={estado} t={t} agir={agir} />
          : local === 'barrilCarvalho' ? <Barril estado={estado} t={t} agir={agir} /> : (
            <>
              <Precos custo={RECEITA_SONHO} saldo={estado.saldo} t={t} />
              <button type="button" className="jdb-preview-principal" data-jdb-preparar-sonho
                disabled={!podePagar(estado.saldo, RECEITA_SONHO)} onClick={() => agir('prepararSonho')}>{t('prepararSonho')}</button>
            </>
          )}
        <button type="button" className="jdb-voltar" data-jdb-voltar onClick={voltar}>{t('voltarRua')}</button>
      </div>
    </section>
  )
}
