// Rodapé de dicas de botões conforme o modo de entrada detectado.
import { isSwitch } from '../config'

export default function BarraDicas({ modo, mostrarVoltar = true, inspecionar = false, tt }) {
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
      <span className="st-dica">
        <kbd className="st-dica-tecla">{ehControle || ehSwitch ? '✚' : '↑↓←→'}</kbd>
        <span>{tt('cf.dica_navegar')}</span>
      </span>
      {inspecionar && (
        <span className="st-dica">
          <kbd className="st-dica-tecla">{ehControle || ehSwitch ? 'Y' : 'I'}</kbd>
          <span>{tt('cf.inspecionar_controle')}</span>
        </span>
      )}
    </footer>
  )
}
