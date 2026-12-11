import { useRef, useState } from 'react'
import { useLanguage } from '../../../../../context/LanguageContext'
import useControle from '../useControle'
import { urlArte } from '../config'
import ArteImg from './ArteImg'
import './Historia.css'

const RETRATOS = { paje: 'retrato-20', neoguide: 'retrato-28', jogador: 'verso' }

export const roteiros = import.meta.glob(['../roteiros/*.json', '!../roteiros/falas-desafiantes.json'], { eager: true, import: 'default' })

export const roteiroDe = id => roteiros[`../roteiros/roteiro_${id}.json`]
const paje = roteiroDe('abertura')
const guia = roteiroDe('neoguide')
export const falasDaGuia = id => guia[id].map(fala => ({
  ...fala, quem: 'neoguide', fundo: 'salao_saguao_v', ambiente: 'corredor_neon',
}))

const complementos = {
  abertura: paje.slice(0, 7),
  convite: paje.slice(7),
  'boas-vindas': guia.boas_vindas,
  carteira: guia.carteira,
  aposta: guia.aposta,
  loja: guia.loja_packs,
  mesa: guia.mesas,
}

export const falasDoRival = (id, cena) => roteiroDe(id)?.cenas?.[cena] ?? []

export default function CenaDialogo({ cena, falas, onFechar, tt, reduzirMovimento }) {
  const { locale } = useLanguage()
  const [indice, setIndice] = useState(0)
  const pular = useRef(null)
  const base = roteiros[`../roteiros/${cena}.json`]
  const roteiro = falas ? { falas } : { ...base, falas: [...base.falas, ...(complementos[cena] ?? [])] }
  const fala = roteiro.falas[indice]
  const fundo = fala.fundo ?? roteiro.fundo
  const fim = indice === roteiro.falas.length - 1
  const pessoa = fala.quem ?? roteiro.personagem
  const avatar = ['sarah', 'mikael'].includes(pessoa) ? 'sarah_mikael' : pessoa
  const expressao = fala.pose?.slice(fala.pose.lastIndexOf('_') + 1)
  const reacao = `reacoes/${avatar}_${{ convencido: 'rindo', focado: 'serio' }[expressao] ?? expressao}`
  const reserva = RETRATOS[pessoa] ?? (urlArte(reacao) ? reacao : `rivais/${avatar}`)
  const personagem = pessoa && tt(pessoa === 'jogador' ? 'cf.voce' :
    ['paje', 'neoguide'].includes(pessoa) ? `cf.hist_${pessoa}` : `cf.hist_rival_${pessoa}`)
  const texto = fala.textoChave ? tt(fala.textoChave) : (fala.texto ?? fala)[locale] ?? (fala.texto ?? fala).pt

  function avancar() {
    if (fim) onFechar()
    else setIndice(indice + 1)
  }

  const { focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') onFechar()
      if (acao === 'confirmar') {
        if (document.activeElement === pular.current) onFechar()
        else avancar()
      }
    },
  })

  return (
    <div className={`cf st-historia${reduzirMovimento ? ' is-sem-movimento' : ''}`} data-cena={cena}>
      <div className="st-historia-cena">
        <div className="st-historia-palco" onClick={avancar}>
          {fala.ambiente ? ['v', 'h'].map(orientacao => (
            <ArteImg key={`${fala.ambiente}_${orientacao}`} nome={`conversa_${fala.ambiente}_${orientacao}`}
              fallbackNome={`salao_saguao_${orientacao}`} className={`st-historia-fundo is-conversa-${orientacao}`} decorativa />
          )) : <ArteImg key={fundo} nome={fundo} className="st-historia-fundo" decorativa />}
          {fala.pose && (
            <ArteImg key={fala.pose} nome={`poses/${fala.pose}`} fallbackNome={reserva}
              className={`st-historia-retrato${RETRATOS[pessoa] ? '' : ' is-reserva-rival'}`} decorativa />
          )}
        </div>
        <section className="st-historia-painel">
          <button type="button" className="st-historia-balao" onClick={avancar}>
            <ArteImg nome="ui/balao_dialogo" fallbackNome="ui/painel" className="st-historia-moldura" decorativa />
            <span aria-live="polite">
              {personagem && <strong>{personagem}</strong>}
              {texto}
            </span>
          </button>
          <div className="cf-acoes">
            <button type="button" className={`cf-btn${focoAtivo ? ' is-foco' : ''}`} onClick={avancar}>
              {fim ? tt('cf.entendi') : tt('cf.proximo')}
            </button>
            <button ref={pular} type="button" className="cf-btn cf-btn-sec" onClick={onFechar}>
              {tt('cf.pular')}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
