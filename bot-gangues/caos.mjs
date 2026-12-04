// QA de caos do LDI Gangues (Isaias, 02/12/2026: "tentando quebrar o jogo fazendo
// várias coisas inesperadas, testando mesmo o game, não apenas seguir o caminho esperado").
// Liga com CAOS=0.3 (chance por ciclo do jogar()). Cada ação inesperada é seguida de
// uma checagem de invariantes do save/tela; o que quebrar vira bug no RELATORIO.md.
// O bot depois volta pro caminho normal sozinho (resolverModais / reentrada).

const TECLAS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'e', 'Enter', ' ', 'Escape', 'm', 'b', 'i', 'f', 'Tab', '1', '2', '3', '4', '5', '9', 'x', 'q', 'Backspace']
const sorteia = a => a[Math.floor(Math.random() * a.length)]
const sleep = ms => new Promise(r => setTimeout(r, ms))

export function criarCaos({ page, ctx, estado, note, bug, marco, shot, recuperar, vis, resolverModais }) {
  const cont = {}
  let ultimo = null // estado depois da última checagem boa

  // ---------- invariantes ----------
  async function checar(acao, antes) {
    const s = await estado().catch(e => ({ erro: e.message }))
    if (s.erro) { if (/is not a function|destroyed|navigation/.test(s.erro)) return 'recarregou'; await bug('caos-estado', `${acao}: não deu pra ler o estado (${s.erro.slice(0, 120)})`); return }
    const ruim = []
    if (!Number.isFinite(s.grana) || s.grana < 0) ruim.push(`grana inválida: ${s.grana}`)
    if (!Number.isFinite(s.rep)) ruim.push(`rep inválida: ${s.rep}`)
    if (!Number.isFinite(s.divida) || s.divida < 0) ruim.push(`dívida inválida: ${s.divida}`)
    if (!Number.isFinite(s.nivel)) ruim.push(`nível inválido: ${s.nivel}`)
    for (const m of s.membros || []) if (!Number.isFinite(m.pv) || m.pv < 0 || m.pv > m.pvMax) ruim.push(`${m.nome}: pv ${m.pv}/${m.pvMax}`)
    const inv = await page.evaluate(() => window.__ganguesStore?.getState?.().inventario || {}).catch(() => ({}))
    for (const [k, v] of Object.entries(inv)) if (!Number.isInteger(v) || v < 0) ruim.push(`inventário ${k} = ${v}`)
    const pos = await page.evaluate(() => { const p = document.querySelector('.gang-world-player'), w = document.querySelector('.gang-cena-world'); if (!p || !w) return null; return { x: parseFloat(p.style.left), y: parseFloat(p.style.top), w: parseFloat(w.style.width), h: parseFloat(w.style.height) } }).catch(() => null)
    if (pos && [pos.x, pos.y].every(Number.isFinite) && (pos.x < -40 || pos.y < -40 || pos.x > pos.w + 40 || pos.y > pos.h + 40)) ruim.push(`boneco fora do mapa: ${Math.round(pos.x)},${Math.round(pos.y)} em ${pos.w}x${pos.h}`)
    if (antes) {
      const perdeu = antes.resolvidos.filter(r => !s.resolvidos.includes(r))
      if (perdeu.length) ruim.push(`perdeu progresso: ${perdeu.join(', ')}`)
      if (s.nivel < antes.nivel - 1) ruim.push(`nível caiu ${antes.nivel} → ${s.nivel}`)
    }
    // tela em branco: nada do jogo montado
    const algo = await page.evaluate(() => Boolean(document.querySelector('.gang-page, .gang-titulo, .gang-clube, .gang-fim, .gang-cena-worldpage, .gang-combat'))).catch(() => true)
    if (!algo) ruim.push('tela vazia (nenhuma tela do jogo montada)')
    if (ruim.length) await bug('caos', `${acao}: ${ruim.join(' · ')}`)
    else ultimo = s
  }

  // ---------- ações inesperadas ----------
  const ACOES = {
    // Amassa o teclado: teclas do jogo e lixo, rápido, segurando algumas.
    async esmagarTeclas() {
      for (let i = 0; i < 40; i++) {
        const k = sorteia(TECLAS)
        if (Math.random() < 0.2) { await page.keyboard.down(k); await sleep(80 + Math.random() * 300); await page.keyboard.up(k) }
        else await page.keyboard.press(k)
        await sleep(Math.random() * 60)
      }
    },
    // Abre e fecha menu, bolsa e ficha em sequência rápida (estado de modal empilhado).
    async menusRapidos() {
      for (const k of ['m', 'Escape', 'i', 'f', 'Escape', 'Tab', 'm', 'i', 'Escape', 'Escape', 'f', 'm', 'Escape', 'Escape']) { await page.keyboard.press(k); await sleep(60) }
    },
    // F5 no meio de qualquer coisa: o save tem que voltar igual.
    async recarregar() {
      await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {})
      return 'recarregou'
    },
    // Internet cai por alguns segundos e volta.
    async semInternet() {
      await ctx.setOffline(true); await ACOES.esmagarTeclas(); await sleep(4000 + Math.random() * 4000); await ctx.setOffline(false); await sleep(1500)
    },
    // Janela muda de tamanho no meio (celular pequeno, deitado, PC) e volta.
    async redimensionar() {
      const orig = page.viewportSize()
      for (const v of [{ width: 360, height: 640 }, { width: 1280, height: 720 }, { width: 960, height: 540 }, { width: 320, height: 568 }]) { await page.setViewportSize(v); await sleep(700) }
      if (orig) await page.setViewportSize(orig)
      await sleep(500)
    },
    // Aba vai pro fundo (celular bloqueou a tela / trocou de app) e volta.
    async abaEscondida() {
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch(() => {})
      await sleep(5000 + Math.random() * 5000)
      await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {})
      await cdp.detach().catch(() => {}); await sleep(800)
    },
    // Botão voltar do navegador e avançar.
    async voltarNavegador() {
      await page.goBack({ timeout: 5000 }).catch(() => {}); await sleep(1500)
      await page.goForward({ timeout: 5000 }).catch(() => {}); await sleep(1500)
      if (!page.url().includes('/games/ldi-gangues')) { await page.goto(page.url().replace(/\/games.*$|\/?$/, '') + '/games/ldi-gangues').catch(() => {}); return 'recarregou' }
    },
    // Clica sem parar em qualquer botão visível que não seja destrutivo.
    async cliquesAleatorios() {
      for (let i = 0; i < 12; i++) {
        const bs = page.locator('button:visible, [role="button"]:visible')
        const n = await bs.count().catch(() => 0); if (!n) break
        const b = bs.nth(Math.floor(Math.random() * n))
        const txt = ((await b.innerText({ timeout: 500 }).catch(() => '')) + ' ' + ((await b.getAttribute('class').catch(() => '')) || '')).toLowerCase()
        if (/apagar|delete|excluir|sair da conta|logout|vender|mete o p|abandon|resetar|crie|criar conta|saida|sa[ií]da|bairro|mapa|celular|controle|idioma|language|english|español|portugu|\b(pt|en|es)\b/.test(txt)) continue
        await b.click({ timeout: 800, force: Math.random() < 0.3 }).catch(() => {})
        if (Math.random() < 0.3) await b.dblclick({ timeout: 800 }).catch(() => {})
        await sleep(150 + Math.random() * 300)
      }
    },
    // Anda pra todos os lados contra paredes, interagindo no meio do caminho.
    async andarDoido() {
      for (let i = 0; i < 12; i++) {
        const k = sorteia(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
        await page.keyboard.down(k); if (Math.random() < 0.4) await page.keyboard.press('e'); await sleep(200 + Math.random() * 900); await page.keyboard.up(k)
      }
    },
    // Mouse: clica em pontos aleatórios do mundo e arrasta (analógico de toque no modo mouse).
    async mouseDoido() {
      const v = page.viewportSize() || { width: 432, height: 768 }
      for (let i = 0; i < 8; i++) {
        const x = Math.random() * v.width, y = Math.random() * v.height
        await page.mouse.move(x, y); await page.mouse.down()
        await page.mouse.move(x + (Math.random() - 0.5) * 200, y + (Math.random() - 0.5) * 200, { steps: 6 })
        await sleep(200 + Math.random() * 600); await page.mouse.up()
      }
      await page.keyboard.press('ArrowUp') // devolve o modo teclado
    },
  }
  const NOMES = Object.keys(ACOES)

  async function rodada(motivo = '') {
    // Foto do estado LOGO antes da ação (antes usava a última checagem boa, de vários ciclos atrás → falso 'save mudou').
    const antes = await estado().catch(() => null) || ultimo
    const nome = sorteia(NOMES)
    cont[nome] = (cont[nome] || 0) + 1
    note(`🌀 caos: ${nome}${motivo ? ' (' + motivo + ')' : ''}`)
    let r
    try { r = await ACOES[nome]() } catch (e) { note(`caos ${nome} lançou: ${e.message.slice(0, 120)}`) }
    await sleep(1200)
    if (r === 'recarregou' || await page.evaluate(() => typeof window.__botEstado !== 'function').catch(() => true)) { await recuperar(); await sleep(1500) }
    // Volta pra rua limpa: Esc NÃO serve (na rua o Esc ABRE o menu). Fecha o menu pelo botão
    // e deixa as outras janelas pro tratamento normal do bot (resolverModais).
    for (let i = 0; i < 6; i++) {
      if (await vis('.gang-menu__painel').catch(() => false)) { await page.locator('.gang-menu__fechar').first().click({ timeout: 1500 }).catch(() => {}); await sleep(400); continue }
      // janela de fora do jogo (ex.: QR do celular como controle) — fecha pelo botão
      const fechar = page.locator('[role="dialog"] button, [aria-modal="true"] button, .gcc-painel button').filter({ hasText: /^Fechar$/ }).first()
      if (await fechar.count().catch(() => 0)) { await fechar.click({ timeout: 1500 }).catch(() => {}); await sleep(400); continue }
      break
    }
    await resolverModais(60e3).catch(() => {})
    const c = await checar(nome, antes)
    if (c === 'recarregou') { await recuperar(); await checar(nome + ' (depois de reentrar)', antes) }
    // depois de recarregar o save tem que estar idêntico ao de antes (grana e progresso)
    if (r === 'recarregou' && antes) {
      const s = await estado().catch(() => null)
      if (s && (s.grana !== antes.grana || s.resolvidos.length !== antes.resolvidos.length)) await bug('caos-save', `${nome}: save mudou ao recarregar (grana ${antes.grana} → ${s.grana}, feitos ${antes.resolvidos.length} → ${s.resolvidos.length})`)
    }
    if (await vis('.gang-world-player').catch(() => false)) await shot('caos_' + nome)
  }

  const resumo = () => Object.entries(cont).map(([k, v]) => `${k} ×${v}`).join(', ')
  return { rodada, checar, resumo }
}
