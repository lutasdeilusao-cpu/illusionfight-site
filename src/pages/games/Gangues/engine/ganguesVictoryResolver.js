// Cálculo puro da resolução de vitória/derrota — extraído de GanguesVictory.jsx
// (PLANO_REFATORACAO_ARQUIVOS_GRANDES_GANGUES_2026-09-11.md §2). Nenhuma função
// aqui chama store.* — só recebe dados e devolve números prontos pra aplicar.
// Isso permite testar a distribuição de AP/recompensa sem montar componente.
import { getGanguesLevelFromXp } from '../data/ganguesCharacters.js'
import { ganguesApCostForLevel } from '../data/ganguesLoadout.js'

/** Nome do combatente pro relatório — numera instâncias repetidas do mesmo
 *  molde de inimigo (ver gerarBandoInimigo/numeroInstancia). */
export function combatantName(t, member) {
  if (member?.side !== 'enemy') return member?.sheet_name
  if (member.apelido) {
    const apelido = t(`games.gangues.apelidos.${member.apelido.lista}`)?.[member.apelido.i]
    if (apelido) return apelido
  }
  const base = t(`games.gangues.enemy_names.${member.id}`) || member.name
  return member.numeroInstancia ? `${base} (${member.numeroInstancia})` : base
}

/** Junta os eventos (atributo ganho, poder desbloqueado) de todo nível
 *  cruzado nesta luta — cobre o caso raro de subir mais de um nível de uma
 *  vez (bando grande, XP dividido mesmo assim empurrando 2 níveis). */
export function eventosDoLevelUp(character, fromLevel, toLevel, eventosDoNivel) {
  const eventos = []
  for (let lvl = fromLevel + 1; lvl <= toLevel; lvl++) {
    const levelData = character.levels.find(item => item.level === lvl)
    if (levelData) eventos.push(...eventosDoNivel(levelData))
  }
  return eventos
}

// O total de AP é SEMPRE 10 por inimigo no bando, em QUALQUER modo (Torre ou
// história). Chegou a subir pra 30 no modo história em dez/2026 pra escada de
// nível dos chefes acompanhar o ritmo — o Isaias reverteu isso em set/2026
// (ficava rápido/quebrado demais: 2 inimigos já rendiam 60 AP numa luta só).
// A escada de nível dos 7 chefes (ver GANGUES_CHEFE_BUDGET no GDD) fica mais
// lenta de acompanhar com 10 fixo — ainda não recalibrada, ver seção 12 do GDD.
// Chefe é luta única, vale 5×. Torre escala +100% a cada 5 andares. Na derrota
// é sempre 1 AP simbólico, sem relação com o bando.
const GANGUES_AP_POR_INIMIGO_BASE = 10

/** Soma de pontos de um conjunto de atributos (A+H+D+PV+PM) — mesma conta de
 *  `calcularPontosTime` (ganguesEncontros.js), mas pra UM combatente só (aqui
 *  precisamos comparar cada inimigo individualmente, não o time inteiro). */
function pontosDeAtributos(attrs) {
  return ['A', 'H', 'D', 'PV', 'PM'].reduce((s, k) => s + (Number(attrs?.[k]) || 0), 0)
}

/** "Recompensa por risco" (pedido do Isaias, 19/09/2026): "não tem porque
 *  subir, porque subir não dá mais experiência do que ficar embaixo em
 *  frente a cara fraco". Cada inimigo agora rende AP relativo à distância
 *  entre a ficha DELE e a ficha do personagem MAIS FORTE da gangue (não o
 *  time inteiro — só o mais forte importa pra essa régua):
 *    • inimigo até 2 pontos ABAIXO do mais forte (ou igual, ou acima até o
 *      próximo degrau): ficha cheia (100%).
 *    • cada ponto A MAIS abaixo desses 2 de tolerância desconta
 *      `tamanhoTime` AP da ficha cheia — "é gradual, e perder 1 ponto se
 *      tiver 2 personagens, perde 2 pontos da experiência cheia por
 *      diferença de nível" — o desconto é POR PERSONAGEM da gangue (1 ponto
 *      de AP "perdido" por cabeça), não um flat -1 pro bolo inteiro — senão
 *      um time grande mal sentiria a perda já que o AP é dividido entre
 *      todo mundo depois.
 *    • inimigo 1 a 5 pontos ACIMA do mais forte: TRIPLO do AP.
 *    • inimigo mais de 5 pontos ACIMA: QUÁDRUPLO do AP.
 *  AJUSTE 20/09/2026 (Isaias jogando de verdade, nível médio: "tá muito
 *  difícil... tô ficando sem área pra upar, sou obrigado a lutar com os
 *  fortes porque os fracos não dão nenhum ponto de experiência, tô tirando
 *  1 de experiência"): o piso antigo (`tamanhoTime`, 1 AP por cabeça da
 *  gangue) na prática rendia quase nada pro farm de sobrevivência — ele
 *  pediu um piso de verdade, "pelo menos 5 pontos", e SUBIU o prêmio de
 *  quem se arrisca de dobro/triplo pra TRIPLO/QUÁDRUPLO, "já tem que mudar
 *  isso nos tutoriais". `GANGUES_AP_PISO_MINIMO` é flat (não escala com o
 *  time) — o Isaias confirmou explicitamente "5 fixo", não "5 por cabeça".
 *  "pontos" aqui é o total bruto de atributos (A+H+D+PV+PM), o mesmo usado
 *  em toda a ladder de dificuldade — não é o "nível real" de
 *  `nivelRealDePontos` (ganguesDificuldade.js), que é só pra exibição do
 *  aviso de risco, mecânica separada. */
const GANGUES_AP_TOLERANCIA_ABAIXO = 2
const GANGUES_AP_LIMIAR_TRIPLO = 1
const GANGUES_AP_LIMIAR_QUADRUPLO = 5
const GANGUES_AP_PISO_MINIMO = 5
export function apPorInimigo(pontosInimigo, pontosMaisForte, tamanhoTime = 1) {
  const time = Math.max(1, tamanhoTime)
  const delta = pontosInimigo - pontosMaisForte
  if (delta > GANGUES_AP_LIMIAR_QUADRUPLO) return GANGUES_AP_POR_INIMIGO_BASE * 4
  if (delta >= GANGUES_AP_LIMIAR_TRIPLO) return GANGUES_AP_POR_INIMIGO_BASE * 3
  if (delta >= -GANGUES_AP_TOLERANCIA_ABAIXO) return GANGUES_AP_POR_INIMIGO_BASE
  const niveisAbaixoDaTolerancia = Math.abs(delta) - GANGUES_AP_TOLERANCIA_ABAIXO
  return Math.max(GANGUES_AP_PISO_MINIMO, GANGUES_AP_POR_INIMIGO_BASE - niveisAbaixoDaTolerancia * time)
}

/** XP medido pelo custo do próximo nível (PROPOSTA_REBALANCEAMENTO.md §3):
 *  uma luta justa rende 1/5,5 do nível pra cada um da tropa, e o fator pela
 *  diferença de ficha (inimigo − teu mais forte) sobe/desce suave, sem degrau:
 *  f = 1 + 0,12 × diferença, entre 0,5 (inimigo bem mais fraco) e 2,5. */
const GANGUES_LUTAS_POR_NIVEL = 5.5
const fatorDiferenca = d => Math.min(2.5, Math.max(0.5, 1 + 0.12 * d))
export function apPelaCurva({ nivelMaisForte, tamanhoTime, inimigosAttrs, pontosMaisForte }) {
  const porLuta = ganguesApCostForLevel(nivelMaisForte) * Math.max(1, tamanhoTime) / GANGUES_LUTAS_POR_NIVEL
  const n = inimigosAttrs.length
  return inimigosAttrs.reduce((soma, attrs) => soma + (porLuta / n) * fatorDiferenca(pontosDeAtributos(attrs) - (pontosMaisForte ?? 0)), 0)
}

export function calcularApTotal({ victory, enemyCount, cenaChefe, torre, torreAndar, inimigosAttrs, pontosMaisForte, tamanhoTime = 1, territorioId = 'pista', nivelMaisForte }) {
  if (!victory) return 1
  if (Number.isFinite(nivelMaisForte) && Array.isArray(inimigosAttrs) && inimigosAttrs.length) {
    const multiplicadorTorre = torre ? 1 + Math.floor(torreAndar / 5) : 1
    return Math.max(1, Math.round(apPelaCurva({ nivelMaisForte, tamanhoTime, inimigosAttrs, pontosMaisForte }) * (cenaChefe ? 5 : 1) * multiplicadorTorre))
  }
  const multiplicadorChefe = cenaChefe ? 5 : 1
  const multiplicadorTerritorio = torre ? 1 : recompensaDoTerritorio(territorioId).apMult
  const multiplicadorTorre = torre ? 1 + Math.floor(torreAndar / 5) : 1
  // Sem os atributos dos inimigos (chamada antiga/defensiva) cai pro flat de
  // sempre — nunca deveria acontecer no fluxo real (useGanguesVictoryResolution
  // sempre manda `inimigosAttrs`), só protege contra uso futuro incompleto.
  const base = Array.isArray(inimigosAttrs) && inimigosAttrs.length
    ? inimigosAttrs.reduce((soma, attrs) => soma + apPorInimigo(pontosDeAtributos(attrs), pontosMaisForte ?? 0, tamanhoTime), 0)
    : GANGUES_AP_POR_INIMIGO_BASE * Math.max(1, enemyCount)
  return Math.round(base * multiplicadorChefe * multiplicadorTorre * multiplicadorTerritorio)
}

/** Quem participou, quem caiu, e o peso de cada um pra dividir o AP.
 *  Peso por FAIXA de contribuição (abates pesam mais que dano, dano desempata):
 *  quem mais contribuiu pesa 3, a 2ª faixa pesa 2, o resto 1 — empatados ficam
 *  na MESMA faixa (não dividem por posição do sort). Na derrota todo mundo
 *  pesa igual (1). `nivelPorId` serve pro store decidir o desempate da sobra
 *  (número ímpar da divisão) a favor de quem tem MENOR nível. */
export function calcularPesosEParticipantes({ victory, report, match }) {
  const koIds = new Set(report.combatants.filter(c => c.side === 'player' && c.pv <= 0).map(c => c.id))
  const escaladosIds = match.playerTeam.map(member => member.id)
  // Personagem que CAIU na luta não ganha AP de participação na vitória —
  // mas continua escalado (aparece na tela com 0 + marca de KO).
  const participantIds = victory ? escaladosIds.filter(id => !koIds.has(id)) : escaladosIds

  const contrib = report.contribuicoes || {}
  const score = id => { const c = contrib[id] || { dano: 0, abates: 0 }; return (c.abates || 0) * 100000 + (c.dano || 0) }
  const faixas = [...new Set(participantIds.map(score))].sort((a, b) => b - a)
  const pesosPorId = {}
  participantIds.forEach(id => {
    if (!victory) { pesosPorId[id] = 1; return }
    if (faixas.length <= 1) { pesosPorId[id] = 1; return }
    const faixa = faixas.indexOf(score(id))
    pesosPorId[id] = faixa === 0 ? 3 : faixa === 1 ? 2 : 1
  })

  const nivelPorId = {}
  participantIds.forEach(id => {
    const m = match.playerTeam.find(x => x.id === id)
    nivelPorId[id] = getGanguesLevelFromXp(m?.xp_total ?? 0)
  })

  return { koIds, escaladosIds, participantIds, pesosPorId, nivelPorId }
}

/** Grana de vitória (pedido do Isaias, 19/09/2026: "o mínimo é 10, porque é o
 *  pagamento pra pelo menos um descanso... você ganha mais grana conforme o
 *  número de oponentes que você enfrenta, cada oponente novo vale mais 10...
 *  quando enfrentar o Carvão vai dar pelo menos 500 de grana, independente
 *  de como ele vier"). Substitui por completo a grana AUTORADA por POI que
 *  existia em `cenaRecompensa`/`viraTreta.recompensa` (ficava incoerente com
 *  o número de inimigos de verdade — ex: `rinha` sempre dava 4, mesmo
 *  virando dupla) — mesmo padrão de fórmula pura já usado em `calcularApTotal`.
 *  `ehChefe` cobre qualquer luta de chefe de território (`storyAlvo.isChefe`),
 *  não só o Carvão da Pista — hoje é o único chefe que passa por aqui (os
 *  outros 6 territórios ainda usam a trilha antiga), mas a régua já nasce
 *  genérica pra quando eles também ganharem chefe de verdade. */
//
// Grana (merge 29/09/2026): garantido por BAIRRO (GDD §9.7) + 5 por inimigo a
// mais no bando (regra da Feira, 27/09 — "tá ganhando muita grana") + mínimo
// do chefe por bairro. O AP da Feira sai ×1,5 (subir do Carvão ao Cobrador).
const GANGUES_GRANA_POR_EXTRA = 5
const GANGUES_GRANA_BASE = { pista: 10, feira: 15, baixada: 20, vila: 30, morro: 40, alto: 55, laje: 75 }
const GANGUES_GRANA_CHEFE_MINIMO = { pista: 250, feira: 500, baixada: 800, vila: 1200, morro: 1700, alto: 2300, laje: 3000 }
// Vila ×1,5 também (PLANO_VILA.md §5: ~13 níveis do Fura-Bucho ao Ferrugem).
const GANGUES_AP_MULT = { feira: 1.5, vila: 1.5, morro: 1.5, alto: 1.5, laje: 1.5 }
function recompensaDoTerritorio(territorioId) {
  return {
    granaBase: GANGUES_GRANA_BASE[territorioId] ?? GANGUES_GRANA_BASE.pista,
    chefeMinimo: GANGUES_GRANA_CHEFE_MINIMO[territorioId] ?? 500,
    apMult: GANGUES_AP_MULT[territorioId] ?? 1,
  }
}
export function calcularGranaTotal({ enemyCount = 1, ehChefe = false, territorioId = 'pista' }) {
  const r = recompensaDoTerritorio(territorioId)
  const base = r.granaBase + GANGUES_GRANA_POR_EXTRA * (Math.max(1, enemyCount) - 1)
  return ehChefe ? Math.max(r.chefeMinimo, base) : base
}

/** Recompensa de rep/item da vitória, conforme o contexto (encontro aleatório
 *  de rua vs. POI programado da cena) — não toca no store, só soma os
 *  números pra quem chamar aplicar. Grana não é mais autorada por POI, ver
 *  `calcularGranaTotal`. */
export function calcularRecompensaCena({ emCena, storyAlvo, enemyCount = 1, ehChefe = false }) {
  const rec = emCena ? (storyAlvo.cenaRecompensa || null) : null
  let rep = 0
  const itens = []
  if (emCena) {
    if (storyAlvo.repDelta) rep += storyAlvo.repDelta
    if (rec) {
      if (rec.rep) rep += rec.rep
      if (rec.item) itens.push({ id: rec.item, qtd: rec.qtd || 1 })
    }
  }
  // `granaMult` (o Caixa Forte dobra a grana) e `pagaFavor` (favor da Regina).
  // `semGrana` (a Rinha): só XP.
  const grana = emCena && storyAlvo.semGrana ? 0 : calcularGranaTotal({ enemyCount, ehChefe, territorioId: storyAlvo?.territorioId }) * (rec?.granaMult || 1)
  return {
    grana, rep, itens,
    pagaFavor: Boolean(rec?.pagaFavor),
  }
}
