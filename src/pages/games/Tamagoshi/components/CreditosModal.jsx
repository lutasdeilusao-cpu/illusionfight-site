import { useEffect } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { sfx } from '../sfx'

const AUDIO_CREDITS = [
  {
    autor: 'AHTu20',
    pacote: 'Animals & Creatures — Free 40-Sound Sampler',
    licencaKey: 'licencaPropria',
    url: 'https://ahtu20.itch.io/free-animals-creatures-40-sfx',
  },
  {
    autor: 'Kenney (kenney.nl)',
    pacote: 'Impact Sounds · Interface Sounds · Music Jingles · RPG Audio',
    licencaKey: 'cc0',
    url: 'https://kenney.nl/assets',
  },
  {
    autor: 'Khurdbeen',
    pacote: 'Softpop UI Sounds Free',
    licencaKey: 'cc0',
    url: 'https://khurdbeen.itch.io/softpop-free',
  },
  {
    autor: 'Rasterloom',
    pacote: 'Burrow & Bloom SFX Lite',
    licencaKey: 'licencaPropria',
    url: 'https://rasterloom.itch.io/burrow-and-bloom-sfx-lite',
  },
  {
    autor: 'Sheetwise Studio',
    pacote: 'Saucer Lane Cafe BGM Loops · Soft Rooms BGM Loops',
    licencaKey: 'cc0',
    url: 'https://sheetwise.itch.io/soft-rooms-bgm-loops',
  },
  {
    autor: 'Walrus Sound Queen',
    pacote: 'Kawaii UI Sounds Lite',
    licencaKey: 'licencaPropria',
    url: 'https://walrussoundqueen.itch.io/kawaii-ui-sounds-lite',
  },
  {
    autor: 'yema7582',
    pacote: 'Puzzle Loops Vol. 1',
    licencaKey: 'cc0',
    url: 'https://yema7582.itch.io/puzzle-loops-vol1',
  },
  {
    autor: 'Noto Sans CJK (Adobe / Google)',
    pacote: 'Fonts for 日本語 · 한국어 · 简体中文 · 繁體中文',
    licenca: 'SIL OFL 1.1',
    url: 'https://github.com/notofonts/noto-cjk',
  },
  {
    autor: 'ElevenLabs Sound Effects',
    pacote: 'Pet Voices (Commercial Starter Plan)',
    licencaKey: 'comercial',
    url: 'https://elevenlabs.io/terms-of-use',
  },
]

export default function CreditosModal({ open, onClose }) {
  const { t } = useLanguage()

  useEffect(() => {
    if (!open) return
    sfx.abrirPainel()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        sfx.fecharPainel()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const linhas = t('tama.creditos.linhas')
  const fechar = () => {
    sfx.fecharPainel()
    onClose()
  }

  return (
    <div className="t2-qa-backdrop" onClick={fechar}>
      <div
        className="t2-qa-panel t2-creditos-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t('tama.creditos.titulo')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="t2-qa-header">
          <div>
            <strong>{t('tama.creditos.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.creditos.subtitulo')}</span>
          </div>
          <button
            type="button"
            className="t2-qa-close"
            onClick={fechar}
            aria-label={t('tama.opcoes.fecharAria')}
          >
            ✕
          </button>
        </div>

        <div className="t2-creditos-corpo">
          {Array.isArray(linhas) && (
            <div className="t2-creditos-bloco">
              {linhas.map((linha, idx) =>
                linha ? (
                  <p key={idx} className={idx === 0 ? 't2-creditos-marca' : 't2-creditos-linha'}>
                    {linha}
                  </p>
                ) : (
                  <div key={idx} className="t2-creditos-espaco" />
                )
              )}
            </div>
          )}

          <div className="t2-creditos-audio">
            <h3>{t('tama.creditos.audioTitulo')}</h3>
            <ul className="t2-creditos-lista">
              {AUDIO_CREDITS.map((c) => (
                <li key={c.autor} className="t2-creditos-item">
                  <div className="t2-creditos-item-top">
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="t2-creditos-link">
                      {c.autor}
                    </a>
                    <span className="t2-creditos-licenca">{c.licenca || t(`tama.creditos.${c.licencaKey}`)}</span>
                  </div>
                  <p className="t2-creditos-pacote">{c.pacote}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button type="button" className="t2-btn-primary t2-btn-full" onClick={fechar}>
          {t('tama.opcoes.fecharAria')}
        </button>
      </div>
    </div>
  )
}
