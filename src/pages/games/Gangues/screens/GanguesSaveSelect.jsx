import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { lerConvidado, migrarConvidado } from '../store/ganguesConvidado.js'
import { trackEvent } from '../../../../lib/analytics'
import { temCena } from '../data/cenas/cenaHelpers.js'
import { GANGUES_TERRITORIOS } from '../data/ganguesTerritorios.js'
import { contarTerritoriosDominados, getGanguesSaveSlotLimit, GANGUES_SAVE_SLOTS_BETA_LIBERADO } from '../data/ganguesLoadout.js'
import { sfx } from '../../../../lib/sfx'
import GanguesIcone from '../components/GanguesIcone'
import logoPt from '../assets/logos/logo-pt.png'
import logoEn from '../assets/logos/logo-en.png'
import logoEs from '../assets/logos/logo-es.png'
import somImpacto from '../assets/sons/saves-impact.mp3'
import somTijolo from '../assets/sons/saves-tijolo.mp3'
import iconeGangue from '../assets/ui/icone-gangue.webp'
import iconeMapa from '../assets/ui/icone-mapa.webp'
import iconeSair from '../assets/ui/icone-sair.webp'
import '../styles/tela-kit.css'
import './GanguesSaveSelect.css'

/* ══════════════════════════════════════════════════════════════
   SUAS GANGUES — primeira tela de uma conta logada (antes do lobby). Uma
   conta pode ter várias gangues (saves), cada uma com nome, elenco e
   progresso próprios; também é daqui que se apaga uma gangue.

   Entrada com impacto, 100% no CSS (as constantes abaixo espelham os
   keyframes de GanguesSaveSelect.css — mudar um lado sem o outro
   desincroniza):
     t=0-1020ms → tijolos caem e se encaixam, com batidas de som (TIJOLO_KNOCK_MS)
     t=1400ms   → a logo bate: flash + tremor + estilhaços + som de impacto
     depois     → painel de chapa (kit) com a lista de gangues

   Layout no kit novo (styles/kit.css): fundo da tela de título, logo no
   alto, painel `.gk-painel` com as gangues e os botões `.gk-botao` de
   ação na metade de baixo.
   ══════════════════════════════════════════════════════════════ */

const LOGOS = { pt: logoPt, en: logoEn, es: logoEs }
// Retimado (pedido do Isaias, 14/09/2026, ajuste fino: "mais tijolo caindo
// no começo e pra durar mais tempo essa animação") — precisa bater com a
// duração da animação da logo em GanguesSaveSelect.css (gang-saves-queda)
// e os animation-delay do flash/tremor/estilhaços, todos == IMPACT_MS.
const IMPACT_MS = 1400
// Cada "tu" da parede se montando — som de verdade (não sintetizado),
// agendado pra bater perto do instante em que cada leva de tijolos pousa
// (ver --pouso/animation-delay em GanguesSaveSelect.css). Não é 1 som por
// tijolo (com ~18 peças ficaria uma zoeira só) — uma cadência de batidas
// representando a parede sendo erguida.
const TIJOLO_KNOCK_MS = [60, 220, 380, 540, 700, 860, 1020]

function formatarData(iso) {
  if (!iso) return ''
  try { return new Date(iso).toLocaleDateString() } catch { return '' }
}

// Em que bairro o save abre: o último em que o jogador esteve
// (storyProgress.__ultimoTerritorio); save antigo sem essa marca → o bairro
// mais adiantado em que a tropa já pisou (tem progresso de cena); nenhum → Pista.
export function territorioParaAbrir(estado) {
  const ultimo = estado.storyProgress?.__ultimoTerritorio
  if (ultimo && temCena(ultimo)) return ultimo
  const pisados = GANGUES_TERRITORIOS.filter(terr => temCena(terr.id) && estado.cenaProgresso?.[terr.id])
  return pisados[pisados.length - 1]?.id || 'pista'
}

export default function GanguesSaveSelect({ onNavigate }) {
  const { t, locale } = useLanguage()
  const { user, perfil } = useAuth()
  const store = useGanguesStore()
  // Opções (som, Rádio Nina, controles) — tecla O abre.
  const [loading, setLoading] = useState(true)
  const [abrindo, setAbrindo] = useState(null)
  const [excluindo, setExcluindo] = useState(null)

  const limite = getGanguesSaveSlotLimit(perfil?.tier)
  const saves = store.saves
  // Save sem gang_name = gangue nunca batizada de verdade (o jogador saiu
  // no meio da tela de nome) — não conta como gangue de verdade pro
  // jogador nem pro limite de vagas; fica invisível na lista até ganhar
  // um nome (ver `criar()`, que reaproveita esse registro em vez de criar
  // outro toda vez que o jogador tenta de novo).
  const savesNomeados = saves.filter(save => save.gang_name)

  useEffect(() => {
    if (!user) return
    let vivo = true
    ;(async () => {
      const lista = await store.listSaves(user.id)
      // Jogou sem conta e acabou de entrar: a gangue dele vira save e o jogo
      // continua de onde parou (só se a conta tiver vaga).
      if (lerConvidado() && lista.filter(s => s.gang_name).length < limite) {
        const fantasma = lista.find(s => !s.gang_name)
        const id = await migrarConvidado(user.id, fantasma?.id)
        // Só a montagem que continua viva abre o save (as duas recebem o mesmo id).
        if (id && vivo) {
          trackEvent('gangues_convidado_migrado', { game_id: 'gangues' })
          await store.listSaves(user.id)
          setLoading(false)
          abrir(id)
          return
        }
      }
      if (vivo) setLoading(false)
    })()
    return () => { vivo = false }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Som de impacto — toca no momento exato em que a logo "bate" na parede
  // (IMPACT_MS, sincronizado com o flash/tremor/estilhaços no CSS), não no
  // instante de montar o componente. Respeita o mute global do jogo
  // (sfx.enabled), mas é um arquivo de áudio de verdade, não os bips
  // sintetizados do resto do sfx.js — o Isaias pediu especificamente por isso.
  useEffect(() => {
    if (!sfx.enabled) return
    const timer = setTimeout(() => {
      const audio = new Audio(somImpacto)
      audio.volume = 0.55 * sfx.volume
      audio.play().catch(() => {})
    }, IMPACT_MS)
    return () => clearTimeout(timer)
  }, [])

  // "Tu-tu-tu" da parede se montando — pedido do Isaias: "esse tijolo tem
  // que ter som quando ele caindo". `playbackRate`/volume levemente
  // variados por batida pra não soar como o mesmo som robótico repetido.
  useEffect(() => {
    if (!sfx.enabled) return
    const timers = TIJOLO_KNOCK_MS.map((ms, i) => setTimeout(() => {
      const audio = new Audio(somTijolo)
      audio.volume = 0.32 * sfx.volume
      audio.playbackRate = 0.92 + (i % 3) * 0.09
      audio.play().catch(() => {})
    }, ms))
    return () => timers.forEach(clearTimeout)
  }, [])

  const abrir = async (saveId) => {
    if (abrindo) return
    sfx.select?.()
    setAbrindo(saveId)
    await store.selecionarSave(saveId)
    // Save com gangue montada = jogo em progresso → SEMPRE direto pra dentro
    // do território, nunca pro mapa (Isaias, 28/09/2026: "não quero mais
    // escolher o mapa, porque eu estou num jogo em progresso"). Cai no ponto
    // da última briga, ou na birosca se a tropa caiu. Trocar de bairro é pelo
    // Voltar da cena, que leva pro mapa. Save vazio cai no lobby (onboarding).
    const estado = useGanguesStore.getState()
    if (estado.roster.length < 2) { onNavigate('lobby'); return }
    estado.setStoryTarget({ territorioId: territorioParaAbrir(estado) })
    onNavigate('territorio')
  }

  const criar = async () => {
    if (abrindo || savesNomeados.length >= limite) return
    sfx.click()
    setAbrindo('novo')
    // Já existe um save criado mas nunca batizado (o jogador abriu "fundar
    // nova gangue" antes e saiu/recarregou no meio do nome) — reaproveita
    // em vez de criar outro registro no Supabase. Sem isso, cada tentativa
    // abandonada de fundar deixava uma "Gangue Sem Nome" fantasma pra
    // sempre, ocupando vaga sem o jogador nunca ter fundado de verdade
    // (pedido do Isaias, 14/09/2026: "enquanto o cara não fundou a gangue
    // oficialmente, não é pra aparecer uma gangue sem nome").
    const fantasma = saves.find(save => !save.gang_name)
    const id = fantasma ? fantasma.id : await store.criarNovoSave(user.id)
    if (!id) { setAbrindo(null); return }
    await store.selecionarSave(id)
    onNavigate('lobby')
  }

  const excluir = async (event, save) => {
    event.stopPropagation()
    const nome = save.gang_name || t('games.gangues.saves.sem_nome')
    if (!window.confirm(t('games.gangues.saves.excluir_confirm', { nome }))) return
    setExcluindo(save.id)
    await store.excluirSaveById(save.id, user.id)
    setExcluindo(null)
  }

  const podeCriar = savesNomeados.length < limite
  const s = (base) => base / 1000 + IMPACT_MS / 1000

  // A hero (logo + entrada de impacto) SEMPRE monta na hora, mesmo antes da
  // lista de saves voltar do Supabase — senão a "porrada" de entrada só
  // tocaria depois do round-trip de rede, tarde demais pra sentir o
  // impacto. Só o CORPO (cards/CTA) espera o carregamento de verdade.
  return (
    <main className="gang-tela gang-saves">
      <span className="gang-saves__flash" aria-hidden="true" />
      <span className="gang-saves__tijolos" aria-hidden="true">
        <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
      </span>
      <span className="gang-saves__estilhacos" aria-hidden="true">
        <i /><i /><i /><i /><i /><i /><i /><i />
      </span>

      <section className="gang-saves__hero gang-saves__hero--treme">
        <img className="gang-saves__logo gang-saves__logo--porrada" src={LOGOS[locale] || logoPt} alt="LDI Gangues" />
      </section>

      {/* Painel de chapa do kit: título + lista (ou vazio) + vagas. A ação
          principal (fundar) e o Sair ficam embaixo, no alcance do polegar. */}
      <motion.section className="gk-painel gang-saves__painel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: s(80), duration: .35 }}>
        <header className="gang-saves__topo">
          <h1><GanguesIcone arte={iconeGangue} emoji="👊" />{t('games.gangues.saves.titulo')}</h1>
          <p>{t('games.gangues.saves.subtitulo')}</p>
        </header>
        {loading ? (
          <p className="gang-saves__aviso">{t('games.gangues.saves.carregando')}</p>
        ) : savesNomeados.length === 0 ? (
          <p className="gang-saves__aviso">{t('games.gangues.saves.sem_saves')}</p>
        ) : (
          <ul className="gang-saves__lista">
            <AnimatePresence>
              {savesNomeados.map((save, index) => {
                const dominados = contarTerritoriosDominados(save.story_progress)
                return (
                  <motion.li
                    key={save.id} className="gang-saves__item"
                    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .94 }}
                    transition={{ delay: s(150) + index * 0.08, type: 'spring', stiffness: 230, damping: 22 }}
                  >
                    <button className="gk-botao gang-saves__card" data-nav-inicio={index === 0 ? "" : undefined} disabled={Boolean(abrindo)} onClick={() => abrir(save.id)}>
                      <span className="gang-saves__card-index">{t('games.gangues.saves.slot', { n: index + 1 })}</span>
                      <strong className="gang-saves__card-nome">{save.gang_name || t('games.gangues.saves.sem_nome')}</strong>
                      <span className="gang-saves__card-meta">
                        <span><GanguesIcone arte={iconeMapa} emoji="🗺" />{t('games.gangues.saves.territorios', { n: dominados })}</span>
                        <span>{formatarData(save.atualizada_em)}</span>
                      </span>
                      <span className="gang-saves__card-cta">{abrindo === save.id ? t('games.gangues.carregando') : t('games.gangues.saves.abrir')} <b aria-hidden="true">›</b></span>
                    </button>
                    <button
                      className="gk-botao gang-saves__card-delete" disabled={Boolean(abrindo)} onClick={(event) => excluir(event, save)}
                      aria-label={t('games.gangues.saves.excluir')}
                    >
                      {excluindo === save.id ? '…' : '🗑'}
                    </button>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
        {!loading && (
          <p className="gang-saves__vagas">
            {t('games.gangues.saves.vagas', { usadas: savesNomeados.length, total: limite })}
            {GANGUES_SAVE_SLOTS_BETA_LIBERADO && <small>{t('games.gangues.saves.beta_liberado')}</small>}
          </p>
        )}
      </motion.section>

      {/* `gang-saves__spray--primary` no estado vazio: é o seletor que o bot
          de QA (docs/Games/Gangues/BOT_QA_PISTA.md) usa pra fundar. */}
      <footer className="gang-saves__acoes">
        {!loading && (podeCriar ? (
          <button
            className={`gk-botao is-principal gang-saves__nova${savesNomeados.length === 0 ? ' gang-saves__spray--primary' : ''}`}
            disabled={Boolean(abrindo)} onClick={criar}
          >
            {abrindo === 'novo' ? t('games.gangues.carregando') : t('games.gangues.saves.nova_gangue')}
          </button>
        ) : (
          <p className="gang-saves__limite">{t('games.gangues.saves.limite_atingido', { n: limite })}</p>
        ))}
        <button className="gk-botao gang-saves__sair" onClick={() => onNavigate('titulo')}>
          <GanguesIcone arte={iconeSair} emoji="←" />{t('games.gangues.sair_do_jogo')}
        </button>
      </footer>
    </main>
  )
}
