import { fileURLToPath } from 'url'
// Gera bot-gangues/out/BALANCEAMENTO_MEDIDO.md a partir de out/metricas_<mundo>.jsonl.
// Uso: node bot-gangues/metricas-resumo.mjs
import fs from 'node:fs'
import path from 'node:path'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'out')
const MUNDOS = ['pista', 'feira', 'baixada', 'vila', 'morro', 'alto', 'laje']
const min = s => (s / 60).toFixed(1)
const md = (cab, linhas) => [`| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...linhas.map(l => `| ${l.join(' | ')} |`)].join('\n')
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
const r = [`# Balanceamento medido — LDI Gangues (bot do zero)`, ``, `Gerado em ${new Date().toLocaleString('pt-BR')} a partir de \`out/metricas_<mundo>.jsonl\`. Tempo = relógio real do bot (combate no automático, velocidade 3, fácil).`, ``]
const geral = []
const porMundo = {}
for (const m of MUNDOS) {
  const f = path.join(OUT, `metricas_${m}.jsonl`); if (!fs.existsSync(f)) continue
  const ev = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean).sort((a, b) => a.ts - b.ts)
  porMundo[m] = ev
}
for (const [m, ev] of Object.entries(porMundo)) {
  const t0 = ev[0].ts, tFim = ev.at(-1).ts
  const execs = ev.filter(e => e.tipo === 'execucao').length
  // tempo ativo: soma das execuções (sem buracos entre processos)
  let ativo = 0, ini = null
  for (const e of ev) { if (e.tipo === 'execucao') { if (ini) ativo += 0; ini = e.ts } if (e.tipo === 'execucao_fim' && ini) { ativo += e.ts - ini; ini = null } }
  if (ini) ativo += tFim - ini
  const lutas = ev.filter(e => e.tipo === 'luta'), acoes = ev.filter(e => e.tipo === 'acao')
  const ts = e => (e.ts - t0) / 1000
  const derrotas = lutas.filter(l => l.resultado !== 'victory')
  const niveis = ev.filter(e => e.tipo === 'nivel')
  const lvl0 = lutas[0]?.nivelMax ?? '?', lvl1 = lutas.at(-1) ? Math.max(...lutas.at(-1).xp.map(x => x.nivel + x.subiu)) : '?'
  const chefe = ev.find(e => e.tipo === 'chefe')
  geral.push([m, min(ativo / 1000), execs, lutas.length, derrotas.length, `${lvl0} → ${lvl1}`, chefe ? `${min(ts(chefe))} min` : 'não'])
  r.push(`## ${m}`, '')
  // curva de nível (máximo da tropa)
  const curva = []; let maxAtual = lutas[0]?.nivelMax || 0, tAnt = 0, lAnt = 0
  for (const e of niveis) {
    if (e.tropaMax > maxAtual) {
      const nl = lutas.filter(l => l.ts <= e.ts).length
      curva.push([e.tropaMax, min(ts(e)), nl, min(ts(e) - tAnt), nl - lAnt]); maxAtual = e.tropaMax; tAnt = ts(e); lAnt = nl
    }
  }
  r.push('### Curva de nível (mais forte da tropa)', '', curva.length ? md(['Nível', 'Tempo acum. (min)', 'Lutas acum.', 'Min desde o anterior', 'Lutas desde o anterior'], curva) : '_sem subida registrada_', '')
  // por tipo
  const tipos = [...new Set(lutas.map(l => l.luta))]
  r.push('### Lutas por tipo', '', md(['Tipo', 'Lutas', 'Derrotas', 'Tempo (min)', 'AP médio/luta (tropa)', 'AP médio/lutador', 'Grana média', 'Rodadas média', 'Multidão'],
    tipos.map(t => { const L = lutas.filter(l => l.luta === t); return [t, L.length, L.filter(l => l.resultado !== 'victory').length, min(L.reduce((s, l) => s + l.duracaoS, 0)), Math.round(media(L.map(l => l.xpTotal))), Math.round(media(L.map(l => l.xpTotal / Math.max(1, l.tropaN)))), Math.round(media(L.map(l => l.grana))), media(L.map(l => l.rodadas || 0)).toFixed(1), L.filter(l => l.multidao).length] })), '')
  // XP × diferença de ficha (inimigo mais forte vs nosso mais forte, em pontos)
  const faixas = {}
  for (const l of lutas.filter(l => l.resultado === 'victory' && !['clube'].includes(l.luta))) {
    const d = l.inimigoPontosMax - l.pontosMax, k = d <= -20 ? '≤ −20' : d <= -10 ? '−19..−10' : d < 0 ? '−9..−1' : d < 10 ? '0..9' : d < 20 ? '10..19' : '≥ 20'
    ;(faixas[k] ||= []).push(l.xpTotal / Math.max(1, l.tropaN))
  }
  r.push('### AP por lutador × diferença de ficha (pontos do inimigo mais forte − nosso mais forte, vitórias)', '', md(['Diferença', 'Lutas', 'AP médio/lutador'], ['≤ −20', '−19..−10', '−9..−1', '0..9', '10..19', '≥ 20'].filter(k => faixas[k]).map(k => [k, faixas[k].length, Math.round(media(faixas[k]))])), '')
  // pontos da história
  const pontos = ev.filter(e => e.tipo === 'ponto' && e.mundo === m)
  let tA = 0
  const linhasP = pontos.map(p => {
    const L = lutas.filter(l => l.poi === p.id && l.ts <= p.ts + 5000)
    const grind = lutas.filter(l => l.ts > t0 + tA * 1000 && l.ts <= p.ts && ['farm', 'rinha'].includes(l.luta))
    const linha = [p.id, min(ts(p)), L.length, L.filter(l => l.resultado !== 'victory').length, grind.length, min(grind.reduce((s, l) => s + l.duracaoS, 0)), min(ts(p) - tA)]
    tA = ts(p); return linha
  })
  if (chefe) { const L = lutas.filter(l => l.luta === 'chefe'); const grind = lutas.filter(l => l.ts > t0 + tA * 1000 && l.ts <= chefe.ts && ['farm', 'rinha'].includes(l.luta)); linhasP.push(['**CHEFE**', min(ts(chefe)), L.length, L.filter(l => l.resultado !== 'victory').length, grind.length, min(grind.reduce((s, l) => s + l.duracaoS, 0)), min(ts(chefe) - tA)]) }
  r.push('### Pontos da história e chefe (grind = lutas de farm/rinha entre o ponto anterior e este)', '', linhasP.length ? md(['Ponto', 'Fechado aos (min)', 'Tentativas (lutas no ponto)', 'Derrotas', 'Lutas de grind antes', 'Min de combate no grind', 'Min desde o ponto anterior'], linhasP) : '_nenhum_', '')
  // tempo por atividade (ações do bot)
  const cat = a => /rinha/.test(a.rotulo) ? 'rinha' : /^farm/.test(a.rotulo) ? 'farm' : /descans/.test(a.rotulo) ? 'descanso' : /loja/.test(a.rotulo) ? 'loja' : /d[ií]vida|Clube/.test(a.rotulo) ? 'dívida/Clube' : 'história'
  const cats = {}; for (const a of acoes) { const c = cat(a); cats[c] ||= { n: 0, s: 0 }; cats[c].n++; cats[c].s += a.duracaoS }
  const totA = Object.values(cats).reduce((s, c) => s + c.s, 0)
  r.push('### Tempo por atividade do bot', '', md(['Atividade', 'Vezes', 'Min', '% do tempo em ações'], Object.entries(cats).sort((a, b) => b[1].s - a[1].s).map(([c, v]) => [c, v.n, min(v.s), Math.round(100 * v.s / Math.max(1, totA)) + '%'])), '')
  // economia
  const g = ev.filter(e => e.tipo === 'grana'), por = {}
  for (const e of g) { por[e.ctx] ||= { mais: 0, menos: 0 }; if (e.valor > 0) por[e.ctx].mais += e.valor; else por[e.ctx].menos -= e.valor }
  const dividas = ev.filter(e => e.tipo === 'divida' && e.para > e.de)
  r.push('### Economia (grana)', '', md(['Origem', 'Ganho', 'Gasto'], Object.entries(por).map(([k, v]) => [k, v.mais, v.menos])),
    '', `Total ganho ${g.filter(e => e.valor > 0).reduce((s, e) => s + e.valor, 0)} · gasto ${-g.filter(e => e.valor < 0).reduce((s, e) => s + e.valor, 0)} · grana final ${g.at(-1)?.grana ?? '?'} · vezes que a dívida subiu ${dividas.length} (maior ${Math.max(0, ...ev.filter(e => e.tipo === 'divida').map(e => e.para))}) · lutas do Clube ${lutas.filter(l => l.luta === 'clube').length} (${lutas.filter(l => l.luta === 'clube' && l.resultado !== 'victory').length} perdidas)`, '')
  // atrito
  const derrotasPor = {}; for (const l of derrotas) derrotasPor[l.poi] = (derrotasPor[l.poi] || 0) + 1
  const repet = {}; for (const l of lutas) repet[l.poi] = (repet[l.poi] || 0) + 1
  r.push('### Atrito', '', `- Derrotas por ponto: ${Object.entries(derrotasPor).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'nenhuma'}`,
    `- Pontos mais repetidos: ${Object.entries(repet).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v}×`).join(', ')}`,
    `- Ações do bot que falharam: ${acoes.filter(a => !a.ok).length} de ${acoes.length} (${Object.entries(acoes.filter(a => !a.ok).reduce((o, a) => (o[a.id] = (o[a.id] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ')})`,
    `- Poções gastas em luta: ${lutas.reduce((s, l) => s + (l.pocoesUsadas || 0), 0)} · lutas em Multidão: ${lutas.filter(l => l.multidao).length}/${lutas.length} · execuções do bot (reinícios): ${execs}`, '')
}
r.splice(4, 0, '## Resumo por mundo', '', md(['Mundo', 'Tempo ativo (min)', 'Execuções', 'Lutas', 'Derrotas', 'Nível (mais forte)', 'Chefe'], geral), '')
fs.writeFileSync(path.join(OUT, 'BALANCEAMENTO_MEDIDO.md'), r.join('\n'))
console.log('ok', path.join(OUT, 'BALANCEAMENTO_MEDIDO.md'))
