import { readFileSync } from 'node:fs';
import {
  sortearDesafios,
  iaEscolherCarta,
  iaEscolherAtributo,
  rolar,
  resolverDesafio,
  vencedorDoTurno,
  turnoDecidido,
  pptIA,
  resolverPPT,
  embaralhar,
} from '../src/pages/games/TopTrumps/confronto/regras.js';

import {
  medirCarta,
  S_MIN,
  S_MAX,
  calcularNivel,
  orcamentoDoNivel,
  FATOR_CONTRASTE_CAP,
  caparCarta,
} from '../src/pages/games/TopTrumps/confronto/nivel.js';

export { medirCarta, S_MIN, S_MAX, calcularNivel, orcamentoDoNivel, FATOR_CONTRASTE_CAP, caparCarta };

const pasta = new URL('../src/pages/games/TopTrumps/confronto/', import.meta.url);
const ler = (arquivo) => JSON.parse(readFileSync(arquivo, 'utf8'));
const base = ler(new URL('cartas.json', pasta));
const expansao = ler(new URL('cartas-expansao.json', pasta));
const CHAVES = base.atributos;
const TODAS_CARTAS = [...base.cartas, ...expansao.cartas];

// ── 3. Simulação IA × IA (usando regras.js) ─────────────────────────────────
function jogarTurnoIA(cartaA, cartaB) {
  const desafios = sortearDesafios();
  const gastosA = [];
  const gastosB = [];
  const res = [];

  for (let i = 0; i < 3; i++) {
    const atrA = iaEscolherAtributo(cartaA, desafios, i, gastosA);
    const atrB = iaEscolherAtributo(cartaB, desafios, i, gastosB);
    gastosA.push(atrA);
    gastosB.push(atrB);

    const valA = rolar(cartaA.atributos[atrA]);
    const valB = rolar(cartaB.atributos[atrB]);
    res.push(resolverDesafio(desafios[i], valA, valB));

    if (turnoDecidido(res)) break;
  }

  let v = vencedorDoTurno(res);
  while (v === 0) {
    v = resolverPPT(pptIA(), pptIA());
  }
  return v; // 1 = A, -1 = B
}

function jogarPartidaIA(poolA, poolB, tamDeck = 5, turnos = 5) {
  const deckA = embaralhar(poolA).slice(0, tamDeck);
  const deckB = embaralhar(poolB).slice(0, tamDeck);
  const maoA = [...deckA];
  const maoB = [...deckB];
  let ptsA = 0;
  let ptsB = 0;

  for (let t = 0; t < turnos; t++) {
    const desafios = sortearDesafios();
    const cA = iaEscolherCarta(maoA, desafios);
    const cB = iaEscolherCarta(maoB, desafios);
    maoA.splice(maoA.indexOf(cA), 1);
    maoB.splice(maoB.indexOf(cB), 1);

    // Reutiliza os mesmos desafios já vistos na escolha da carta
    const gastosA = [];
    const gastosB = [];
    const res = [];
    for (let i = 0; i < 3; i++) {
      const atrA = iaEscolherAtributo(cA, desafios, i, gastosA);
      const atrB = iaEscolherAtributo(cB, desafios, i, gastosB);
      gastosA.push(atrA);
      gastosB.push(atrB);
      res.push(resolverDesafio(desafios[i], rolar(cA.atributos[atrA]), rolar(cB.atributos[atrB])));
      if (turnoDecidido(res)) break;
    }
    let v = vencedorDoTurno(res);
    while (v === 0) v = resolverPPT(pptIA(), pptIA());
    if (v === 1) ptsA++;
    else ptsB++;

    if (maoA.length === 0) break;
  }
  return Math.sign(ptsA - ptsB);
}

// ── Execução e relatórios ───────────────────────────────────────────────────
const cartasComNivel = TODAS_CARTAS.map((c) => ({
  ...c,
  ...medirCarta(c),
  nivel: calcularNivel(c),
}));

console.log(`=== SISTEMA DE NÍVEL SUPER TRUNFO LDI (${cartasComNivel.length} cartas) ===`);
console.log(`Âncoras de orçamento (Σ pontos médios): S_min = ${S_MIN.toFixed(1)}, S_max = ${S_MAX.toFixed(1)}`);
console.log(`Orçamento-alvo Nível 50: ${orcamentoDoNivel(50).toFixed(2)}\n`);

// Distribuição por tier
console.log('--- Distribuição por Tier ---');
for (const tier of ['free', 'elite', 'evento']) {
  const g = cartasComNivel.filter((c) => c.tier === tier);
  const niveis = g.map((c) => c.nivel).sort((a, b) => a - b);
  const media = niveis.reduce((s, x) => s + x, 0) / niveis.length;
  const mediana = niveis[Math.floor(niveis.length / 2)];
  const ate50 = niveis.filter((n) => n <= 50).length;
  const ate70 = niveis.filter((n) => n <= 70).length;
  console.log(
    `${tier.padEnd(6)} | n=${String(g.length).padStart(2)} | min=${String(niveis[0]).padStart(3)} | max=${String(niveis[niveis.length - 1]).padStart(3)} | média=${media.toFixed(1).padStart(4)} | mediana=${String(mediana).padStart(2)} | ≤50: ${String(ate50).padStart(2)} | ≤70: ${String(ate70).padStart(2)}`
  );
}

// Histograma por faixa de nível
console.log('\n--- Distribuição por Faixa de Nível ---');
const faixas = [
  [1, 20],
  [21, 40],
  [41, 50],
  [51, 60],
  [61, 70],
  [71, 85],
  [86, 100],
];
for (const [a, b] of faixas) {
  const g = cartasComNivel.filter((c) => c.nivel >= a && c.nivel <= b);
  const porTier = ['free', 'elite', 'evento']
    .map((t) => `${t}:${g.filter((c) => c.tier === t).length}`)
    .join(' ');
  console.log(`Nível ${String(a).padStart(2)}–${String(b).padStart(3)} | n=${String(g.length).padStart(2)} | ${porTier}`);
}

// Top 10 mais fortes e 5 mais fracas
const ordenadas = [...cartasComNivel].sort((a, b) => b.nivel - a.nivel || b.soma - a.soma);
console.log('\n--- Lista completa das 105 cartas (ordenadas por nível desc) ---');
for (const c of ordenadas) {
  console.log(
    `#${String(c.id).padStart(3)} | Nv ${String(c.nivel).padStart(3)} | Σ=${c.soma.toFixed(1).padStart(5)} | larg=${c.larguraMedia.toFixed(1).padStart(4)} | ${c.tier.padEnd(6)} | ${c.nome}`
  );
}

// Exemplos de 3 cartas fortes capadas em 50
console.log('\n--- Exemplos: 3 cartas fortes capadas no Nível 50 ---');
const exemplos = [ordenadas[0], ordenadas[4], ordenadas[10]];
for (const c of exemplos) {
  const cap = caparCarta(c, 50);
  const mOrig = medirCarta(c);
  const mCap = medirCarta(cap);
  console.log(`\n#${c.id} ${c.nome} (${c.tier}) — Original: Nv ${c.nivel} (Σ=${mOrig.soma.toFixed(1)}, larg=${mOrig.larguraMedia.toFixed(1)}) → Capada: Nv ${cap.nivel} (Σ=${mCap.soma.toFixed(1)}, larg=${mCap.larguraMedia.toFixed(1)})`);
  for (const k of CHAVES) {
    const o = c.atributos[k];
    const n = cap.atributos[k];
    console.log(
      `  ${k.padEnd(16)} ${String(o.min).padStart(2)}–${String(o.max).padStart(2)} (m=${((o.min + o.max) / 2).toFixed(1).padStart(4)})  →  ${String(n.min).padStart(2)}–${String(n.max).padStart(2)} (m=${((n.min + n.max) / 2).toFixed(1).padStart(4)})`
    );
  }
}

// Simulação IA × IA: Decks capados em 50 vs Decks nativamente Nível ~50
console.log('\n--- Simulação IA × IA: Capadas em 50 vs Nativas Nível 45–55 ---');
const nativas50 = cartasComNivel.filter((c) => c.nivel >= 45 && c.nivel <= 55);
const fortesOrig = cartasComNivel.filter((c) => c.nivel >= 65);
const fortesCapadas50 = fortesOrig.map((c) => caparCarta(c, 50));

console.log(`Pool Nativas (Nv 45–55): ${nativas50.length} cartas (nível médio ${(nativas50.reduce((s, c) => s + c.nivel, 0) / nativas50.length).toFixed(1)})`);
console.log(`Pool Fortes (Nv ≥65): ${fortesOrig.length} cartas (nível médio original ${(fortesOrig.reduce((s, c) => s + c.nivel, 0) / fortesOrig.length).toFixed(1)} → capadas em 50)`);

const N_PARTIDAS = 600;
let vitCap = 0;
let vitNat = 0;
for (let i = 0; i < N_PARTIDAS; i++) {
  const r = jogarPartidaIA(fortesCapadas50, nativas50, 5, 5);
  if (r === 1) vitCap++;
  else if (r === -1) vitNat++;
}
const taxaCap = (vitCap / (vitCap + vitNat)) * 100;
console.log(`Partidas 5×5 (n=${N_PARTIDAS}): Capadas venceram ${vitCap} (${taxaCap.toFixed(1)}%) vs Nativas ${vitNat} (${(100 - taxaCap).toFixed(1)}%)`);

// Controle: Fortes SEM capar vs Nativas Nível 45–55
let vitForteSemCap = 0;
let vitNatCtrl = 0;
for (let i = 0; i < N_PARTIDAS; i++) {
  const r = jogarPartidaIA(fortesOrig, nativas50, 5, 5);
  if (r === 1) vitForteSemCap++;
  else if (r === -1) vitNatCtrl++;
}
const taxaSemCap = (vitForteSemCap / (vitForteSemCap + vitNatCtrl)) * 100;
console.log(`Controle SEM capar (n=${N_PARTIDAS}): Fortes venceram ${vitForteSemCap} (${taxaSemCap.toFixed(1)}%) vs Nativas ${vitNatCtrl} (${(100 - taxaSemCap).toFixed(1)}%)`);
