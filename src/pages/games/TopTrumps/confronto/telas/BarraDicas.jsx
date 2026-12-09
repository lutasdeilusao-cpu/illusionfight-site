// Rodapé de dicas de botões conforme o modo de entrada detectado.
// No modo Switch, exibe estritamente apenas A e B (nunca teclas de PC).
import { isSwitch } from '../config'

export default function BarraDicas({ modo, mostrarVoltar = true, tt }) {
  const modoReal = isSwitch() ? 'switch' : modo

  if (modoReal === 'toque' || modoReal === 'mouse') {
    return null
  }

  const ehSwitch = modoReal === 'switch'
  const ehControle = modoReal === 'controle'

  return (
    <footer className="st-dicas" aria-label={tt('cf.dicas_aria')}>
      <span className="st-dica">
        <kbd className="st-dica-tecla">{ehSwitch || ehControle ? 'A' : 'Enter'}</kbd>
        <span>{tt('cf.dica_confirmar')}</span>
      </span>
      {mostrarVoltar && (
        <span className="st-dica">
          <kbd className="st-dica-tecla">{ehSwitch || ehControle ? 'B' : 'Esc'}</kbd>
          <span>{tt('cf.dica_voltar')}</span>
        </span>
      )}
      {!ehSwitch && (
        <span className="st-dica">
          <kbd className="st-dica-tecla">{ehControle ? 'D-Pad' : '↑↓←→'}</kbd>
          <span>{tt('cf.dica_navegar')}</span>
        </span>
      )}
    </footer>
  )
}
