import { useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { MERCADO_ITENS, getItemMercado } from '../data/tama2Economy'
import { getCriaturaById } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'

const MERCADO_ARTES = import.meta.glob('../arte/mercado-tama.webp', {
  eager: true,
  import: 'default',
})
const BANNER_MERCADO = Object.values(MERCADO_ARTES)[0] || null

export default function MercadoModal({ open, onClose }) {
  const { t } = useLanguage()
  const [aba, setAba] = useState('comida') // 'comida' | 'cuidado' | 'santuario' | 'mochila'
  const [aviso, setAviso] = useState(null)

  const {
    moedas,
    inventario,
    upgrades,
    pets,
    activeIndex,
    comprarItemMercado,
    usarItemMercado,
  } = useTama2Store()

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

  useEffect(() => {
    if (!aviso) return
    const id = setTimeout(() => setAviso(null), 2600)
    return () => clearTimeout(id)
  }, [aviso])

  if (!open) return null

  const activePet = pets[activeIndex] || pets[0]
  const petNome = activePet?.apelido || (activePet ? getCriaturaById(activePet.criaturaId).nome : '')

  const handleComprar = (item) => {
    const tinha = item.permanente ? (upgrades || []).includes(item.id) : (inventario?.[item.id] || 0) > 0
    const res = comprarItemMercado(item.id)
    if (res.ok) {
      sfx.compra()
      if (item.permanente || !tinha) sfx.itemNovo()
      platform.haptics.notification('success')
      setAviso({ tipo: 'ok', texto: t('tama.mercado.comprouToast', { item: t(`tama.mercado.itens.${item.id}.nome`) }) })
    } else if (res.motivo === 'sem_moedas') {
      sfx.erro()
      platform.haptics.notification('error')
      setAviso({ tipo: 'err', texto: t('tama.mercado.semMoedas') })
    }
  }

  const handleUsar = (itemId) => {
    const item = getItemMercado(itemId)
    const ok = usarItemMercado(itemId)
    if (ok) {
      if (itemId === 'nectar_ancestral' || itemId === 'soneca_dourada') sfx.beber()
      else if (item?.categoria === 'comida') sfx.comer()
      else sfx.banho()
      if (activePet) {
        const c = getCriaturaById(activePet.criaturaId)
        sfx.vozPet(c.slug, item?.categoria === 'comida' ? 'comendo' : 'feliz')
      }
      platform.haptics.impact('medium')
      setAviso({
        tipo: 'ok',
        texto: t('tama.mercado.usouToast', {
          nome: petNome,
          item: t(`tama.mercado.itens.${itemId}.nome`),
        }),
      })
    } else {
      sfx.erro()
    }
  }

  const itensDaAba =
    aba === 'mochila'
      ? Object.entries(inventario || {})
          .filter(([, qty]) => qty > 0)
          .map(([id, qty]) => ({ ...getItemMercado(id), qty }))
          .filter((x) => x.id)
      : MERCADO_ITENS.filter((i) => i.categoria === aba)

  const totalMochila = Object.values(inventario || {}).reduce((acc, q) => acc + (q > 0 ? q : 0), 0)

  return (
    <div className="t2-qa-backdrop" onClick={onClose}>
      <div className="t2-qa-panel t2-market-panel" onClick={(e) => e.stopPropagation()}>
        <div className="t2-qa-header">
          <div>
            <strong>{t('tama.mercado.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.mercado.subtitulo')}</span>
          </div>
          <div className="t2-market-hero-right">
            <span className="t2-pill is-coin">🪙 {moedas}</span>
            <button className="t2-qa-close" onClick={onClose} aria-label={t('tama.opcoes.fecharAria')}>
              ✕
            </button>
          </div>
        </div>

        {BANNER_MERCADO && (
          <div className="t2-market-banner">
            <img src={BANNER_MERCADO} alt="" className="t2-banner-img" decoding="sync" />
          </div>
        )}

        <div className="t2-market-tabs">
          <button className={`t2-opt-tab ${aba === 'comida' ? 'is-on' : ''}`} onClick={() => { sfx.swipe(); setAba('comida') }}>
            {t('tama.mercado.abaComida')}
          </button>
          <button className={`t2-opt-tab ${aba === 'cuidado' ? 'is-on' : ''}`} onClick={() => { sfx.swipe(); setAba('cuidado') }}>
            {t('tama.mercado.abaCuidado')}
          </button>
          <button className={`t2-opt-tab ${aba === 'santuario' ? 'is-on' : ''}`} onClick={() => { sfx.swipe(); setAba('santuario') }}>
            {t('tama.mercado.abaSantuario')}
          </button>
          <button className={`t2-opt-tab ${aba === 'mochila' ? 'is-on' : ''}`} onClick={() => { sfx.swipe(); setAba('mochila') }}>
            {t('tama.mercado.abaMochila')} ({totalMochila})
          </button>
        </div>

        {aviso && (
          <div className={`t2-market-toast ${aviso.tipo === 'err' ? 'is-err' : 'is-ok'}`}>
            {aviso.texto}
          </div>
        )}

        <div className="t2-market-list">
          {itensDaAba.length === 0 ? (
            <p className="t2-market-empty">{t('tama.mercado.mochilaVazia')}</p>
          ) : (
            itensDaAba.map((item) => {
              const possuiUpgrade = item.permanente && (upgrades || []).includes(item.id)
              const qty = inventario?.[item.id] || 0
              return (
                <div key={item.id} className={`t2-market-card ${possuiUpgrade ? 'is-owned' : ''}`}>
                  <div className="t2-market-icon">{item.emoji}</div>
                  <div className="t2-market-info">
                    <strong>{t(`tama.mercado.itens.${item.id}.nome`)}</strong>
                    <p>{t(`tama.mercado.itens.${item.id}.desc`)}</p>
                    {!item.permanente && qty > 0 && (
                      <span className="t2-market-qty">{t('tama.mercado.naMochila', { qty })}</span>
                    )}
                  </div>
                  <div className="t2-market-cta">
                    {aba === 'mochila' ? (
                      <button
                        type="button"
                        className="t2-btn-primary t2-btn-sm"
                        onClick={() => handleUsar(item.id)}
                        disabled={!activePet}
                      >
                        {t('tama.mercado.usar', { nome: petNome })}
                      </button>
                    ) : possuiUpgrade ? (
                      <span className="t2-owned-badge">{t('tama.mercado.adquirido')}</span>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="t2-btn-primary t2-btn-sm"
                          onClick={() => handleComprar(item)}
                          disabled={moedas < item.preco}
                        >
                          {t('tama.mercado.comprar', { preco: item.preco })}
                        </button>
                        {!item.permanente && qty > 0 && activePet && (
                          <button
                            type="button"
                            className="t2-btn-ghost t2-btn-sm"
                            onClick={() => handleUsar(item.id)}
                          >
                            {t('tama.mercado.usar', { nome: petNome })}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
