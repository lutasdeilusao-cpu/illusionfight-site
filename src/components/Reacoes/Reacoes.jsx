import { useEffect, useId, useRef, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { trackEvent } from '../../lib/analytics'
import {
  REACOES, contarReacoes, reacaoLocal, reagir, sincronizarPendente,
} from '../../lib/webshard/reacoes'
import lixo from '../../assets/images/reacoes/lixo.webp'
import aceitavel from '../../assets/images/reacoes/aceitavel.webp'
import gostei from '../../assets/images/reacoes/gostei.webp'
import parabens from '../../assets/images/reacoes/parabens.webp'
import './Reacoes.css'

const artes = { lixo, aceitavel, gostei, parabens }

/** Um toque, anônimo, no fim do capítulo. Trocar de ideia é só tocar em
 *  outra. "Parabéns, vou compartilhar" já abre o compartilhar. Admin vê os
 *  totais embaixo de cada uma — o público não (sem efeito manada). */
export default function Reacoes({ titulo, capitulo, idioma, isAdmin, onCompartilhar, onReagir, videoId }) {
  const { t } = useLanguage()
  const idTitulo = useId()
  const enviando = useRef(false)
  const [salvando, setSalvando] = useState(false)
  const [escolhida, setEscolhida] = useState(() => reacaoLocal(titulo, capitulo)?.reacao || null)
  const [totais, setTotais] = useState(null)

  useEffect(() => {
    setEscolhida(reacaoLocal(titulo, capitulo)?.reacao || null)
    if (!reacaoLocal(titulo, capitulo)?.pendente) return
    enviando.current = true
    setSalvando(true)
    sincronizarPendente(titulo, capitulo).finally(() => {
      enviando.current = false
      setSalvando(false)
    })
  }, [titulo, capitulo])

  useEffect(() => {
    if (!isAdmin) return
    let vivo = true
    contarReacoes(titulo, capitulo).then(r => { if (vivo) setTotais(r) })
    return () => { vivo = false }
  }, [isAdmin, titulo, capitulo, escolhida])

  const escolher = async id => {
    if (enviando.current || escolhida === id) return
    const anterior = escolhida
    enviando.current = true
    setSalvando(true)
    setEscolhida(id)
    try {
      if (id === 'parabens') onCompartilhar?.()
      const salvo = await reagir({ titulo, capitulo, reacao: id, idioma })
      if (salvo) {
        trackEvent(videoId ? 'watch_reaction' : 'webshard_reacao', {
          ...(videoId ? { video_id: videoId } : { titulo, capitulo }),
          reacao: id,
          trocou: Boolean(anterior),
        })
        onReagir?.(id)
      }
      if (isAdmin) setTotais(await contarReacoes(titulo, capitulo))
    } finally {
      enviando.current = false
      setSalvando(false)
    }
  }

  return (
    <section
      className={`ws-reacoes${videoId ? ' ws-reacoes--compactas' : ''}`}
      aria-label={videoId ? t('watch.reactions') : undefined}
      aria-labelledby={videoId ? undefined : idTitulo}
    >
      {!videoId && <h2 id={idTitulo} className="ws-reacoes__titulo">{t('webShard.reacoes.titulo')}</h2>}
      {!videoId && <p className="ws-reacoes__hint">
        {escolhida ? t('webShard.reacoes.obrigado') : t('webShard.reacoes.hint')}
      </p>}
      <div className={`ws-reacoes__grade${escolhida ? ' tem-escolha' : ''}`}>
        {REACOES.map(r => (
          <button
            key={r.id}
            type="button"
            className={`ws-reacao ws-reacao--${r.id}${escolhida === r.id ? ' is-active' : ''}`}
            onClick={() => escolher(r.id)}
            aria-pressed={escolhida === r.id}
            disabled={salvando}
          >
            <img className="ws-reacao__icone" src={artes[r.id]} alt="" width="52" height="52" loading="lazy" />
            <span className="ws-reacao__rotulo">{t(videoId ? `watch.reaction_${r.id}` : `webShard.reacoes.${r.id}`)}</span>
            {isAdmin && totais && (
              <span className="ws-reacao__total">{totais[r.id] || 0}</span>
            )}
          </button>
        ))}
      </div>
      {isAdmin && (
        <p className="ws-reacoes__admin">
          {totais
            ? t('webShard.reacoes.admin_total', { n: Object.values(totais).reduce((a, b) => a + b, 0) })
            : t('webShard.reacoes.admin_indisponivel')}
        </p>
      )}
    </section>
  )
}
