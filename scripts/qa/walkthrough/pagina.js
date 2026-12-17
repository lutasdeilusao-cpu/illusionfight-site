// Roda DENTRO da página do Lendas (addInitScript do lendas-walkthrough.mjs).
// 1) Marca de toque: um círculo aparece onde o robô toca, pra quem assiste o vídeo.
// 2) Lutador do duelo: olha as pistas como um jogador olha (o anel verde) e toca
//    na hora; quando o poder enche, solta o poder. Calmo: só toca em nota válida.
// 3) Ajudas pros minijogos: acha o `caso` do jogo aberto (props do React) e
//    agenda as teclas no relógio da própria página (sem atraso do Playwright).
(() => {
  const css = `.wk-toque{position:fixed;z-index:2147483647;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
    border:3px solid #fff;background:rgba(255,255,255,.28);box-shadow:0 0 12px rgba(0,0,0,.6);pointer-events:none;
    animation:wk-toque .55s ease-out forwards}@keyframes wk-toque{from{transform:scale(.45);opacity:1}to{transform:scale(1.25);opacity:0}}`
  const marcar = (x, y) => {
    if (!document.body) return
    if (!document.getElementById('wk-css')) { const s = document.createElement('style'); s.id = 'wk-css'; s.textContent = css; document.head.appendChild(s) }
    const d = document.createElement('div'); d.className = 'wk-toque'; d.style.left = x + 'px'; d.style.top = y + 'px'
    document.body.appendChild(d); setTimeout(() => d.remove(), 600)
  }
  window.__wkMarcar = marcar
  window.addEventListener('pointerdown', e => { if (e.isTrusted) marcar(e.clientX, e.clientY) }, true)

  const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  // toque sintético num elemento (com marca na tela)
  const tocar = (el, soClique) => {
    const [x, y] = centro(el); marcar(x, y)
    if (!soClique) {
      const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, pointerId: 1, pointerType: 'touch', isPrimary: true }
      el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o))
    } else el.click()
  }
  window.__wkTocar = tocar

  // ---------- entrada do robô (toque|mouse|teclado|controle) ----------
  const ENTRADA = window.__wkEntrada || 'toque'
  const TECLAS_PISTA = { 2: ['H', 'J'], 3: ['H', 'J', 'K'], 4: ['H', 'J', 'K', 'L'] }
  const PAD_PISTA = { 2: [2, 1], 3: [2, 0, 1], 4: [2, 0, 3, 1] } // iguais a BOTOES_PISTAS do jogo
  const apertarTecla = (k, ms = 60) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
    setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true })), ms)
  }
  const apertarPad = (i, ms = 70) => { window.__padApertar?.(i, true); setTimeout(() => window.__padApertar?.(i, false), ms) }
  window.__wkApertarTecla = apertarTecla; window.__wkApertarPad = apertarPad

  // ---------- lutador do duelo ----------
  const ultimo = new Map()
  let poderVisto = 0
  const lutar = () => {
    const trilhos = document.querySelector('.lp-trilhos')
    if (trilhos && window.__wkLuta !== false && !document.querySelector('.lp-resultado')) {
      const agora = performance.now()
      document.querySelectorAll('.lp-pista').forEach((pista, i) => {
        if (pista.disabled) return
        const valida = pista.querySelector('.lp-nota--valida')
        if (!valida) return
        const fase = pista.dataset.fase
        if (agora - (ultimo.get(i) || 0) < 140) return
        // toca no verde; se o verde passou entre dois quadros (a nota já desceu do
        // centro do alvo e ainda vale), toca na hora, antes de ela escapar
        const alvo = pista.querySelector('.lp-alvo')
        const passou = alvo && centro(valida)[1] > centro(alvo)[1]
        if (fase === 'verde' || (fase === 'amarelo' && passou)) {
          ultimo.set(i, agora)
          const [x, y] = centro(alvo || pista)
          marcar(x, y)
          const n = document.querySelectorAll('.lp-pista').length
          // teclado: tecla da pista (H J K L); controle: botão do gamepad virtual; senão ponteiro
          if (ENTRADA === 'teclado') apertarTecla(TECLAS_PISTA[n][i])
          else if (ENTRADA === 'controle') apertarPad(PAD_PISTA[n][i])
          else pista.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerType: ENTRADA === 'mouse' ? 'mouse' : 'touch', isPrimary: true }))
        }
      })
      // poder pronto: espera um respiro (aparece na tela) e solta
      // com a Barreira liberada o poder abre a escolha: alterna Impulso e Barreira
      const cartoes = document.querySelectorAll('.lp-escolha-poder .lp-cartao-poder')
      if (cartoes.length) {
        if (!window.__wkEscolha) window.__wkEscolha = agora
        else if (agora - window.__wkEscolha > 1200) {
          window.__wkEscolha = 0; window.__wkVez = (window.__wkVez || 0) + 1
          const q = window.__wkVez % cartoes.length
          // teclado: U solta o Impulso, I a Barreira; controle: LB impulso, RB barreira
          if (ENTRADA === 'teclado') apertarTecla(['U', 'I'][q]); else if (ENTRADA === 'controle') apertarPad([4, 5][q]); else tocar(cartoes[q], true)
        }
      }
      const poder = document.querySelector('.lp-acionar')
      // teclado: Espaço pede o poder; controle: LB
      if (poder) { if (!poderVisto) poderVisto = agora; else if (agora - poderVisto > 900) { poderVisto = 0; if (ENTRADA === 'teclado') apertarTecla(' '); else if (ENTRADA === 'controle') apertarPad(4); else tocar(poder, true) } }
      else poderVisto = 0
    }
    requestAnimationFrame(lutar)
  }
  requestAnimationFrame(lutar)

  // ---------- ajudas dos minijogos ----------
  window.__wkCaso = sel => {
    const el = document.querySelector(sel); if (!el) return null
    const k = Object.keys(el).find(c => c.startsWith('__reactFiber$')); let f = el[k]
    while (f) { if (typeof f.type === 'function' && f.memoizedProps && f.memoizedProps.caso !== undefined) return f.memoizedProps.caso; f = f.return }
    return null
  }
  const tecla = (tipo, key) => window.dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true, cancelable: true }))
  // teclas dos minijogos de tempo: no controle viram botões do gamepad virtual (↑ 12, ↓ 13, Espaço/Enter = A)
  const BOTAO = { ArrowUp: 12, ArrowDown: 13, ' ': 0, Enter: 0 }
  const tecla2 = (tipo, key) => { if (ENTRADA === 'controle' && BOTAO[key] !== undefined) window.__padApertar?.(BOTAO[key], tipo === 'keydown'); else tecla(tipo, key) }
  const SEM_PONTEIRO = () => ENTRADA === 'teclado' || ENTRADA === 'controle'
  // Telhados: toca em Começar e aperta pular/rolar na hora de cada obstáculo
  window.__wkTelhados = async () => {
    const caso = window.__wkCaso('.ldj-tel'); const { FASES } = await import('/src/pages/games/LDI/jogos/telhados/dados.js')
    const fase = FASES[caso]; const comecar = document.querySelector('.ldj-tel .ldj__acoes .lk-botao--principal')
    if (SEM_PONTEIRO()) { tecla2('keydown', ' '); setTimeout(() => tecla2('keyup', ' '), 80) } else tocar(comecar, true)
    const t0 = performance.now()
    for (const o of fase.obstaculos) {
      const cima = o.tipo !== 'varal'
      setTimeout(() => { const z = document.querySelector(`.ldj-tel__zona.${cima ? 'is-cima' : 'is-baixo'}`); if (z) marcar(...centro(z)); const k = cima ? 'ArrowUp' : 'ArrowDown'; tecla2('keydown', k); if (SEM_PONTEIRO()) setTimeout(() => tecla2('keyup', k), 90) }, Math.max(0, o.t * 1000 - (performance.now() - t0)))
    }
    return fase.duracao
  }
  // Aguentar: levanta a guarda pouco antes de cada impacto e solta logo depois (poupa fôlego)
  window.__wkAguentar = async () => {
    const caso = window.__wkCaso('.ldj-agu'); const { TREINOS } = await import('/src/pages/games/LDI/jogos/aguentar/dados.js')
    const tr = TREINOS[caso]; const bt = document.querySelector('.ldj-agu__guarda')
    if (SEM_PONTEIRO()) { tecla2('keydown', ' '); setTimeout(() => tecla2('keyup', ' '), 80) } else tocar(bt)
    const t0 = performance.now(); const rel = ms => Math.max(0, ms - (performance.now() - t0))
    for (const b of tr.batidas) {
      setTimeout(() => { const g = document.querySelector('.ldj-agu__guarda'); if (g) marcar(...centro(g)); tecla2('keydown', ' ') }, rel(b * 1000 - 120))
      setTimeout(() => tecla2('keyup', ' '), rel(b * 1000 + 70))
    }
    return tr.batidas[tr.batidas.length - 1]
  }
  // Rede: acha o caminho núcleo → porta com menos giros; devolve [placa, giros]
  window.__wkRede = async () => {
    const caso = window.__wkCaso('.ldj-rede'); const { REDES, TIPOS } = await import('/src/pages/games/LDI/jogos/rede/dados.js')
    const { linhas: L, colunas: C, placas: P, girosMax } = REDES[caso]
    const lados = (t, r) => TIPOS[t].map(l => (l + r) % 4), V = [[-1, 0], [0, 1], [1, 0], [0, -1]]
    const ini = P.findIndex(p => p.tipo === 'nucleo'), fim = P.findIndex(p => p.tipo === 'porta')
    let melhor = { custo: girosMax + 1, giros: null }; const usado = new Set([ini]), giros = new Map()
    const viz = (i, s) => { const r = Math.floor(i / C) + V[s][0], c = i % C + V[s][1]; return r < 0 || c < 0 || r >= L || c >= C ? -1 : r * C + c }
    const segue = (i, saidas, entrada, custo) => {
      for (const s of saidas) { if (s === entrada) continue; const j = viz(i, s); if (j < 0 || usado.has(j) || !P[j].tipo) continue; usado.add(j); anda(j, (s + 2) % 4, custo); usado.delete(j) }
    }
    const anda = (i, entrada, custo) => {
      if (custo >= melhor.custo) return
      const p = P[i], r0 = p.rot || 0
      if (i === fim) { if (lados(p.tipo, r0).includes(entrada)) melhor = { custo, giros: new Map(giros) }; return }
      const vistos = new Set()
      // do giro mais barato pro mais caro: a dedup por lados (reto/curva repetem) tem que guardar o mais barato
      for (let k = 0; k < 4; k++) {
        const r = (r0 + k) % 4
        if (p.fixa && r !== r0) continue
        const ls = lados(p.tipo, r); const chave = ls.slice().sort().join(); if (!ls.includes(entrada) || vistos.has(chave)) continue; vistos.add(chave)
        const c = (r - r0 + 4) % 4; giros.set(i, c); segue(i, ls, entrada, custo + c); giros.delete(i)
      }
    }
    segue(ini, lados('nucleo', P[ini].rot || 0), -1, 0)
    return melhor.giros ? [...melhor.giros].filter(([, c]) => c > 0) : null
  }
  window.__wkDiferencas = async () => {
    const caso = window.__wkCaso('.ldj-dif'); const { DIFERENCAS } = await import('/src/pages/games/LDI/jogos/diferencas/dados.js')
    return DIFERENCAS[caso].pontos.map(p => ({ x: p.x, y: p.y }))
  }
  window.__wkTecla = tecla

  // ---------- teclado/controle: navegar por foco e levar a lupa ----------
  const assinatura = a => !a || a === document.body ? 'corpo' : `${a.tagName}.${a.className}.${(a.textContent || '').trim().slice(0, 20)}.${Math.round(a.getBoundingClientRect().left)}.${Math.round(a.getBoundingClientRect().top)}`
  // onde está o foco em relação ao alvo e que setas tentar (da mais provável pra menos)
  window.__wkFoco = el => {
    const a = document.activeElement
    if (a === el) return { ok: true }
    if (!a || a === document.body) return { ok: false, sig: 'corpo', dirs: ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'] }
    const r = el.getBoundingClientRect(), A = a.getBoundingClientRect()
    const dx = r.left + r.width / 2 - (A.left + A.width / 2), dy = r.top + r.height / 2 - (A.top + A.height / 2)
    const h = dx > 0 ? 'ArrowRight' : 'ArrowLeft', v = dy > 0 ? 'ArrowDown' : 'ArrowUp'
    const dirs = Math.abs(dy) >= Math.abs(dx) ? [v, h] : [h, v]
    dirs.push(v === 'ArrowDown' ? 'ArrowUp' : 'ArrowDown', h === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight')
    return { ok: false, sig: assinatura(a), dirs }
  }
  // leva a lupa (mouse virtual do Panorama) até (px,py) em % da cena, só com setas/direcional
  const PADSET = { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 }
  window.__wkLupaPara = async (px, py, via, limiteMs = 30000) => {
    const solta = {}
    const seta = (k, sim) => {
      if (!!solta[k] === sim) return; solta[k] = sim
      if (via === 'controle') window.__padApertar?.(PADSET[k], sim)
      else window.dispatchEvent(new KeyboardEvent(sim ? 'keydown' : 'keyup', { key: k, bubbles: true, cancelable: true }))
    }
    const todasSoltas = () => Object.keys(solta).forEach(k => seta(k, false))
    const quadros = n => new Promise(ok => { const f = () => (--n <= 0 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f) })
    const t0 = performance.now(), TOL = 1.5
    while (performance.now() - t0 < limiteMs) {
      const lupa = document.querySelector('.ldj-pano__lupa')
      if (!lupa) { todasSoltas(); return { ok: false, motivo: 'sem-lupa' } }
      const x = parseFloat(lupa.style.left), y = parseFloat(lupa.style.top)
      const dx = px - x, dy = py - y
      if (Math.abs(dx) <= TOL && Math.abs(dy) <= TOL) { todasSoltas(); await quadros(6); return { ok: true, x, y } }
      const longe = Math.max(Math.abs(dx), Math.abs(dy)) > 6
      const eixos = [['ArrowRight', 'ArrowLeft', dx], ['ArrowDown', 'ArrowUp', dy]]
      if (longe) { // longe: segura as setas e confere a cada 2 quadros
        for (const [mais, menos, d] of eixos) { const a = Math.abs(d) > 4; seta(mais, a && d > 0); seta(menos, a && d < 0) }
        await quadros(2)
      } else { // perto: um toquinho de 2 quadros no eixo mais longe e espera a lupa assentar
        todasSoltas(); await quadros(2)
        const [mais, menos, d] = Math.abs(dx) >= Math.abs(dy) ? eixos[0] : eixos[1]
        seta(d > 0 ? mais : menos, true); await quadros(1); todasSoltas(); await quadros(3)
      }
    }
    todasSoltas(); const l = document.querySelector('.ldj-pano__lupa'); return { ok: false, motivo: 'tempo', alvo: [Math.round(px), Math.round(py)], lupa: l ? [Math.round(parseFloat(l.style.left)), Math.round(parseFloat(l.style.top))] : null, rolo: Math.round(document.querySelector('.ldj-pano__rolo')?.scrollLeft || 0), bloqueio: ['.ldj-pista', '.ld-pausa', '.ld-opcoes', '.ld-decisao', '.ld-deslize'].filter(q => document.querySelector(q)), modo: document.documentElement.className.match(/ld-\w+/g), foco: String(document.activeElement?.className).slice(0, 30), lupas: document.querySelectorAll('.ldj-pano__lupa').length, panoramas: document.querySelectorAll('.ldj-pano').length }
  }
  // leva o seletor da lupa pros botões do jogo (segura ↓ até passar da borda de baixo)
  window.__wkLupaBaixo = (via, limiteMs = 20000) => new Promise(fim => {
    const noBotao = () => !!document.activeElement?.closest?.('.ldj__acoes')
    const seta = sim => { if (via === 'controle') window.__padApertar?.(13, sim); else window.dispatchEvent(new KeyboardEvent(sim ? 'keydown' : 'keyup', { key: 'ArrowDown', bubbles: true, cancelable: true })) }
    if (noBotao() || !document.querySelector('.ldj-pano.tem-lupa') || document.querySelector('.ldj-pista')) return fim(noBotao())
    const t0 = performance.now(); seta(true)
    const passo = () => {
      if (noBotao()) { seta(false); return setTimeout(() => fim(true), 150) }
      if (performance.now() - t0 > limiteMs || !document.querySelector('.ldj-pano.tem-lupa')) { seta(false); return fim(false) }
      requestAnimationFrame(passo)
    }
    requestAnimationFrame(passo)
  })
  // % da cena (do Panorama) do centro de um elemento (ou de um ponto relativo a ele)
  window.__wkEmCena = (el, rx = 0.5, ry = 0.5) => {
    const cena = el.closest('.ldj-pano__cena'); if (!cena) return null
    const c = cena.getBoundingClientRect(), r = el.getBoundingClientRect()
    return { x: (r.left + r.width * rx - c.left) / c.width * 100, y: (r.top + r.height * ry - c.top) / c.height * 100 }
  }
})()
