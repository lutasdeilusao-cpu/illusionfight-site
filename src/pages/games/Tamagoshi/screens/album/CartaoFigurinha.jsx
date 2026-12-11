// Cartão da figurinha em camadas (CartaoFigurinha.cs): cenário -> pet (quadro 0 da pose) -> acessório -> frente -> moldura -> adesivo -> legenda.
// Só a "receita" fica no save; tudo é montado aqui. Posições em fração do cartão (origem no canto inferior esquerdo, como na Unity).
import { getCriaturaById } from '../../data/tama2Catalog'
import { CATALOGO_PREMIUM } from '../../engine/tamaEconomiaTrabalho'
import { A } from '../../engine/tamaAlbum'
import { tamaAssetExiste } from '../../engine/tamaAssets'
import { ArtImg } from './albumBase'

const LINHA_POSE = { feliz: 0, comendo: 1, brincando: 2 }

const adesivoNome = (n) => (n < 2 ? `base-${n}` : `mes-${String(n - 1).padStart(2, '0')}`)

export function Pet({ criaturaId, pose = 'feliz', visual, escala = 0.55, x = 0.5, y = 0.5, silhueta = false }) {
  const c = getCriaturaById(criaturaId)
  const premium = visual && typeof visual === 'object' ? visual.premium : ''
  const item = premium ? CATALOGO_PREMIUM.find((i) => i.tipo === 'acessorio' && i.id === premium) : null
  const linha = (LINHA_POSE[pose] ?? 0) * 33.3333
  return (
    <div className={`alb-pet ${silhueta ? 'is-silhueta' : ''}`} style={{ '--x': x, '--y': y, '--esc': escala }}>
      <div className="alb-pet-quadro" style={{ backgroundImage: `url(${c.animSheet})`, backgroundPosition: `0% ${linha}%` }} />
      {item && !silhueta && <ArtImg nome={`Icones/${item.icone}`} className="alb-pet-acessorio" />}
    </div>
  )
}

/**
 * fig = receita (FigurinhaData). silhueta = espaço vazio (cenário escurecido + moldura). moldura = override (prévia).
 * legenda = texto (omita nos cartões pequenos).
 */
export default function CartaoFigurinha({ fig, cenarioId, silhueta = false, moldura = null, legenda = '', bloqueado = false, className = '' }) {
  const idCenario = fig?.cenario || cenarioId
  const cen = A.cenario(idCenario)
  const n = moldura ?? fig?.moldura ?? 0
  const temArte = tamaAssetExiste(`Album/Cenarios/${idCenario}`)
  return (
    <div className={`alb-cartao ${silhueta ? 'is-vazio' : ''} ${className}`}>
      <div className="alb-cartao-fundo">
        <ArtImg nome={`Album/Cenarios/${idCenario}`} className="alb-camada alb-cenario" />
        {!temArte && <span className="alb-sem-arte" />}
      </div>
      {silhueta ? (
        <Pet criaturaId={1} pose="feliz" escala={cen?.escalaPet ?? 0.55} x={cen?.encaixeX ?? 0.5} y={cen?.encaixeY ?? 0.5} silhueta />
      ) : (
        <Pet criaturaId={fig.criaturaId} pose={fig.pose} visual={fig.visual} escala={cen?.escalaPet ?? 0.55} x={cen?.encaixeX ?? 0.5} y={cen?.encaixeY ?? 0.5} />
      )}
      {!silhueta && cen?.temFrente && <ArtImg nome={`Album/Frente/${idCenario}`} className="alb-camada" />}
      <ArtImg nome={`Album/Molduras/moldura-${n}`} className="alb-camada alb-moldura" />
      {!silhueta && fig && (
        <ArtImg nome={`Album/Adesivos/${adesivoNome(fig.adesivo ?? 0)}`} className={`alb-adesivo ${n % 2 === 0 ? 'is-dir' : 'is-esq'} ${n === 2 ? 'is-baixo' : ''}`} />
      )}
      {bloqueado && <ArtImg nome="Album/UI/cadeado" className="alb-cadeado" />}
      {legenda && !silhueta && <div className="alb-legenda"><span>{legenda}</span></div>}
    </div>
  )
}
