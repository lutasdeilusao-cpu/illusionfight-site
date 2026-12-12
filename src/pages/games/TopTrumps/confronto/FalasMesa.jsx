import { useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import falas from './roteiros/falas-desafiantes.json'
import ArteImg from './telas/ArteImg'

export const RIVAIS_POR_MESA = {
  // Entradas com secundários; protagonistas da lore (Kim, Jack, Nina, Helena, Yawanari, Kronos) só no fim.
  treino: ['osvaldo', 'brock', 'shuntaro'],
  rua: ['thunderbolt', 'lenna', 'voidhunter'],
  clube: ['nexus_phantasm', 'maquina', 'sarah_mikael'],
  neon: ['helena', 'yawanari', 'nina'],
  alta: ['kim', 'jack', 'kronos'],
}

const FIGURINHAS = {
  vitoria: 'rindo',
  derrota: 'bravo',
  aposta_alta: 'surpreso',
}

const REACOES_JOGADOR = ['rindo', 'surpreso', 'serio', 'bravo']
// O jogador é invisível (é a própria pessoa): reação sem rosto de personagem.
const EMOJI_REACAO = { rindo: '😄', surpreso: '😮', serio: '😐', bravo: '😠' }

export function ReacoesJogador({ onReagir, reacao, reduzirMovimento, tt }) {
  return (
    <div className="st-reacoes-wrap">
      {reacao && (
        <aside key={reacao.id} role="status"
          className={`st-mesa-fala is-jogador${reduzirMovimento ? ' is-sem-movimento' : ''}`}>
          <div className="st-mesa-balao st-moldura-balao-mesa">
            <strong>{tt('cf.voce')}</strong>
            <p>{tt(`cf.reacao_jogador_${reacao.tipo}`)}</p>
            <span className="st-mesa-reacao" aria-hidden="true">
              <span className="st-mesa-figurinha st-reacao-emoji">{EMOJI_REACAO[reacao.tipo]}</span>
            </span>
          </div>
        </aside>
      )}
      <div className="st-reacoes-barra" role="group" aria-label={tt('cf.reacoes_titulo')}>
        {REACOES_JOGADOR.map(tipo => (
          <button key={tipo} type="button" className="st-reacao-btn"
            aria-label={tt(`cf.reacao_jogador_${tipo}`)}
            onClick={() => onReagir(tipo)}>
            <span className="st-reacao-emoji" aria-hidden="true">{EMOJI_REACAO[tipo]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function FalasMesa({ rival, evento, textoInline = null, turno, pulso = 0, reduzirMovimento, tt }) {
  const { locale } = useLanguage()
  const [mensagem, setMensagem] = useState(null)

  useEffect(() => {
    if (!evento && !textoInline) return
    setMensagem({ rival, evento, textoInline, turno, pulso, escolha: Math.random() })
  }, [rival, evento, textoInline, turno, pulso])

  useEffect(() => {
    if (!mensagem) return
    const timer = setTimeout(() => setMensagem(null), 4600)
    return () => clearTimeout(timer)
  }, [mensagem])

  if (!mensagem) return null
  const falante = mensagem.rival
  const textoResolvido = mensagem.textoInline
    ? (typeof mensagem.textoInline === 'string'
      ? mensagem.textoInline
      : (mensagem.textoInline.textoChave
        ? tt(mensagem.textoInline.textoChave)
        : (mensagem.textoInline.texto ?? mensagem.textoInline)[locale]
          ?? (mensagem.textoInline.texto ?? mensagem.textoInline).pt))
    : null
  const idioma = falas[falante]?.[locale] ?? falas[falante]?.pt
  const opcoes = mensagem.evento ? idioma?.[mensagem.evento] : null
  const textoFinal = textoResolvido || (opcoes?.length ? opcoes[Math.floor(mensagem.escolha * opcoes.length)] : null)
  if (!textoFinal) return null
  const figurinha = FIGURINHAS[mensagem.evento]
  return (
    <aside key={`${mensagem.turno}-${mensagem.evento || 'inline'}-${mensagem.pulso}`} role="status"
      className={`st-mesa-fala${reduzirMovimento ? ' is-sem-movimento' : ''}`}>
      <div className="st-mesa-balao st-moldura-balao-mesa">
        <strong>{tt(`cf.hist_rival_${falante}`)}</strong>
        <p>{textoFinal}</p>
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
