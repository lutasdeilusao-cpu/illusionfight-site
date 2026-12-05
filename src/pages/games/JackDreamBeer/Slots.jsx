import { useState } from 'react'
import { CIDADES } from './world'
import './Slots.css'

// Três jogos por conta. Cada slot mostra o progresso salvo e permite continuar, começar ou apagar.
// Apagar pede confirmação no próprio cartão (dois toques), sem diálogo do navegador.
export const SLOTS_DO_JOGADOR = [1, 2, 3]
// Velocidades que o admin pode escolher ao criar um save acelerado
const VELOCIDADES_DO_SAVE = [4, 12, 30, 60, 300, 600]

function resumo(registro, t, nomeLocal) {
  const estado = registro?.state
  if (!estado) return null
  const niveis = Object.values(estado.bando?.membros ?? {}).map(m => m.nivel ?? 1)
  const nivel = niveis.length ? Math.max(...niveis) : 1
  const horas = Math.floor((estado.segundos ?? 0) / 3600)
  const bairro = CIDADES[estado.cidade] ? nomeLocal(estado.cidade) : ''
  return { nivel, horas, bairro, velocidade: estado.acelerada ? estado.velocidade : null }
}

export default function Slots({ registros, abrir, apagar, voltar, ocupado, admin, t, nomeLocal }) {
  const [confirmando, setConfirmando] = useState(null)
  const [criando, setCriando] = useState(null)
  const [velocidade, setVelocidade] = useState(12)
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
                {info?.velocidade && <span className="jdb-slot-acelerado">{t('slotAcelerado').replace('{v}', info.velocidade)}</span>}
              </div>
              {criando === id ? (
                <div className="jdb-slot-criar">
                  <span>{t('slotEscolhaModo')}</span>
                  <div className="jdb-slot-velocidades" role="group" aria-label={t('velocidade')}>
                    {VELOCIDADES_DO_SAVE.map(v => (
                      <button key={v} type="button" aria-pressed={velocidade === v} onClick={() => setVelocidade(v)}>{v}×</button>
                    ))}
                  </div>
                  <div className="jdb-slot-acoes">
                    <button type="button" className="jdb-preview-principal" disabled={ocupado}
                      onClick={() => abrir(id, { acelerada: true, velocidade })}>{t('slotJogarAcelerado')}</button>
                    <button type="button" disabled={ocupado} onClick={() => abrir(id)}>{t('slotJogarNormal')}</button>
                  </div>
                  <button type="button" onClick={() => setCriando(null)}>{t('cancelar')}</button>
                </div>
              ) : confirmando === id ? (
                <div className="jdb-slot-acoes">
                  <button type="button" className="jdb-slot-perigo" disabled={ocupado}
                    onClick={async () => { await apagar(id); setConfirmando(null) }}>{t('slotConfirmarApagar')}</button>
                  <button type="button" onClick={() => setConfirmando(null)}>{t('cancelar')}</button>
                </div>
              ) : (
                <div className="jdb-slot-acoes">
                  <button type="button" className="jdb-preview-principal" disabled={ocupado}
                    onClick={() => (!info && admin ? setCriando(id) : abrir(id))}>{t(info ? 'continuar' : 'slotNovo')}</button>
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
