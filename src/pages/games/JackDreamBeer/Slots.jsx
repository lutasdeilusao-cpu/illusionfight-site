import { useState } from 'react'
import { CIDADES } from './world'
import './Slots.css'

// Três jogos por conta. Cada slot mostra o progresso salvo e permite continuar, começar ou apagar.
// Apagar pede confirmação no próprio cartão (dois toques), sem diálogo do navegador.
export const SLOTS_DO_JOGADOR = [1, 2, 3]

function resumo(registro, t, nomeLocal) {
  const estado = registro?.state
  if (!estado) return null
  const niveis = Object.values(estado.bando?.membros ?? {}).map(m => m.nivel ?? 1)
  const nivel = niveis.length ? Math.max(...niveis) : 1
  const horas = Math.floor((estado.segundos ?? 0) / 3600)
  const bairro = CIDADES[estado.cidade] ? nomeLocal(estado.cidade) : ''
  return { nivel, horas, bairro }
}

export default function Slots({ registros, abrir, apagar, voltar, ocupado, t, nomeLocal }) {
  const [confirmando, setConfirmando] = useState(null)
  return (
    <section className="jdb-slots" aria-label={t('slotsTitulo')}>
      <h2>{t('slotsTitulo')}</h2>
      <ol>
        {SLOTS_DO_JOGADOR.map(id => {
          const info = resumo(registros[id], t, nomeLocal)
          return (
            <li key={id} className="jdb-slot">
              <div className="jdb-slot-info">
                <strong>{t('slotNumero').replace('{n}', id)}</strong>
                {info
                  ? <span>{t('slotResumo').replace('{nivel}', info.nivel).replace('{bairro}', info.bairro).replace('{horas}', info.horas)}</span>
                  : <span>{t('slotVazio')}</span>}
              </div>
              {confirmando === id ? (
                <div className="jdb-slot-acoes">
                  <button type="button" className="jdb-slot-perigo" disabled={ocupado}
                    onClick={async () => { await apagar(id); setConfirmando(null) }}>{t('slotConfirmarApagar')}</button>
                  <button type="button" onClick={() => setConfirmando(null)}>{t('cancelar')}</button>
                </div>
              ) : (
                <div className="jdb-slot-acoes">
                  <button type="button" className="jdb-preview-principal" disabled={ocupado}
                    onClick={() => abrir(id)}>{t(info ? 'continuar' : 'slotNovo')}</button>
                  {info && <button type="button" disabled={ocupado} onClick={() => setConfirmando(id)}>{t('slotApagar')}</button>}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <button type="button" className="jdb-slots-voltar" onClick={voltar}>{t('voltar')}</button>
    </section>
  )
}
