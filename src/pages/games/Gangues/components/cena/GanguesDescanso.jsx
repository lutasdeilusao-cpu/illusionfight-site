import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../../context/LanguageContext'
import { useGanguesStore } from '../../store/useGanguesStore'
import { sfx } from '../../../../../lib/sfx'
import { getGanguesNpcPortrait } from '../../data/ganguesNpcPortraits.js'
import { getGanguesPortraitByTemplateId } from '../../data/ganguesPortraits.js'
import GanguesRetratoImg from '../GanguesRetratoImg'
import GanguesDialogoEncontro from './GanguesDialogoEncontro'
import { GanguesDescansoTutorial } from './GanguesDescansoTutorial'
import './GanguesDescanso.css'
import '../../styles/cena/rua.css'

/* Encontro DESCANSO — a birosca. Restaura o PV/PM de TODA a tropa gastando
   grana e mostra quanto cada personagem recuperou. Repetível.

   REDESIGN (pedido do Isaias, 20/09/2026, print do card antigo — só texto
   cru, sem cara nenhuma: "colocar o rosto do nego velho ali em cima...
   colocar a cabeça de quem tá sendo recuperado, quanto tá sendo recuperado
   ... uma animaçãozinha de descanso antes de apresentar o resultado, que a
   maioria dos rpgs tem"). Migrado pro MESMO componente reutilizável do
   "papo" (GanguesDialogoEncontro — retrato circular + balão + botões,
   linguagem visual única da cena) em vez do card cru `.gang-cena-enc--*`
   de antes — o dono da birosca (npcSlug 'nego_veio', ver pois.js) fica
   ancorado no topo em TODA fase do fluxo (oferta → animando → resultado),
   nunca remonta.

   AGIOTAGEM MUDOU DE DONO (Isaias, 21/09/2026: "vamos criar um pin
   dedicado ao agiota... personagem novo") — o Nato da birosca voltou a
   ser SÓ cura (descansar/reviver caído), sem nenhuma dívida, empréstimo,
   fiado, socorro ou Clube da Luta. Tudo isso agora mora no pino `agiota`
   (POI novo, tipo `agiota`) e no componente `GanguesAgiota.jsx` — ver lá
   pro sistema de agiotagem completo.

   OFERTA DO CORRE (mergeado aqui em 20/09/2026 — pedido do Isaias, achou o
   pino "A birosca do Seu Nato" redundante com este, mesma cara duas vezes
   no mapa: "não precisa, a missão do Nego Véio pode aparecer ali no
   descanso"): existia um POI `birosca` À PARTE (papo) só pra oferecer o
   corre e revelar beco_2 — removido. `poi.oferta.flagId` ('nato_oferta')
   chega revelado (não resolvido) quando `beco` é vencido; enquanto isso
   for verdade, ESTA tela abre primeiro com o convite do Nato (reaproveita
   o texto/escolhas que já existiam em i18n `cena.pista.birosca`), antes do
   descanso normal — decidir (aceitar ou não) marca a oferta resolvida e
   segue pro resto do fluxo. */
export default function GanguesDescanso({ poi, cena, onClose }) {
  const { t } = useLanguage()
  const store = useGanguesStore()
  const [res, setRes] = useState(null)         // resultado do descanso à vista
  const [animando, setAnimando] = useState(null) // { proximo: () => void } — tela de "descansando..."
  const [ofertaResultado, setOfertaResultado] = useState(null) // fala de resposta do Nato, depois de decidir
  const [ofertaDecidida, setOfertaDecidida] = useState(false) // decidiu NESTA sessão do modal — segue pro descanso normal
  const timerRef = useRef(null)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const custo = poi.custoGrana || 10
  // Recuperar com o caído (revive) custa 3× e leva mais tempo de animação —
  // pedido do Isaias, 21/09/2026: "recuperar quem não caiu custa 10... com o
  // caído dá mais trabalho, custa 30, pra equilibrar os preços".
  const custoCaidos = custo * 3
  // Descanso completo (vida, caídos e status) — o único que tira status.
  const custoCompleto = custo * 5
  const semGrana = store.grana < custo
  const semGranaCaidos = store.grana < custoCaidos
  const info = store.descansoInfo()

  const retrato = getGanguesNpcPortrait(poi.npcSlug)
  const nome = t(`${poi.i18n}.nome`)
  const sub = t(`${poi.i18n}.sub`)
  const retratoMembro = id => getGanguesPortraitByTemplateId(store.roster.find(m => m.id === id)?.character_template_id)

  // "Uma animaçãozinha de descanso antes de apresentar o resultado" — só
  // roda quando a tropa DE VERDADE descansou/foi curada. Reduced motion
  // encurta bastante em vez de sumir de vez (mesmo critério da vinheta de
  // abertura, ver AGENTS.md).
  const comAnimacao = (proximo, demorado = false) => {
    sfx.reward?.()
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    setAnimando(true)
    const base = reduzido ? 350 : 1400
    timerRef.current = setTimeout(() => { setAnimando(false); proximo() }, demorado ? Math.round(base * 1.6) : base)
  }

  // `incluirCaidos` = a opção cara, que também revive quem tá com PV zerado
  // (ver descansarTropa em ganguesBiroscaSlice.js) — animação mais longa.
  const descansar = (incluirCaidos = false, completo = false) => {
    const r = store.descansarTropa(completo ? custoCompleto : incluirCaidos ? custoCaidos : custo, incluirCaidos, completo)
    if (!r.ok) { setRes(r); sfx.cancel(); return }
    comAnimacao(() => setRes(r), incluirCaidos)
  }

  // Fiado por FAVOR (Pensão da Dona Regina, Feira — `poi.fiadoFavor`): sem
  // grana pra recuperação, ela cura geral e a gangue fica devendo 1 favor.
  const fiarFavor = () => {
    const r = store.fiarPorFavor()
    if (!r.ok) { setRes(r); sfx.cancel(); return }
    comAnimacao(() => setRes({ ok: true, detalhe: r.detalhe, favor: true }), true)
  }

  const listaCura = (detalhe) => (
    <ul className="rua-lista gds-lista">
      {detalhe.map(d => (
        <li key={d.id} className="rua-poco rua-linha">
          <span className="gds-lista-avatar">
            <GanguesRetratoImg src={retratoMembro(d.id)} alt="" fallback={<b aria-hidden="true">{(d.nome || '?')[0]}</b>} />
          </span>
          <strong className="gds-lista-nome">{d.nome}</strong>
          <span className="gds-lista-ganho">
            {d.pv > 0 && <em className="is-pv">+{d.pv} PV</em>}
            {d.pm > 0 && <em className="is-pm">+{d.pm} PM</em>}
          </span>
        </li>
      ))}
    </ul>
  )

  const fecharLabel = t('games.gangues.cena.fechar')

  // ── Oferta pendente do Nato (corre do pacote) — abre ANTES de tudo, uma
  // vez só, até o jogador decidir. `cena` pode faltar num uso isolado
  // (defensivo, nunca deveria faltar no fluxo real).
  // `ofertaAoAbrir` é capturado UMA VEZ na montagem (useState preguiçoso) —
  // decidir a oferta chama `marcarPoiResolvido`, que já reflete no store
  // reativo `prog` no mesmo clique; sem congelar o valor inicial, a tela de
  // "resultado" (resposta do Nato) nunca chegava a aparecer, porque a
  // condição virava falsa antes do próximo render mostrar `ofertaResultado`.
  const prog = cena ? store.cenaProgresso[cena.id] : null
  // `poi.oferta` = { flagId, i18n, revelaSeAceitar } — o NPC que faz a
  // oferta, os textos dela e o que aceitar revela (dado do POI, não chumbado).
  const oferta = poi.oferta || null
  const [ofertaAoAbrir] = useState(() => Boolean(oferta) && Boolean(prog?.revelados?.[oferta.flagId]) && !prog?.resolvidos?.[oferta.flagId])
  const decidirOferta = (aceitou) => {
    sfx.select?.()
    store.marcarPoiResolvido(cena.id, oferta.flagId, aceitou ? (oferta.revelaSeAceitar || []) : [])
    setOfertaResultado(t(`${oferta.i18n}.escolhas.${aceitou ? 'aceita_corre' : 'so_papo'}.resultado`))
  }
  if (ofertaAoAbrir && !ofertaDecidida) {
    const nomeOferta = t(`${oferta.i18n}.nome`)
    const subOferta = t(`${oferta.i18n}.sub`)
    if (ofertaResultado) {
      return (
        <GanguesDialogoEncontro
          retrato={retrato} nome={nomeOferta} sub={subOferta}
          falas={[ofertaResultado]}
          escolhas={[{ id: 'continuar', label: fecharLabel, variante: 'go', onClick: () => setOfertaDecidida(true) }]}
          onClose={onClose} fecharLabel={fecharLabel}
        />
      )
    }
    const falaOferta = t(`${oferta.i18n}.fala`)
    return (
      <GanguesDialogoEncontro
        retrato={retrato} nome={nomeOferta} sub={subOferta}
        falas={Array.isArray(falaOferta) ? falaOferta : [falaOferta]}
        escolhas={[
          { id: 'aceita_corre', label: t(`${oferta.i18n}.escolhas.aceita_corre.label`), variante: 'go', onClick: () => decidirOferta(true) },
          { id: 'so_papo', label: t(`${oferta.i18n}.escolhas.so_papo.label`), onClick: () => decidirOferta(false) },
        ]}
        onClose={onClose} fecharLabel={fecharLabel}
      />
    )
  }

  // ── "Descansando..." — animação curta antes de revelar o resultado ──
  if (animando) {
    return (
      <GanguesDialogoEncontro retrato={retrato} nome={nome} sub={sub} onClose={onClose} fecharLabel={fecharLabel}>
        <div className="gds-animando" role="status">
          <span className="gds-animando-zzz" aria-hidden="true">💤</span>
          <p className="gds-animando-texto">{t('games.gangues.cena.descanso_animando')}</p>
          <div className="gds-animando-barra"><span /></div>
        </div>
      </GanguesDialogoEncontro>
    )
  }

  // ── Oferta (padrão) + resultado do descanso à vista ──
  const falas = res?.ok
    ? [t(res.favor ? `${poi.i18n}.favor_fala` : 'games.gangues.cena.descanso_titulo')]
    : [res?.motivo === 'inteira'
      ? t('games.gangues.cena.descanso_ja_inteira')
      : res?.motivo === 'grana'
        ? t('games.gangues.cena.descanso_sem_grana')
        : t(`${poi.i18n}.intro`)]

  const escolhas = []
  if (!res?.ok) {
    // Descanso comum só cura quem está de pé: com a tropa toda caída ele cobraria sem curar ninguém.
    if (!semGrana && info.feridoVivos) escolhas.push({ id: 'descansar', label: t('games.gangues.cena.descanso_curar', { grana: custo }), variante: 'go', onClick: () => descansar(false) })
    if (info.temCaido && !semGranaCaidos) escolhas.push({ id: 'descansar_caidos', label: t('games.gangues.cena.descanso_curar_caidos', { grana: custoCaidos }), variante: 'go', onClick: () => descansar(true) })
    if (info.temStatus && store.grana >= custoCompleto) escolhas.push({ id: 'descansar_completo', label: t('games.gangues.cena.descanso_completo', { grana: custoCompleto }), variante: 'go', onClick: () => descansar(true, true) })
    if (poi.fiadoFavor && info.feridoTodos && semGranaCaidos) {
      const devendo = store.reginaDeveFavor()
      escolhas.push({ id: 'fiado_favor', label: t(devendo ? `${poi.i18n}.favor_pendente` : `${poi.i18n}.favor_pedir`), variante: 'go', disabled: devendo, onClick: fiarFavor })
    }
  }
  escolhas.push({ id: 'fechar', label: fecharLabel, onClick: onClose })

  return (
    <GanguesDialogoEncontro retrato={retrato} nome={nome} sub={sub} falas={falas} escolhas={escolhas} onClose={onClose} fecharLabel={fecharLabel}>
      {res?.ok && listaCura(res.detalhe)}
      <GanguesDescansoTutorial />
    </GanguesDialogoEncontro>
  )
}
