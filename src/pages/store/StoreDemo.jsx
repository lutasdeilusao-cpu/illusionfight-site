// Demo WebGL de um parceiro no navegador (/ldi-store/:slug/demo).
// A demo é código de outro estúdio: fica no R2, num domínio só dela (ORIGEM_DEMOS),
// e roda num iframe com sandbox, longe do login e dos cookies do portal.
// O endurecimento (criptografia da build, cabeçalhos do Worker) fica para a
// fase da demo; ver docs/agentes/LOJA_LDI.md, "Demo no navegador".
// O tempo com a página visível conta para a missão "jogue 5 minutos de uma demo".
// Na prévia (modo demonstração), um jogo sem build mostra uma demo simulada.
import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { BotaoCarrinho, Capa, Ico, MolduraLoja, Preco } from './componentes'
import { ROTA_LOJA, compraSimulada, jogoPorSlug, nomeDoJogo, registrarEvento, urlDaDemo, useCatalogo } from './loja'
import { somarTempoDemo, useJogador } from './jogador'
import './LdiStore.css'

export default function StoreDemo() {
  const { slug } = useParams()
  const { t, locale } = useLanguage()
  const jogo = jogoPorSlug(useCatalogo(), slug)
  const url = jogo ? urlDaDemo(jogo) : null
  const externa = url && !url.startsWith('/')
  const simulada = !externa && compraSimulada()
  const rodando = Boolean(jogo && (externa || simulada))
  const s = useJogador()
  const seg = (jogo && s.demoSeg?.[jogo.slug]) || 0
  const [, setTique] = useState(0)

  useEffect(() => { if (rodando) registrarEvento('jogar', { jogo: slug, params: { demo: true } }) }, [rodando, slug])
  // Conta de 15 em 15 segundos, só com a aba visível.
  useEffect(() => {
    if (!rodando) return undefined
    const id = setInterval(() => { if (document.visibilityState === 'visible') { somarTempoDemo(slug, 15); setTique(x => x + 1) } }, 15000)
    return () => clearInterval(id)
  }, [rodando, slug])

  const min = Math.floor(seg / 60), meta = 5
  return (
    <MolduraLoja semBusca classe="ls--demo">
      <Helmet><title>{jogo ? `${nomeDoJogo(jogo, locale)} · ${t('store.campos.demo')}` : t('store.marca')}</title><meta name="robots" content="noindex" /></Helmet>
      {jogo && (
        <div className="ls-demo__barra">
          <Link to={`${ROTA_LOJA}/${jogo.slug}`} className="ls-link"><Ico nome="seta" /> {nomeDoJogo(jogo, locale)}</Link>
          {rodando && (
            <span className="ls-demo__tempo" title={t('store.demo.missao')}>
              <Ico nome="relogio" />
              <span className="ls-demo__tempo-barra"><i style={{ '--p': `${Math.min(100, (seg / (meta * 60)) * 100)}%` }} /></span>
              {min >= meta ? t('store.demo.missao_ok') : t('store.demo.tempo', { min, meta })}
            </span>
          )}
          <span className="ls-demo__compra"><Preco jogo={jogo} /><BotaoCarrinho jogo={jogo} origem="demo" /></span>
        </div>
      )}
      <div className="ls-demo__palco">
        {externa && <iframe src={url} title={t('store.demo.titulo')} sandbox="allow-scripts allow-same-origin allow-pointer-lock" allow="fullscreen; gamepad; autoplay" referrerPolicy="no-referrer" />}
        {simulada && (
          <div className="ls-demo__simulada">
            <Capa jogo={jogo} />
            <div className="ls-demo__simulada-texto">
              <b>{t('store.demo.simulada')}</b>
              <span>{t('store.demo.simulada_sub')}</span>
              <button type="button" className="if-btn if-btn--ghost" onClick={() => { somarTempoDemo(slug, 60); setTique(x => x + 1) }}>{t('store.demo.mais_um_minuto')}</button>
            </div>
          </div>
        )}
        {!rodando && <p className="ls-vazio">{t('store.demo.sem_demo')}</p>}
      </div>
    </MolduraLoja>
  )
}
