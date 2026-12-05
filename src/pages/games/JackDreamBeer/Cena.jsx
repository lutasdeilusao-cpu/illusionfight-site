import { useState } from 'react'
import { motion } from 'framer-motion'
import { arteJack } from './arte'
import { pontoDoLocal, vizinhoNaDirecao } from './caminhada'
import { bloqueioLocal, clima, localDisponivel } from './engine'
import { CIDADES } from './world'
import { PREDIOS_CERVEJA } from './cervejas'
import Chuva from './Chuva'
import Ambiente from './Ambiente'

export const fundoCidade = (cidade, noite) =>
  arteJack(`cena-${cidade}-${noite ? 'noite' : 'dia'}`) ?? arteJack(`cena-${cidade}-noite`) ?? arteJack(`${cidade}-noite`)

// Luz como mecânica: a cidade base é a versão apagada; cada lugar aberto revela a arte acesa ao redor dele.
function mascaraDeLuz(pontos) {
  return pontos.map(([px, py]) => `radial-gradient(circle at ${px}% ${py}%, #000 0 11%, #0008 16%, transparent 24%)`).join(', ')
}

// Cidade em tela cheia: a arte é o mapa; os lugares são medalhões desenhados por cima.
export default function Cena({ estado, noite, nomeLocal, t, selecionar, visitar, aoEscolher, escolhido, reduzido, destaque, rodando }) {
  const [trajeto, setTrajeto] = useState(null)
  const { cidade, local } = estado
  const mundo = CIDADES[cidade]
  const diaSemArte = !noite && !arteJack(`cena-${cidade}-dia`)
  const passos = [1, 2, 3, 4].map(id => arteJack(`jack-passo-${id}`))
  const [x, y] = pontoDoLocal(cidade, local)
  const podeIr = id => localDisponivel(estado, id)
  const esquerda = trajeto && trajeto.para[0] < trajeto.de[0]
  const apagada = arteJack(`cena-${cidade}-apagada`)
  const acesos = mundo.locais.filter(podeIr).map(id => pontoDoLocal(cidade, id))
  const mascara = mascaraDeLuz(acesos)

  const andar = id => {
    aoEscolher(id)
    if (!podeIr(id)) return
    if (id === local) { setTrajeto(null); visitar(); return }
    if (reduzido) { selecionar(id); return }
    setTrajeto({ id, de: [x, y], para: pontoDoLocal(cidade, id) })
  }

  const teclado = evento => {
    if (evento.currentTarget !== evento.target) return
    if (evento.key.startsWith('Arrow')) {
      evento.preventDefault()
      evento.stopPropagation()
      const destino = vizinhoNaDirecao(cidade, local, evento.key, podeIr)
      if (destino) andar(destino)
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault()
      evento.stopPropagation()
      if (!trajeto) andar(local)
    }
  }
  const distancia = trajeto ? Math.hypot(trajeto.para[0] - trajeto.de[0], trajeto.para[1] - trajeto.de[1]) : 0

  return (
    <div className="jdb-cena" tabIndex={0} onKeyDown={teclado} data-jdb-movimento
      data-dia={diaSemArte} data-clima={clima(cidade, estado.segundos)} aria-label={`${t(cidade)} · ${t(noite ? 'noite' : 'dia')}`}>
      {apagada ? (
        <>
          <img className="jdb-cena-arte" src={apagada} alt="" draggable="false" />
          <img className="jdb-cena-arte jdb-cena-luz" src={fundoCidade(cidade, noite)} alt="" draggable="false"
            style={{ maskImage: mascara, WebkitMaskImage: mascara }} />
        </>
      ) : <img className="jdb-cena-arte" src={fundoCidade(cidade, noite)} alt="" draggable="false" />}
      <Ambiente cidade={cidade} noite={noite} acesos={apagada ? acesos : mundo.pontos} parado={reduzido} chuva={['chuva', 'garoa'].includes(clima(cidade, estado.segundos))} />
      <div className="jdb-cena-filme" aria-hidden="true" />
      {noite && clima(cidade, estado.segundos) !== 'nevoa' && <div className="jdb-neblina-leve"><Chuva tipo="nevoa" parada={reduzido} /></div>}
      <Chuva tipo={clima(cidade, estado.segundos)} parada={reduzido} />
      {mundo.locais.map(id => {
        const travado = !!bloqueioLocal(estado, id)
        const [px, py] = pontoDoLocal(cidade, id)
        const progresso = rodando[id]
        const predio = Object.hasOwn(PREDIOS_CERVEJA, id)
        const imagem = predio ? arteJack(`predio-${id}`) : arteJack(`lugar-${id}`) ?? arteJack('nav-mapa')
        return (
          <button key={id} type="button" className="jdb-lugar" style={{ '--jdb-lugar-x': `${px}%`, '--jdb-lugar-y': `${py}%` }}
            aria-label={nomeLocal(id)} aria-current={local === id ? 'location' : undefined}
            data-predio={predio ? id : undefined} data-destaque={destaque === id}
            data-travado={travado} data-escolhido={escolhido === id} onClick={() => andar(id)}>
            {imagem && <img src={imagem} alt="" draggable="false" />}
            <span className="jdb-lugar-nome">{nomeLocal(id)}</span>
            {progresso != null && (
              <span className="jdb-lugar-rodando" style={{ '--p': `${Math.round(progresso * 100)}%` }} />
            )}
            {destaque === id && <span className="jdb-lugar-seta" aria-hidden="true" />}
          </button>
        )
      })}
      <motion.div className="jdb-cena-jack" aria-hidden="true" initial={false}
        animate={trajeto ? { left: `${trajeto.para[0] + 7}%`, top: `${trajeto.para[1] + 4}%` } : { left: `${x + 7}%`, top: `${y + 4}%` }}
        transition={{ duration: trajeto ? Math.min(2.2, .2 + distancia / 28) : 0, ease: 'linear' }}
        onAnimationComplete={() => {
          if (!trajeto) return
          selecionar(trajeto.id)
          setTrajeto(null)
        }}>
        <div className="jdb-cena-jack-sprite" data-esquerda={!!esquerda}>
          {trajeto && passos.every(Boolean)
            ? passos.map((url, i) => <img key={url} className={`jdb-passo jdb-passo-${i + 1}`} src={url} alt="" />)
            : <img src={arteJack('jack-idle')} alt="" />}
        </div>
      </motion.div>
    </div>
  )
}
