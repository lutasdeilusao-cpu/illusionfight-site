import GanguesRetratoImg from '../GanguesRetratoImg'
import './GanguesDialogoEncontro.css'

/* Cartão único de encontro na rua (papo com NPC e carta da treta): no painel
   do kit, com quem fala no topo (retrato + nome), a fala curta no meio, o que
   o encontro precisar mostrar (`children`: bando, aviso) e as escolhas
   embaixo, onde o polegar alcança. Componente puro: só dados e callbacks. */
export default function GanguesDialogoEncontro({ retrato, nome, tag, sub, falas = [], escolhas = [], onClose, fecharLabel, variante, children }) {
  return (
    <div className={`gdlg-card${variante ? ` gdlg-card--${variante}` : ''}`}>
      <div className="gdlg-bubble">
        <header className="gdlg-topo">
          <span className="gdlg-portrait">
            <GanguesRetratoImg src={retrato} alt="" fallback={<b aria-hidden="true">{(nome || '?')[0]}</b>} />
          </span>
          <span className="gdlg-quem">
            {tag ? <small className="gdlg-tag">{tag}</small> : null}
            <b className="gdlg-nome">{nome}</b>
            {sub ? <em className="gdlg-sub">{sub}</em> : null}
          </span>
          <button type="button" className="gdlg-close" onClick={onClose} aria-label={fecharLabel}>✕</button>
        </header>

        {falas.map((linha, i) => <p key={i} className="gdlg-fala">{linha}</p>)}

        {children}

        {escolhas.length > 0 && (
          <div className="gdlg-escolhas">
            {escolhas.map(escolha => (
              <button
                key={escolha.id}
                type="button"
                className={`gdlg-btn${escolha.variante ? ` gdlg-btn--${escolha.variante}` : ''}`}
                onClick={escolha.onClick}
                disabled={escolha.disabled}
              >
                <span>{escolha.label}</span>
                {escolha.extra ? <em className="gdlg-btn-extra">{escolha.extra}</em> : null}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
