import { useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import {
  LIMITE_ESTOQUE_MERCADO,
  MERCADO_ACOES,
  MERCADO_ITENS,
  getItemMercado,
  nivelMercado,
  podeUsarItemMercado,
  precoItemMercado,
} from '../data/tama2Economy'
import { getCriaturaById } from '../data/tama2Catalog'
import { tamaAsset, tamaAssetExiste } from '../engine/tamaAssets'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import bannerMercado from '../arte/mercado-tama.webp'

const ABAS = [...Object.keys(MERCADO_ACOES), 'santuario', 'mochila']
const BARRAS = ['fome', 'higiene', 'diversao', 'energia']
const MOTIVOS_COMPRA = {
  sem_moedas: 'tama.mercado.semMoedas',
  estoque_cheio: 'tama.economia.estoque',
  ja_possui: 'tama.mercado.adquirido',
}

function itemIcone(item) {
  const original = `Icones/${item.id}`
  if (tamaAssetExiste(original)) return tamaAsset(original)
  return tamaAsset(`Icones/acao-${MERCADO_ACOES[item.categoria] || 'mercado'}`)
}

function descreverItem(item, t, numero) {
  if (item.permanente) return t(`tama.mercado.itens.${item.id}.desc`)
  const detalhes = BARRAS.filter((barra) => item.efeitos[barra]).map(
    (barra) => `${numero.format(item.efeitos[barra])} ${t(`tama.stats.${barra}`)}`,
  )
  if (item.passeioMin) detalhes.push(`${item.passeioMin}–${item.passeioMax} min`)
  detalhes.push(`${numero.format(item.efeitos.xp)} XP`)
  return detalhes.join(' · ')
}

export default function MercadoModal({ open, onClose, onAtividade, categoriaInicial = 'comida' }) {
  const { t, locale } = useLanguage()
  const [aba, setAba] = useState(categoriaInicial)
  const [aviso, setAviso] = useState(null)
  const moedas = useTama2Store((s) => s.moedas)
  const inventario = useTama2Store((s) => s.inventario)
  const upgrades = useTama2Store((s) => s.upgrades)
  const pets = useTama2Store((s) => s.pets)
  const activeIndex = useTama2Store((s) => s.activeIndex)
  const comprarItemMercado = useTama2Store((s) => s.comprarItemMercado)
  const usarItemMercado = useTama2Store((s) => s.usarItemMercado)

  useEffect(() => {
    if (!open) return
    setAba(categoriaInicial)
    setAviso(null)
    sfx.abrirPainel()
  }, [open, categoriaInicial])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        sfx.fecharPainel()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!aviso) return undefined
    const id = setTimeout(() => setAviso(null), 2600)
    return () => clearTimeout(id)
  }, [aviso])

  if (!open) return null

  const activePet = pets[activeIndex] || pets[0]
  const criatura = activePet ? getCriaturaById(activePet.criaturaId) : null
  const petNome = activePet?.apelido || criatura?.nome || ''
  const nivel = nivelMercado(pets)
  const numero = new Intl.NumberFormat(locale, { signDisplay: 'always' })

  function falhou(chave, vars) {
    sfx.erro()
    platform.haptics.notification('error')
    setAviso({ tipo: 'err', texto: t(chave, vars) })
  }

  function handleComprar(item) {
    const res = comprarItemMercado(item.id)
    if (!res.ok) {
      const chave = MOTIVOS_COMPRA[res.motivo] || (res.motivo === 'bloqueado' ? 'tama.economia.nivel' : 'tama.economia.indisponivel')
      falhou(chave, { n: item.nivel })
      return
    }
    sfx.compra()
    if (item.permanente || !inventario[item.id]) sfx.itemNovo()
    platform.haptics.notification('success')
    setAviso({
      tipo: 'ok',
      texto: t('tama.mercado.comprouToast', { item: t(`tama.mercado.itens.${item.id}.nome`) }),
    })
  }

  function handleUsar(item) {
    if (!podeUsarItemMercado(item, activePet)) {
      falhou('tama.economia.indisponivel')
      return
    }
    if (onAtividade && item.id !== 'soneca_dourada') {
      if (onAtividade(item)) onClose()
      else falhou('tama.economia.indisponivel')
      return
    }
    if (!usarItemMercado(item.id)) {
      falhou('tama.economia.indisponivel')
      return
    }
    if (item.id === 'nectar_ancestral' || item.id === 'soneca_dourada') sfx.beber()
    else if (item.categoria === 'comida') sfx.comer()
    else if (item.categoria === 'banho') sfx.banho()
    else sfx.confirmar()
    if (criatura) sfx.vozPet(criatura.slug, item.categoria === 'comida' ? 'comendo' : 'feliz')
    platform.haptics.impact('medium')
    setAviso({
      tipo: 'ok',
      texto: t('tama.mercado.usouToast', { nome: petNome, item: t(`tama.mercado.itens.${item.id}.nome`) }),
    })
  }

  const itensMochila = Object.keys(inventario)
    .filter((id) => inventario[id] > 0)
    .map(getItemMercado)
    .filter((item) => item && !item.permanente && item.preco > 0)
  const mochila = aba === 'mochila'
  const itensDaAba = mochila ? itensMochila : MERCADO_ITENS.filter((item) => item.categoria === aba)

  return (
    <div className="t2-qa-backdrop" onClick={onClose}>
      <div
        className="t2-qa-panel t2-market-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="t2-market-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="t2-qa-header">
          <div>
            <strong id="t2-market-title">{t('tama.mercado.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.mercado.subtitulo')}</span>
          </div>
          <div className="t2-market-hero-right">
            <span className="t2-pill is-coin">
              <img src={tamaAsset('Icones/st-moeda')} alt="" width="18" height="18" /> {moedas}
            </span>
            <button type="button" className="t2-qa-close" onClick={onClose} aria-label={t('tama.opcoes.fecharAria')}>
              ✕
            </button>
          </div>
        </div>

        <div className="t2-market-banner">
          <img src={bannerMercado} alt="" className="t2-banner-img" decoding="async" />
        </div>

        <div className="t2-market-tabs">
          {ABAS.map((id) => (
            <button
              key={id}
              type="button"
              className={`t2-opt-tab ${aba === id ? 'is-on' : ''}`}
              aria-pressed={aba === id}
              onClick={() => { sfx.swipe(); setAba(id); setAviso(null) }}
            >
              {t(`tama.economia.abas.${id}`)}
              {id === 'mochila' && ` (${itensMochila.length})`}
            </button>
          ))}
        </div>

        {aviso && (
          <div role="status" className={`t2-market-toast is-${aviso.tipo}`}>
            {aviso.texto}
          </div>
        )}

        <div className="t2-market-list">
          {itensDaAba.length === 0 ? (
            <p className="t2-market-empty">{t('tama.mercado.mochilaVazia')}</p>
          ) : itensDaAba.map((item) => {
            const possuiUpgrade = item.permanente && upgrades.includes(item.id)
            const bloqueado = !mochila && !possuiUpgrade && nivel < item.nivel
            const qty = inventario[item.id] || 0
            const preco = precoItemMercado(item, upgrades)
            const estoqueCheio = !item.permanente && qty + item.pacote > LIMITE_ESTOQUE_MERCADO
            const podeUsar = !item.permanente && (preco === 0 || qty > 0)
            const indisponivel = !podeUsarItemMercado(item, activePet)
            return (
              <div key={item.id} className={`t2-market-card ${possuiUpgrade ? 'is-owned' : ''} ${bloqueado ? 'is-locked' : ''}`}>
                <img className="t2-market-icon" src={itemIcone(item)} alt="" width="44" height="44" loading="lazy" />
                <div className="t2-market-info">
                  <strong>{t(`tama.mercado.itens.${item.id}.nome`)}</strong>
                  <p>{descreverItem(item, t, numero)}</p>
                  {preco === 0 && <span className="t2-market-qty">{t('tama.economia.gratis')}</span>}
                  {!mochila && item.pacote > 1 && <p>{t('tama.economia.pacote', { n: item.pacote })}</p>}
                  {!item.permanente && qty > 0 && (
                    <span className="t2-market-qty">{t('tama.mercado.naMochila', { qty })}</span>
                  )}
                </div>
                <div className="t2-market-cta">
                  {possuiUpgrade && <span className="t2-owned-badge">{t('tama.mercado.adquirido')}</span>}
                  {bloqueado && <span className="t2-market-requisito">{t('tama.economia.nivel', { n: item.nivel })}</span>}
                  {!mochila && !possuiUpgrade && !bloqueado && preco > 0 && (
                    <button
                      type="button"
                      className="t2-btn-primary t2-btn-sm"
                      onClick={() => handleComprar(item)}
                      disabled={moedas < preco || estoqueCheio}
                    >
                      {estoqueCheio ? t('tama.economia.estoque') : t('tama.mercado.comprar', { preco })}
                    </button>
                  )}
                  {podeUsar && (
                    <button
                      type="button"
                      className={`t2-btn-${mochila || preco === 0 ? 'primary' : 'ghost'} t2-btn-sm`}
                      onClick={() => handleUsar(item)}
                      disabled={indisponivel}
                    >
                      {t('tama.mercado.usar', { nome: petNome })}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
