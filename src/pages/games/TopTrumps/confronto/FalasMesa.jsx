import { useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import falas from './roteiros/falas-desafiantes.json'
import ArteImg from './telas/ArteImg'

export const RIVAIS_POR_MESA = {
  treino: ['kim', 'jack', 'nina'],
  rua: ['shuntaro', 'osvaldo', 'brock'],
  clube: ['thunderbolt', 'lenna', 'helena'],
  neon: ['nexus_phantasm', 'voidhunter', 'maquina'],
  alta: ['kronos', 'yawanari', 'sarah_mikael'],
}

const FIGURINHAS = {
  vitoria: 'rindo',
  derrota: 'bravo',
  aposta_alta: 'surpreso',
}

const REACOES_JOGADOR = ['rindo', 'surpreso', 'serio', 'bravo']

export function ReacoesJogador({ onReagir, reacao, reduzirMovimento, tt }) {
  return (
    <div className="st-reacoes-wrap">
      {reacao && (
        <aside key={reacao.id} role="status"
          className={`st-mesa-fala is-jogador${reduzirMovimento ? ' is-sem-movimento' : ''}`}>
          <div className="st-mesa-balao">
            <ArteImg nome="ui/balao_mesa" fallbackNome="ui/painel" className="st-historia-moldura" decorativa />
            <strong>{tt('cf.voce')}</strong>
            <p>{tt(`cf.reacao_jogador_${reacao.tipo}`)}</p>
            <span className="st-mesa-reacao" aria-hidden="true">
              <ArteImg nome={`reacoes/kim_${reacao.tipo}`} fallbackNome="rivais/kim"
                className="st-mesa-figurinha" decorativa />
            </span>
          </div>
        </aside>
      )}
      <div className="st-reacoes-barra" role="group" aria-label={tt('cf.reacoes_titulo')}>
        {REACOES_JOGADOR.map(tipo => (
          <button key={tipo} type="button" className="st-reacao-btn"
            aria-label={tt(`cf.reacao_jogador_${tipo}`)}
            onClick={() => onReagir(tipo)}>
            <ArteImg nome={`reacoes/kim_${tipo}`} fallbackNome="rivais/kim" decorativa />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function FalasMesa({ rival, evento, turno, pulso = 0, reduzirMovimento, tt }) {
  const { locale } = useLanguage()
  const [mensagem, setMensagem] = useState(null)

  useEffect(() => {
    if (!evento) return
    setMensagem({ rival, evento, turno, pulso, escolha: Math.random() })
  }, [rival, evento, turno, pulso])

  useEffect(() => {
    if (!mensagem) return
    const timer = setTimeout(() => setMensagem(null), 4200)
    return () => clearTimeout(timer)
  }, [mensagem])

  if (!mensagem) return null
  const falante = mensagem.rival
  const idioma = falas[falante][locale] ?? falas[falante].pt
  const opcoes = idioma[mensagem.evento]
  const figurinha = FIGURINHAS[mensagem.evento]
  return (
    <aside key={`${mensagem.turno}-${mensagem.evento}`} role="status"
      className={`st-mesa-fala${reduzirMovimento ? ' is-sem-movimento' : ''}`}>
      <div className="st-mesa-balao">
        <ArteImg nome="ui/balao_mesa" fallbackNome="ui/painel" className="st-historia-moldura" decorativa />
        <strong>{tt(`cf.hist_rival_${falante}`)}</strong>
        <p>{opcoes[Math.floor(mensagem.escolha * opcoes.length)]}</p>
        {figurinha && (
          <span className="st-mesa-reacao" aria-hidden="true">
            <ArteImg nome={`reacoes/${falante}_${figurinha}`}
              fallbackNome={`rivais/${falante}`}
              className="st-mesa-figurinha" decorativa />
          </span>
        )}
      </div>
    </aside>
  )
}
