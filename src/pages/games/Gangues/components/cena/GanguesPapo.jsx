import { useMemo, useState } from 'react'
import { useLanguage } from '../../../../../context/LanguageContext'
import { useGanguesStore } from '../../store/useGanguesStore'
import { sfx } from '../../../../../lib/sfx'
import { getGanguesItem } from '../../data/ganguesItens.js'
import { getGanguesEquip } from '../../data/ganguesEquip.js'
import { getGanguesNpcPortrait } from '../../data/ganguesNpcPortraits.js'
import GanguesDialogoEncontro from './GanguesDialogoEncontro'

/* Encontro PAPO — conversa com um local da quebrada: escolhas que revelam
   ponto, custam grana ou partem pra treta. Aqui mora a lógica; o cartão é o
   GanguesDialogoEncontro. */
export default function GanguesPapo({ poi, onResolve, onClose }) {
  const { t } = useLanguage()
  const grana = useGanguesStore(s => s.grana)
  const inventario = useGanguesStore(s => s.inventario)
  const temItens = (mapa) => Object.entries(mapa || {}).every(([id, q]) => (inventario[id] || 0) >= q)
  // `precisaResolvido`: a escolha só aparece depois de um ponto (o elevador da
  // Vila só para em andar já liberado). Ids de POI são únicos entre as cenas.
  const cenaProgresso = useGanguesStore(s => s.cenaProgresso)
  const resolvido = id => Object.values(cenaProgresso || {}).some(p => p?.resolvidos?.[id])
  const [resultado, setResultado] = useState(null)

  const base = poi.i18n
  const nome = t(`${base}.nome`)
  const retrato = getGanguesNpcPortrait(poi.npcSlug)
  const sub = t(`${base}.sub`)
  // O Turco (Feira) SABE quem deve ao agiota — fala própria pra devedor.
  const devendo = useGanguesStore(s => (s.storyProgress.__birosca?.divida || 0) > 0)
  const chaveFala = poi.falaDevedor && devendo ? 'fala_devedor' : 'fala'
  const falas = useMemo(() => {
    const raw = t(`${base}.${chaveFala}`)
    if (!Array.isArray(raw)) return [raw]
    // `falasSorteadas` (o velho da Baixada): cada conversa sorteia uma linha.
    return poi.falasSorteadas ? [raw[Math.floor(Math.random() * raw.length)]] : raw
  }, [t, base, chaveFala, poi.falasSorteadas])

  const passa = (escolha) => {
    if (escolha.viraTreta) { onResolve({ viraTreta: escolha.viraTreta, revela: escolha.revela }); return }
    onResolve({ ok: true, revela: escolha.revela, recompensa: escolha.recompensa, custoGrana: escolha.custoGrana, informante: escolha.informante, precisaItens: escolha.precisaItens, daEquip: escolha.daEquip, elevador: escolha.elevador })
  }

  const escolher = (escolha) => {
    if (escolha.custoGrana && grana < escolha.custoGrana) { sfx.cancel(); return }
    if (escolha.precisaItens && !temItens(escolha.precisaItens)) { sfx.cancel(); return }
    // `exigeItem`: precisa TER o item (a chave do elevador), sem gastar.
    if (escolha.exigeItem && !(inventario[escolha.exigeItem] > 0)) { sfx.cancel(); return }
    sfx.select()
    // Escolheu brigar: a luta abre direto, sem tela de resultado no meio.
    if (escolha.viraTreta) { passa(escolha); return }
    const raw = t(`${base}.escolhas.${escolha.id}.resultado`)
    const temTexto = raw && raw !== `${base}.escolhas.${escolha.id}.resultado`
    if (temTexto) {
      setResultado({ texto: Array.isArray(raw) ? raw[Math.floor(Math.random() * raw.length)] : raw, escolha })
      return
    }
    passa(escolha)
  }

  if (resultado) {
    return (
      <GanguesDialogoEncontro
        retrato={retrato}
        nome={nome}
        tag={t('games.gangues.cena.tipo.papo')}
        sub={sub}
        falas={[resultado.texto]}
        escolhas={[{ id: 'fechar', label: t('games.gangues.cena.fechar'), variante: 'go', onClick: () => passa(resultado.escolha) }]}
        onClose={onClose}
        fecharLabel={t('games.gangues.cena.fechar')}
      />
    )
  }

  const escolhas = (poi.escolhas || []).filter(escolha => !escolha.precisaResolvido || resolvido(escolha.precisaResolvido)).map(escolha => {
    const semGrana = escolha.custoGrana && grana < escolha.custoGrana
    const semItens = (escolha.precisaItens && !temItens(escolha.precisaItens)) || (escolha.exigeItem && !(inventario[escolha.exigeItem] > 0))
    const custoItens = escolha.precisaItens
      ? Object.entries(escolha.precisaItens).map(([id, q]) => `${getGanguesItem(id)?.icone || '▪'}×${q}`).join(' ')
      : null
    const ganhaEquip = (escolha.daEquip || []).map(id => getGanguesEquip(id)?.icone).filter(Boolean).join(' ')
    const extra = escolha.custoGrana ? `−${escolha.custoGrana}` : custoItens || (ganhaEquip ? `→ ${ganhaEquip}` : null) || (escolha.exigeItem ? getGanguesItem(escolha.exigeItem)?.icone : null)
    return {
      id: escolha.id,
      label: t(`${base}.escolhas.${escolha.id}.label`),
      extra,
      variante: escolha.viraTreta ? 'treta' : undefined,
      disabled: semGrana || semItens,
      onClick: () => escolher(escolha),
    }
  })

  return (
    <GanguesDialogoEncontro
      retrato={retrato}
      nome={nome}
      tag={t('games.gangues.cena.tipo.papo')}
      sub={sub}
      falas={falas}
      escolhas={escolhas}
      onClose={onClose}
      fecharLabel={t('games.gangues.cena.fechar')}
    />
  )
}
