// Faixa flutuante de dica contextual (máx. 3 no jogo todo).
// Não bloqueante: não impede toques na mesa e some assim que o jogador age.
import { useEffect } from 'react'
import { sfx } from '../../../../../lib/sfx'
import ArteImg from './ArteImg'

const POSE_POR_DICA = {
  dica_mao: 'poses/neoguide_apontando',
  dica_atrib: 'poses/neoguide_explicando',
  dica_aposta: 'poses/neoguide_piscando',
}

export default function DicaContextual({ chave, tt, sfxAtivo = true, reduzirMovimento = false, onDispensar }) {
  useEffect(() => {
    if (!chave || !sfxAtivo) return
    sfx.notification?.()
  }, [chave, sfxAtivo])

  if (!chave) return null

  return (
    <div
      className={`st-dica-ctx-wrap${reduzirMovimento ? ' is-sem-movimento' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={tt('cf.dica_aria')}
    >
      <div className="st-dica-ctx st-moldura-balao-mesa">
        <ArteImg
          nome={POSE_POR_DICA[chave] ?? 'poses/neoguide_apontando'}
          fallbackNome="retrato-28"
          className="st-dica-ctx-arte"
          decorativa
        />
        <p className="st-dica-ctx-texto">{tt(`cf.${chave}`)}</p>
        {onDispensar && (
          <button
            type="button"
            className="st-dica-ctx-fechar"
            aria-label={tt('cf.dica_fechar')}
            onClick={onDispensar}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  )
}
