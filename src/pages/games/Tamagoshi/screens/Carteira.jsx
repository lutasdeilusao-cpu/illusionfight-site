// Carteira (OverlayCarteira.cs): saldos, contas do mês e as últimas 24 movimentações (5 por página).
import { useState } from 'react'
import { useTama2Store } from '../store/useTama2Store'
import { useTamaEconomiaI18n } from '../engine/tamaEconomiaI18n'
import { diaEconomia, rotuloMes, situacaoContas } from '../engine/tamaEconomiaTrabalho'
import { IconeMesada, IconeTrabalho, useTeclasEconomia } from './EconomiaTrabalhoHost'

const POR_PAGINA = 5

export function nomeMovimento(t, chave) {
  if (chave.startsWith('conq:')) return t(`tama.conq.${chave.slice(5)}.nome`)
  if (chave.startsWith('iap:')) return t('tama.trabalho.dinheiro')
  if (chave.startsWith('saida:')) return t(`tama.cat.${chave.slice(6)}.nome`)
  return t(`tama.trabalho.nome.${chave}`)
}

export default function Carteira({ onClose, onLoja }) {
  const { t, tw } = useTamaEconomiaI18n()
  const moedas = useTama2Store((s) => s.moedas)
  const trabalho = useTama2Store((s) => s.trabalho)
  const [pagina, setPagina] = useState(0)
  const total = Math.max(1, Math.ceil(trabalho.historico.length / POR_PAGINA))
  const p = Math.min(pagina, total - 1)
  const dia = diaEconomia(trabalho)
  const contas = situacaoContas(trabalho, dia)
  const itens = trabalho.historico.slice(p * POR_PAGINA, p * POR_PAGINA + POR_PAGINA)
  const empregos = typeof window !== 'undefined' && window.__TAMA_EMPREGOS__
  const mover = (d) => setPagina(Math.max(0, Math.min(total - 1, p + d)))

  useTeclasEconomia({
    voltar: onClose, ok: onLoja,
    cima: () => mover(-1), baixo: () => mover(1), esq: () => mover(-1), dir: () => mover(1),
  })

  return (
    <div className="tec-backdrop" onClick={onClose}>
      <section className="tec-folha" role="dialog" aria-modal="true" aria-label={t('tama.trabalho.carteira')} onClick={(e) => e.stopPropagation()}>
        <header className="tec-topo">
          <h2>{t('tama.trabalho.carteira')}</h2>
          <button type="button" className="tec-x" onClick={onClose} aria-label={tw('fechar')}>✕</button>
        </header>

        <div className="tec-saldos">
          <div className="tec-saldo"><span>{t('tama.trabalho.mesada')}</span><strong><IconeMesada /> {moedas}</strong></div>
          <div className="tec-saldo is-trabalho"><span>{t('tama.trabalho.dinheiro')}</span><strong><IconeTrabalho /> {trabalho.saldo}</strong></div>
        </div>

        <div className="tec-rolagem">
          <h3>{t('tama.trabalho.contas', { mes: rotuloMes(dia) })}</h3>
          <ul className="tec-lista">
            {contas.map((c) => (
              <li key={c.id}>
                <span className="tec-dia">{String(c.dia).padStart(2, '0')}</span>
                <span className="tec-nome">{t(`tama.trabalho.nome.${c.id}`)}</span>
                <span className="tec-valor">{c.valor}</span>
                <span className={`tec-chip is-${c.estado}`}>{t(`tama.trabalho.${c.estado}`)}</span>
              </li>
            ))}
          </ul>

          <h3>{t('tama.trabalho.historico')}</h3>
          <ul className="tec-lista tec-hist">
            {itens.length === 0 && <li className="tec-vazio">{t('tama.trabalho.vazio')}</li>}
            {itens.map((m, i) => (
              <li key={`${p}-${i}`}>
                <span className="tec-nome">{nomeMovimento(t, m.chave)}</span>
                <span className={`tec-delta ${m.valor < 0 ? 'is-neg' : 'is-pos'}`}>{m.valor > 0 ? '+' : '−'}{Math.abs(m.valor)}</span>
                <span className="tec-moeda-tag">{m.trabalho ? <IconeTrabalho /> : <IconeMesada />}</span>
              </li>
            ))}
          </ul>
          {total > 1 && (
            <nav className="tec-paginas" aria-label={tw('pagina', { n: p + 1, total })}>
              <button type="button" className="tec-btn tec-btn-ghost" disabled={p === 0} onClick={() => mover(-1)}>‹ {tw('anterior')}</button>
              <span>{p + 1} / {total}</span>
              <button type="button" className="tec-btn tec-btn-ghost" disabled={p >= total - 1} onClick={() => mover(1)}>{tw('proxima')} ›</button>
            </nav>
          )}
        </div>

        <footer className="tec-rodape">
          {empregos && (
            <button type="button" className="tec-btn tec-btn-ghost" onClick={() => window.dispatchEvent(new CustomEvent('tama:abrir-empregos'))}>
              {t('tama.empregos.titulo')}
            </button>
          )}
          <button type="button" className="tec-btn tec-btn-ouro" onClick={onLoja}>
            {t('tama.trabalho.loja')}
          </button>
        </footer>
      </section>
    </div>
  )
}
