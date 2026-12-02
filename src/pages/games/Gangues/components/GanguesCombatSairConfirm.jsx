import { useLanguage } from '../../../../context/LanguageContext'
import useGanguesTeclado from '../hooks/useGanguesTeclado'

/* Confirmação de "Mete o Pé": os botões de fugir do combate só abrem este
   modal (chapa do kit). Confirmar chama `onConfirmar` (GanguesCombat.jsx passa
   pra fase 'lobby', a tela inicial de quem já tem gangue montada — ver
   GanguesRoute.jsx `onSairConfirmado`); cancelar só fecha e a luta
   continua de onde parou (nada de estado é mexido até confirmar). */
export default function GanguesCombatSairConfirm({ onConfirmar, onCancelar }) {
  const { t } = useLanguage()
  // teclado/controle: Esc (B/○) desiste de fugir; o seletor nasce no "continuar"
  useGanguesTeclado({ escape: onCancelar }, true, 2)
  return (
    <div className="gang-sair-confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="gang-sair-confirm-title">
      <div className="gk-painel gang-sair-confirm-card">
        <h2 id="gang-sair-confirm-title">{t('games.gangues.combat_specials.sair_confirm_titulo')}</h2>
        <p>{t('games.gangues.combat_specials.sair_confirm_texto')}</p>
        <div className="gang-sair-confirm-acoes">
          <button type="button" className="gk-botao gang-sair-confirm-cancelar" data-nav-inicio="" onClick={onCancelar}>
            {t('games.gangues.combat_specials.sair_confirm_cancelar')}
          </button>
          <button type="button" className="gk-botao gang-sair-confirm-confirmar" onClick={onConfirmar}>
            {t('games.gangues.combat_specials.sair_confirm_confirmar')}
          </button>
        </div>
      </div>
    </div>
  )
}
