// Ler o log (Faro): um terminal com as linhas de registro. A maioria é rotina;
// algumas são "tortas" (credencial que não existe, entrada com o dono
// desconectado, hora fora de ordem). O jogador marca as tortas e analisa.
// Achou todas sem marcar inocente = dedução; errou = a pista fica pela metade.
// Linhas e ações em dados.js (texto da ação no i18n). onFim({ ok, flags, ... }).
import { useEffect, useState } from 'react'
import { LOGS } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './log.css'

export default function LerLog({ t, caso: casoId, onFim }) {
  const caso = LOGS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.log.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.log.${k}`, o)
  const [marcadas, setMarcadas] = useState([])
  const [resultado, setResultado] = useState(null) // { certas, erradas }
  if (import.meta.env.DEV) window.__ldjLog = caso // só no dev, pro robô de QA
  const tortas = caso.linhas.map((l, i) => (l.torta ? i : -1)).filter(i => i >= 0)
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-log__linha'), 300); return () => clearTimeout(tm) }, [])

  const marcar = i => { if (resultado) return; somEscolha(); setMarcadas(m => (m.includes(i) ? m.filter(x => x !== i) : [...m, i])) }
  const analisar = () => {
    const certas = marcadas.filter(i => tortas.includes(i)).length
    const erradas = marcadas.length - certas
    setResultado({ certas, erradas })
  }
  const ok = resultado && resultado.certas === tortas.length && resultado.erradas === 0

  return (
    <div className="ldj ldj-log" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('marcadas', { n: marcadas.length })}</span>
      </header>
      <p className="ldj__dica">{resultado ? (ok ? T('achou') : G('quase', { n: resultado.certas, total: tortas.length, e: resultado.erradas })) : T('intro')}</p>

      <div className="lk-painel ldj-log__tela">
        <p className="ldj-log__cabeca">{T('cabeca')}</p>
        <ol className="ldj-log__lista">
          {caso.linhas.map((l, i) => {
            const marcada = marcadas.includes(i)
            const estado = resultado ? (l.torta ? (marcada ? ' is-acerto' : ' is-faltou') : (marcada ? ' is-erro' : '')) : (marcada ? ' is-marcada' : '')
            return (
              <li key={i}>
                <button type="button" className={`ldj-log__linha${estado}`} onClick={() => marcar(i)} aria-pressed={marcada}>
                  <span className="ldj-log__hora">{l.hora}</span>
                  <span className="ldj-log__id">{l.id}</span>
                  <span className="ldj-log__acao">{G(`acao.${l.acao}`, { lugar: l.lugar || '' })}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="ldj__acoes">
        {!resultado && <button type="button" className="lk-botao lk-botao--principal" disabled={!marcadas.length} onClick={analisar}>{G('analisar')}</button>}
        {resultado && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok, flags: ok ? caso.flags : [], itens: [], pistas: ok ? [T('achou')] : [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
