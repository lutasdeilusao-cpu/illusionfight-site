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
          pista.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerType: 'touch', isPrimary: true }))
        }
      })
      // poder pronto: espera um respiro (aparece na tela) e solta
      // com a Barreira liberada o poder abre a escolha: alterna Impulso e Barreira
      const cartoes = document.querySelectorAll('.lp-escolha-poder .lp-cartao-poder')
      if (cartoes.length) { if (!window.__wkEscolha) window.__wkEscolha = agora; else if (agora - window.__wkEscolha > 1200) { window.__wkEscolha = 0; window.__wkVez = (window.__wkVez || 0) + 1; tocar(cartoes[window.__wkVez % cartoes.length], true) } }
      const poder = document.querySelector('.lp-acionar')
      if (poder) { if (!poderVisto) poderVisto = agora; else if (agora - poderVisto > 900) { poderVisto = 0; tocar(poder, true) } }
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
  // Telhados: toca em Começar e aperta pular/rolar na hora de cada obstáculo
  window.__wkTelhados = async () => {
    const caso = window.__wkCaso('.ldj-tel'); const { FASES } = await import('/src/pages/games/LDI/jogos/telhados/dados.js')
    const fase = FASES[caso]; const comecar = document.querySelector('.ldj-tel .ldj__acoes .lk-botao--principal')
    tocar(comecar, true); const t0 = performance.now()
    for (const o of fase.obstaculos) {
      const cima = o.tipo !== 'varal'
      setTimeout(() => { const z = document.querySelector(`.ldj-tel__zona.${cima ? 'is-cima' : 'is-baixo'}`); if (z) marcar(...centro(z)); tecla('keydown', cima ? 'ArrowUp' : 'ArrowDown') }, Math.max(0, o.t * 1000 - (performance.now() - t0)))
    }
    return fase.duracao
  }
  // Aguentar: levanta a guarda pouco antes de cada impacto e solta logo depois (poupa fôlego)
  window.__wkAguentar = async () => {
    const caso = window.__wkCaso('.ldj-agu'); const { TREINOS } = await import('/src/pages/games/LDI/jogos/aguentar/dados.js')
    const tr = TREINOS[caso]; const bt = document.querySelector('.ldj-agu__guarda')
    tocar(bt); const t0 = performance.now(); const rel = ms => Math.max(0, ms - (performance.now() - t0))
    for (const b of tr.batidas) {
      setTimeout(() => { const g = document.querySelector('.ldj-agu__guarda'); if (g) marcar(...centro(g)); tecla('keydown', ' ') }, rel(b * 1000 - 120))
      setTimeout(() => tecla('keyup', ' '), rel(b * 1000 + 70))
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
      for (let r = 0; r < 4; r++) {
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
})()
