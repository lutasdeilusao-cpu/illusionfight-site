import { useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { registrarEvento, textoDoJogo } from './loja'

const etapas = ['varinhas', 'magias', 'acessorios', 'reliquias', 'chefes']
const extras = [
  ['4240980', '0d17672c1c9b8afa5a1dc0af0ed88579524e1cc9', 'Machick 2: Journey East', 'journey'],
  ['4029490', '1ffba90e7c1e882233008bec08f5473da54ebb7e', 'Machick 2 Soundtrack', 'trilha'],
]
const imagens = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps'
const comunidade = 'https://steamcommunity.com/stats/3449040/achievements'
const icones = [
  "3d79d981e41f72ca6e005e1e837238600ea37f14.jpg",
  "590605ff05fa191909a533cda4540b041e514492.jpg",
  "98809d660b261d550c28bc13d6c8cbecafa9a298.jpg",
  "83306403e809f3c9f31a96318013797865a0e93b.jpg",
  "910341a6c27879b04e3b71efc007cae51c7dc369.jpg",
  "a60a950b442c1e5b5a530eb5f0e81fe7e8df4d88.jpg",
  "e9725ccffa304f1e5583e37b6f13ad228f6dc711.jpg",
  "4497f2dcee2784a669fc24ead1d2bb3bcdaf6849.jpg",
  "5ff6a70ecaf2bb87fb4aba07191ca6aa0e7c1e6b.jpg",
  "fb53690f67eafcc7bf8c28185a28c85c4f6fb3b0.jpg"
]

// Recorte da página da Steam em 20/12/2026. Não são avaliações da LDI.
export function AvaliacoesSteam({ jogo }) {
  const { t } = useLanguage()
  return (
    <a className="ls-machick-nota" href={jogo.paginaOficial + '#app_reviews_hash'} target="_blank" rel="noopener noreferrer">
      <strong>{t('store.machick.positivas', { n: 88 })}</strong>
      <small>{t('store.machick.resumo', { n: 617 })} ↗</small>
    </a>
  )
}

export function GuiaMachick({ jogo }) {
  const { t, locale } = useLanguage()
  const [indice, selecionar] = useState(0)
  const video = jogo.videos[indice]
  const faixa = (jogo.faixas[locale] || jogo.faixas.en)[indice - 1]
  const titulo = t(`store.machick.${etapas[indice]}`)
  return (
    <section id="sobre" className="ls-machick">
      <header>
        <span className="ls-rotulo">{t('store.jogo.sobre')}</span>
        <h2 className="ls-titulo">{t('store.machick.gameplay')}</h2>
      </header>
      <div className="ls-machick__etapas" role="group" aria-label={t('store.machick.gameplay')}>
        {etapas.map((etapa, i) => (
          <button type="button" key={etapa} aria-pressed={indice === i} onClick={() => selecionar(i)}>
            {t(`store.machick.${etapa}`)}
          </button>
        ))}
      </div>
      <div className="ls-machick__cena">
        <video key={video} controls muted playsInline loop preload="none" poster={video.replace('.webm', '.poster.avif')}
          aria-label={titulo} onPlay={() => registrarEvento('trailer', { jogo: jogo.slug, origem: 'machick_guia', params: { etapa: etapas[indice] } })}>
          <source src={video} type="video/webm" />
          {[1, 3].includes(indice) && <source src={video.replace('.webm', '.mp4')} type="video/mp4" />}
        </video>
        <div aria-live="polite">
          {faixa && <img src={`${imagens}/3449040/extras/${faixa}.webp`} alt="" loading="lazy" />}
          <p>{textoDoJogo(jogo, locale).sobre[indice]}</p>
        </div>
      </div>
    </section>
  )
}

export function ExtrasMachick() {
  const { t } = useLanguage()
  return (
    <section id="steam" className="ls-machick">
      <header>
        <span className="ls-rotulo">{t('store.machick.recursos')}</span>
        <h2 className="ls-titulo">{t('store.machick.conquistas', { n: 80 })}</h2>
      </header>
      <div className="ls-machick__icones" aria-hidden="true">
        {icones.map(icone => <img key={icone} loading="lazy" alt="" src={`https://shared.akamai.steamstatic.com/community_assets/images/apps/3449040/${icone}`} />)}
      </div>
      <a className="ls-link" href={comunidade} target="_blank" rel="noopener noreferrer">{t('store.machick.todas')} ↗</a>
      <p>{t('store.machick.funcoes')}</p>
      <details>
        <summary>{t('store.machick.idiomas')}</summary>
        <p>{t('store.machick.linguas')}</p>
      </details>
      <h2 className="ls-titulo">{t('store.machick.extras')}</h2>
      <div className="ls-machick__extras">
        {extras.map(([id, hash, nome, texto]) => (
          <a key={id} href={`https://store.steampowered.com/app/${id}/`} target="_blank" rel="noopener noreferrer">
            <img loading="lazy" src={`${imagens}/${id}/${hash}/header.jpg`} alt="" />
            <strong>{nome} ↗</strong>
            <p>{t(`store.machick.${texto}`)}</p>
          </a>
        ))}
      </div>
      <small>{t('store.machick.separado')}</small>
    </section>
  )
}
