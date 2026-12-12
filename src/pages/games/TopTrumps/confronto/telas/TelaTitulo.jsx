// Tela de Título: logo + cena + "aperte qualquer botão".
// Aceita toque, clique, qualquer tecla ou qualquer botão do gamepad.
import useControle from '../useControle'
import ArteImg from './ArteImg'
import TelaBase from './TelaBase'

export default function TelaTitulo({ onAvancar, tt }) {
  const { modo } = useControle({
    qualquerEntrada: true,
    onAcao: () => onAvancar(),
  })

  return (
    <TelaBase
      className="st-titulo"
      topo={null}
      rodape={null}
      controleExterno
      modo={modo}
      esconderDicas
      tt={tt}
      role="button"
      tabIndex={0}
      aria-label={tt('cf.aperte_qualquer')}
      onClick={onAvancar}
    >
      <div className="st-titulo-cena" aria-hidden="true">
        <ArteImg nome="salao_saguao_v" fallbackNome="cenas/cassino_fachada" className="st-cena-img is-vertical" decorativa />
        <ArteImg nome="salao_saguao_h" fallbackNome="cenas/cassino_fachada" className="st-cena-img is-horizontal" decorativa />
      </div>

      <div className="st-titulo-conteudo">
        <div className="st-logo-wrap">
          <ArteImg nome="logo" alt={tt('cf.titulo')} className="st-logo-img" />
          <h1 className="st-logo-texto">{tt('cf.titulo')}</h1>
        </div>

        <button
          type="button"
          className="cf-btn st-titulo-jogar"
          onClick={e => { e.stopPropagation(); onAvancar() }}
        >
          {tt('cf.jogar')}
        </button>

        <p className="st-aperte-prompt">{tt('cf.aperte_qualquer')}</p>
      </div>
    </TelaBase>
  )
}
