import { useEffect, useState } from 'react'
import { REACOES } from '../../lib/webshard/reacoes'
import { chaveReacaoWatch, videos } from '../content/watch/watchVideos'
import { Cartao, Kpi } from './PainelBlocos'
import { duracao, num, rpc } from './painelUtil'

const titulos = new Map(videos.map(video => [chaveReacaoWatch(video.id), video.title]))
const totalReacoes = linha => REACOES.reduce((total, { id }) => total + linha[id], 0)

export default function PainelWatch({ t, locale, inicio, fim }) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let vivo = true
    setDados(null)
    setErro(null)
    rpc('painel_watch', { p_inicio: inicio.toISOString(), p_fim: fim.toISOString() })
      .then(valor => { if (vivo) setDados(valor) })
      .catch(e => { if (vivo) setErro(e.faltaMigration ? t('painel.falta_migration') : e.message) })
    return () => { vivo = false }
  }, [inicio, fim, t])

  if (erro) return <p className="painel-erro">{erro}</p>
  if (!dados) return <p className="painel-vazio">{t('painel.carregando')}</p>

  const n = valor => num(valor, locale)
  const soma = campo => dados.reduce((total, linha) => total + linha[campo], 0)

  return (
    <>
      <div className="painel-kpis">
        <Kpi rotulo={t('watch.stats_plays')} valor={n(soma('reproducoes'))} destaque />
        <Kpi rotulo={t('watch.stats_time')} valor={duracao(soma('segundos'))} />
        <Kpi rotulo={t('watch.reactions')} valor={n(dados.reduce((total, linha) => total + totalReacoes(linha), 0))} />
      </div>
      <Cartao titulo={t('watch.stats_videos')}>
        {dados.length === 0 ? <p className="painel-vazio">{t('painel.vazio')}</p> : (
          <ul className="painel-tabela">
            {dados.map(linha => (
              <li key={linha.chave}>
                <strong>{titulos.get(linha.chave) || linha.titulo || linha.chave}</strong>
                <small>{t('watch.stats_plays')}: {n(linha.reproducoes)} · {t('watch.stats_time')}: {duracao(linha.segundos)} · {t('painel.kpi.sessoes')}: {n(linha.sessoes)}</small>
                <small>{REACOES.map(({ id }) => `${t(`watch.reaction_${id}`)} ${n(linha[id])}`).join(' · ')}</small>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </>
  )
}
