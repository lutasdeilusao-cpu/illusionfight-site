import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { arteJack } from './arte'
import { caminhoEntre, pontoDoLocal, vizinhoNaDirecao } from './caminhada'
import { localDisponivel } from './engine'
import { CIDADES } from './world'

export default function MapaSvg({ estado, noite, nomeLocal, t, selecionar, visitar, reduzido }) {
  const [trajeto, setTrajeto] = useState(null)
  const raiz = useRef(null)
  const { cidade, local } = estado
  const mundo = CIDADES[cidade]
  const imagem = arteJack(`${cidade}-${noite ? 'noite' : 'dia'}`) ?? arteJack(`${cidade}-dia`)
  const sprite = arteJack('jack-idle')
  const passos = [1, 2, 3, 4].map(id => arteJack(`jack-passo-${id}`))
  const olhandoEsquerda = trajeto && trajeto.caminho.at(-1)[0] < trajeto.caminho[0][0]
  const ponto = pontoDoLocal(cidade, local)
  const [x, y] = ponto
  const podeIr = id => localDisponivel(estado, id)

  const andar = id => {
    if (trajeto || !podeIr(id)) return
    if (id === local) {
      visitar()
      return
    }
    const caminho = caminhoEntre(cidade, local, id)
    if (reduzido || caminho.length < 2) {
      selecionar(id)
      return
    }
    setTrajeto({ id, caminho })
  }

  useEffect(() => {
    if (!trajeto) return
    // Retornar o foco à rua quando um toque iniciou o movimento pelo mapa.
    raiz.current?.focus({ preventScroll: true })
  }, [trajeto])

  const teclado = evento => {
    if (evento.key.startsWith('Arrow')) {
      evento.preventDefault()
      evento.stopPropagation()
      const destino = vizinhoNaDirecao(cidade, local, evento.key, podeIr)
      if (destino) andar(destino)
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault()
      evento.stopPropagation()
      if (!trajeto) visitar()
    }
  }

  return (
    <div ref={raiz} className="jdb-rua" tabIndex={0} onKeyDown={teclado}
      data-jdb-movimento aria-label={`${t(cidade)} · ${t('caminhada')}`}>
      <svg className="jdb-preview-svg" viewBox="0 0 512 344" aria-label={`${t(cidade)} · ${t(noite ? 'noite' : 'dia')}`}>
        <image href={imagem} width="512" height="344" preserveAspectRatio="none" />
        {mundo.locais.map((id, index) => {
          const [px, py] = mundo.pontos[index]
          const ativo = local === id
          const disponivel = podeIr(id)
          if (!disponivel) return null
          return (
            <g key={id} className="jdb-marcador-cidade" transform={`translate(${px} ${py})`}
              role="button" tabIndex={0} aria-label={nomeLocal(id)} aria-current={ativo ? 'location' : undefined}
              onClick={() => andar(id)} onKeyDown={evento => {
                if (evento.key === 'Enter' || evento.key === ' ') {
                  evento.preventDefault()
                  evento.stopPropagation()
                  andar(id)
                }
              }}>
              <circle r="32" fill="transparent" />
              <path d="M-7 0 0-7 7 0 0 7Z" className={ativo ? 'jdb-marcador-ativo' : 'jdb-marcador-livre'} />
              <text y="22" textAnchor="middle">{nomeLocal(id)}</text>
            </g>
          )
        })}
        {sprite && (
          <motion.g className="jdb-preview-sprite" aria-hidden="true" initial={false}
            animate={trajeto ? { x: trajeto.caminho.map(p => p[0]), y: trajeto.caminho.map(p => p[1]) } : { x, y }}
            transition={{ duration: trajeto ? Math.min(2.1, .34 * trajeto.caminho.length) : 0, ease: 'linear' }}
            onAnimationComplete={() => {
              if (!trajeto) return
              selecionar(trajeto.id)
              setTrajeto(null)
            }}>
            <g transform={olhandoEsquerda ? 'scale(-1 1)' : undefined}>
              {trajeto && passos.every(Boolean)
                ? passos.map((url, indice) => (
                  <image key={url} className={`jdb-passo jdb-passo-${indice + 1}`}
                    href={url} x="-14" y="-43" width="28" height="43" />
                ))
                : <image href={sprite} x="-11" y="-42" width="23" height="41" />}
            </g>
          </motion.g>
        )}
      </svg>
      <div className="jdb-rua-legenda">
        <div><h2>{nomeLocal(local)}</h2><p>{t('caminhada')}</p></div>
        <button type="button" disabled={!!trajeto} className="jdb-preview-principal" onClick={visitar}>{t('visitar')}</button>
      </div>
    </div>
  )
}
