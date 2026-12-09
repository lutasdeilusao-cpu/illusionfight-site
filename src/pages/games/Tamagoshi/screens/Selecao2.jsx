import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { TAMA2_CRIATURAS, getCriaturaById } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import TamaSprite6x from '../components/TamaSprite6x'
import { useTamaInput } from '../components/useTamaInput'

const RESP_KEYS = [
  { key: 'tama.selecao.resp0', cls: 'is-0' },
  { key: 'tama.selecao.resp1', cls: 'is-1' },
  { key: 'tama.selecao.resp2', cls: 'is-2' },
  { key: 'tama.selecao.resp3', cls: 'is-3' },
]

export default function Selecao2() {
  const { t } = useLanguage()
  const { pets, adotarPet, removerPet, setScreen, sortearTresPets, toggleQa, qaOpen, creditosOpen } = useTama2Store()

  const handleToggleCriatura = (criaturaId) => {
    const jaTem = pets.find((p) => p.criaturaId === criaturaId)
    if (jaTem) {
      sfx.swipe()
      platform.haptics.impact('light')
      removerPet(jaTem.uid)
    } else if (pets.length < 3) {
      const c = getCriaturaById(criaturaId)
      sfx.sucesso()
      sfx.vozPet(c.slug, 'feliz')
      platform.haptics.impact('medium')
      adotarPet(criaturaId)
    }
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: TAMA2_CRIATURAS.length,
    onSelect: (idx) => {
      const c = TAMA2_CRIATURAS[idx]
      if (c) handleToggleCriatura(c.id)
    },
    onCancel: () => {
      sfx.voltar()
      setScreen(pets.length > 0 ? 'santuario' : 'titulo')
    },
    onToggleQa: toggleQa,
    enabled: !qaOpen && !creditosOpen,
  })

  const resp = RESP_KEYS[pets.length] || RESP_KEYS[3]

  return (
    <div className="t2-selecao">
      <header className="t2-sel-header">
        <div className="t2-sel-title-wrap">
          <span className="t2-badge-v2">{t('tama.brand.badge')}</span>
          <h1>{t('tama.selecao.titulo')}</h1>
          <p className={`t2-resp-pill ${resp.cls}`}>{t(resp.key)}</p>
        </div>

        <div className="t2-sel-actions">
          {gamepadName && <span className="t2-pad-badge">{t('tama.selecao.gamepadAtivo')}</span>}
          <button
            className="t2-btn-ghost"
            onClick={() => {
              sfx.voltar()
              setScreen('titulo')
            }}
          >
            {t('tama.selecao.inicio')}
          </button>
          <button
            className="t2-btn-ghost"
            onClick={() => {
              sfx.itemNovo()
              platform.haptics.impact('medium')
              sortearTresPets()
              const sorteados = useTama2Store.getState().pets
              if (sorteados[0]) sfx.vozPet(getCriaturaById(sorteados[0].criaturaId).slug, 'chamando')
            }}
          >
            {t('tama.selecao.sortear3')}
          </button>
          <button className="t2-btn-icon" onClick={toggleQa} title={t('tama.selecao.opcoesTitle')}>
            ⚙️
          </button>
          {pets.length > 0 && (
            <button
              className="t2-btn-primary"
              onClick={() => {
                sfx.conclusao()
                setScreen('santuario')
              }}
            >
              {t('tama.selecao.irSantuario', { count: pets.length })}
            </button>
          )}
        </div>
      </header>

      <div className="t2-sel-grid">
        {TAMA2_CRIATURAS.map((c, idx) => {
          const adotado = pets.some((p) => p.criaturaId === c.id)
          const bloqueado = !adotado && pets.length >= 3
          const focused = inputMode !== 'pointer' && focusIndex === idx

          return (
            <button
              key={c.id}
              type="button"
              className={`t2-pet-card ${adotado ? 'is-selected' : ''} ${bloqueado ? 'is-full' : ''} ${focused ? 'is-focused' : ''}`}
              style={{ '--pet-color': c.cor }}
              onClick={() => handleToggleCriatura(c.id)}
              disabled={bloqueado}
            >
              <div className="t2-card-top">
                <span className="t2-card-rarity">{t(`tama.raridades.${c.raridadeKey}`)}</span>
                {adotado && <span className="t2-card-check">{t('tama.selecao.noGrupo')}</span>}
              </div>

              <div className="t2-card-sprite">
                <TamaSprite6x criaturaId={c.id} reacao={adotado ? 'brincando' : 'feliz'} size={116} />
              </div>

              <div className="t2-card-info">
                <strong>
                  {c.emoji} {c.nome}
                </strong>
                <span className="t2-card-type">{t(`tama.tipos.${c.tipo}`)}</span>
                <p>{t(`tama.criaturas.${c.id}.tagline`)}</p>
              </div>
            </button>
          )
        })}
      </div>

      {pets.length > 0 && (
        <div className="t2-sel-bottom-cta">
          <button
            className="t2-btn-primary t2-sel-cta-btn"
            onClick={() => {
              sfx.conclusao()
              setScreen('santuario')
            }}
          >
            {t('tama.selecao.irSantuarioBtn', { count: pets.length })}
          </button>
        </div>
      )}

      {(gamepadName || platform.features.showPointerHints) && (
        <footer className="t2-input-hint">
          <span>{t('tama.selecao.dicaMouse')}</span>
          <span>{t('tama.selecao.dicaTeclado')}</span>
          <span>{t('tama.selecao.dicaGamepad')}</span>
        </footer>
      )}
    </div>
  )
}
