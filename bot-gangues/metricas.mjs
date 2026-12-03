// Métricas de balanceamento do bot: lê o estado do jogo (window.__ganguesStore) dentro
// da página e grava um evento por linha em bot-gangues/out/metricas_<mundo>.jsonl.
// Eventos: execucao, luta, nivel, ponto, chefe, grana, divida, acao (o que o bot foi fazer).
import fs from 'node:fs'
import path from 'node:path'

// Roda dentro da página (addInitScript: volta sozinho a cada recarga).
function instrumentarPagina() {
  if (window.__botMet) return
  const M = window.__botMet = { fila: [], ctx: null, luta: null, mundo: null }
  const push = e => M.fila.push({ ts: Date.now(), ...e })
  const pontos = a => ['A', 'H', 'D', 'PV', 'PM'].reduce((s, k) => s + (Number(a?.[k]) || 0), 0)
  let nivelDe = m => m.level || 1
  import('/src/pages/games/Gangues/data/ganguesCharacters.js').then(X => { if (X.getGanguesLevelFromXp) nivelDe = m => X.getGanguesLevelFromXp(m.xp_total ?? 0) }).catch(() => {})
  const time = st => (st.activeParty?.length ? st.activeParty : st.roster) || []
  const tropa = st => time(st).map(m => ({ id: m.id, nome: m.sheet_name, nivel: nivelDe(m), xp: m.xp_total ?? 0, pontos: pontos(m.attributes), pv: m.attributes?.pv_atual ?? null }))
  const divida = st => st.storyProgress?.__birosca?.divida || 0
  const consumo = (a = {}, b = {}) => { const r = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (b[k] || 0) - (a[k] || 0); if (d) r[k] = d } return r }
  const instalar = () => {
    const S = window.__ganguesStore; if (!S || S.__botMet) return !!S
    S.__botMet = true
    const st0 = S.getState()
    // Contexto do gasto: qual ação do jogo chamou gastarGrana/ganharGrana.
    const CTX = { comprarItem: 'loja', comprarEquip: 'loja', venderItem: 'venda', venderEquip: 'venda', aprimorarEquip: 'ferreiro', descansarTropa: 'descanso', fiarDescanso: 'descanso_fiado', socorroDerrota: 'socorro', pagarBirosca: 'divida', pedirEmprestimo: 'emprestimo', fiarPorFavor: 'descanso_fiado' }
    const emb = {}
    for (const [nome, c] of Object.entries(CTX)) { const fn = st0[nome]; if (typeof fn !== 'function') continue; emb[nome] = (...a) => { const ant = M.ctx; M.ctx = c; try { return fn(...a) } finally { M.ctx = ant } } }
    for (const nome of ['gastarGrana', 'ganharGrana']) {
      const fn = st0[nome]; if (typeof fn !== 'function') continue
      emb[nome] = (v, ...r) => {
        const antes = S.getState().grana; const res = fn(v, ...r); const dif = S.getState().grana - antes
        if (dif) { const t = S.getState().storyTarget || {}; push({ tipo: 'grana', valor: dif, ctx: M.ctx || (t.clube ? 'clube' : t.rinha ? 'rinha' : M.luta ? 'luta' : (Date.now() - (M.fimLuta || 0) < 8000 ? 'luta' : 'outro')), poi: t.cenaPoiId || null, grana: S.getState().grana }) }
        return res
      }
    }
    // AP de verdade que a luta deu (o XP só anda quando o AP fecha um nível).
    { const fn = st0.gainApForParticipants; if (typeof fn === 'function') emb.gainApForParticipants = (...a) => { const r = fn(...a); M.ultimoAp = r?.apPorMembro || null; return r } }
    // pedirEmprestimo/pagarBirosca mexem na grana pelo set direto em alguns caminhos: o subscribe abaixo pega a dívida.
    S.setState(emb)
    let prev = S.getState()
    S.subscribe(s => {
      const p = prev; prev = s
      // Começo da luta
      if (s.match?.status === 'fighting' && p.match?.status !== 'fighting') {
        const t = s.storyTarget || {}
        const mundo = t.territorioId || M.mundo
        const resolvidoAntes = Boolean(t.cenaPoiId && s.cenaProgresso?.[t.cenaId]?.resolvidos?.[t.cenaPoiId])
        const tipo = t.clube ? 'clube' : t.rinha ? 'rinha' : t.isChefe ? 'chefe' : t.cenaPoiId === '__aleatorio' ? 'aleatoria' : resolvidoAntes ? 'farm' : 'historia'
        const tr = tropa({ ...s, activeParty: s.match.playerTeam?.length ? s.match.playerTeam : s.activeParty })
        M.luta = {
          t0: Date.now(), mundo, poi: t.cenaPoiId || (t.clube ? 'clube_r' + (t.clubeRonda || '?') : null), tipo, revanche: Boolean(t.revanche), aleatorioTipo: t.aleatorioTipo || null,
          inimigos: (s.match.enemyTeam || []).map(e => ({ id: e.id, nome: e.name || e.nome, pontos: pontos(e.attributes || e.stats), nivel: e.level ?? null })),
          tropa: tr, grana0: s.grana, inv0: { ...(s.inventario || {}) }, divida0: divida(s), multidao: false,
        }
      }
      // Fim da luta (relatório novo, antes de aplicar a recompensa)
      const br = s.match?.battleReport
      if (M.luta && br && br !== p.match?.battleReport && !br.__resolvido && !M.luta.outcome) {
        M.luta.outcome = br.outcome; M.luta.rodadas = br.rounds; M.luta.t1 = Date.now()
        M.luta.inimigosCorpos = (br.combatants || []).filter(c => c.side === 'enemy').map(c => ({ id: c.id, nome: c.name || c.nome, pontos: pontos(c.attributes), nivel: c.level ?? null }))
        const L = M.luta
        setTimeout(() => {   // recompensa já aplicada (XP, grana, drop, socorro)
          const s2 = S.getState(), tr2 = Object.fromEntries(tropa({ ...s2, activeParty: s2.roster }).map(m => [m.id, m]))
          const apM = M.ultimoAp || {}; M.ultimoAp = null
          const ganhos = L.tropa.map(m => ({ nome: m.nome, nivel: m.nivel, ap: apM[m.id] || 0, subiu: (tr2[m.id]?.nivel ?? m.nivel) - m.nivel }))
          const pvAntes = L.tropa.reduce((t, m) => t + (m.pv ?? 0), 0)
          const pvDepois = (br.combatants || []).filter(c => c.side === 'player').reduce((t, c) => t + Math.max(0, c.pv ?? 0), 0)
          const pvMax = (br.combatants || []).filter(c => c.side === 'player').reduce((t, c) => t + (c.pvMax ?? c.maxPv ?? c.pv_max ?? 0), 0)
          const inv = consumo(L.inv0, s2.inventario || {})
          const nivs = L.tropa.map(m => m.nivel)
          push({
            tipo: 'luta', mundo: L.mundo, poi: L.poi, luta: L.tipo, revanche: L.revanche, aleatorio: L.aleatorioTipo, resultado: L.outcome, rodadas: L.rodadas,
            duracaoS: Math.round((L.t1 - L.t0) / 1000), tropaN: L.tropa.length, nivelMax: Math.max(...nivs), nivelMedio: +(nivs.reduce((a, b) => a + b, 0) / Math.max(1, nivs.length)).toFixed(1),
            pontosMax: Math.max(...L.tropa.map(m => m.pontos)), pontosMedio: Math.round(L.tropa.reduce((t, m) => t + m.pontos, 0) / Math.max(1, L.tropa.length)),
            inimigosN: (L.inimigosCorpos.length || L.inimigos.length), inimigos: L.inimigosCorpos.length ? L.inimigosCorpos : L.inimigos,
            inimigoPontosMax: Math.max(0, ...(L.inimigosCorpos.length ? L.inimigosCorpos : L.inimigos).map(e => e.pontos)),
            xp: ganhos, xpTotal: ganhos.reduce((t, g) => t + g.ap, 0), bancoAp: Object.entries(apM).filter(([id]) => !L.tropa.some(m => String(m.id) === id)).reduce((t, [, v]) => t + v, 0), grana: s2.grana - L.grana0, itens: inv,
            pocoesUsadas: Object.entries(inv).filter(([, d]) => d < 0).reduce((t, [, d]) => t - d, 0),
            pvAntes, pvDepois, pvMax, multidao: L.multidao, divida: divida(s2) - L.divida0,
          })
          M.fimLuta = Date.now()
        }, 2500)
        M.luta = null
      }
      // Subida de nível (por lutador)
      if (s.roster !== p.roster) {
        const ant = Object.fromEntries((p.roster || []).map(m => [m.id, nivelDe(m)]))
        for (const m of s.roster || []) { const n = nivelDe(m); if (ant[m.id] != null && n > ant[m.id]) push({ tipo: 'nivel', nome: m.sheet_name, de: ant[m.id], para: n, tropaMax: Math.max(...time(s).map(nivelDe)) }) }
        for (const m of s.roster || []) if (ant[m.id] == null && p.roster?.length) push({ tipo: 'recruta', nome: m.sheet_name, nivel: nivelDe(m) })
      }
      // Ponto da história fechado / chefe
      if (s.cenaProgresso !== p.cenaProgresso) {
        for (const [cena, pr] of Object.entries(s.cenaProgresso || {})) {
          const a = p.cenaProgresso?.[cena] || {}
          for (const id of Object.keys(pr.resolvidos || {})) if (!a.resolvidos?.[id]) push({ tipo: 'ponto', mundo: cena, id })
          if (pr.boss && !a.boss) push({ tipo: 'chefe', mundo: cena })
        }
      }
      if (divida(s) !== divida(p)) push({ tipo: 'divida', de: divida(p), para: divida(s), ctx: M.ctx })
    })
    return true
  }
  const iv = setInterval(() => { if (instalar()) clearInterval(iv) }, 500)
  // Briga em Multidão: a tela da multidão aparece durante a luta.
  setInterval(() => { if (M.luta && document.querySelector('.gang-mdao, [class*="gang-mdao"]')) M.luta.multidao = true }, 1000)
}

export function criarMetricas({ ctx, page, mundo, outDir }) {
  const arq = path.resolve(outDir, `metricas_${mundo}.jsonl`)
  const grava = e => fs.appendFileSync(arq, JSON.stringify({ mundo, ...e }) + '\n')
  const execT0 = Date.now()
  return {
    async instalar() { await ctx.addInitScript(instrumentarPagina) },
    inicio(extra = {}) { grava({ tipo: 'execucao', ts: execT0, pid: process.pid, ...extra }) },
    fim(extra = {}) { grava({ tipo: 'execucao_fim', ts: Date.now(), duracaoS: Math.round((Date.now() - execT0) / 1000), ...extra }) },
    acao(e) { grava({ tipo: 'acao', ts: Date.now(), ...e }) },
    async drenar() {
      const ev = await page.evaluate(() => { const M = window.__botMet; if (!M) return []; const f = M.fila; M.fila = []; return f }).catch(() => [])
      for (const e of ev) grava(e)
      return ev
    },
  }
}
