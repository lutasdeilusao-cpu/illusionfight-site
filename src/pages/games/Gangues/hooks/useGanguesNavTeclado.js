// Navegação por setas no modo teclado (ver ganguesControle.js). As setas pulam
// pro botão mais próximo naquela direção, em QUALQUER tela do jogo, sem cada
// tela precisar declarar nada; Enter/Espaço apertam o botão em foco (nativo do
// navegador) e o resto dos atalhos segue em useGanguesTeclado.
//
// Escopo: se tem um modal/diálogo aberto, a navegação fica presa dentro dele
// (o último aberto). Na rua/clube sem modal as setas ANDAM com o boneco — aí
// os botões do HUD seguem no Tab e nos atalhos (I, F, B, Esc).
import { useEffect } from 'react'
import { camadaDoTopo, MUNDO } from './useGanguesTeclado'

const FOCAVEIS = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [role="button"], [role="switch"], [role="tab"], [role="option"], [tabindex]:not([tabindex="-1"])'
// o "Voltar" de cada tela (o Esc aperta ele)
const VOLTAR = '.gang-tela__voltar, .gang-album__voltar, [data-nav-voltar]'

const visivel = el => {
  const r = el.getBoundingClientRect()
  if (r.width < 4 || r.height < 4) return false
  if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false
  // fundo que cobre a tela inteira (botão invisível de "fechar ao tocar fora")
  if (r.height >= window.innerHeight * .9) return false
  if (/scrim|fundo|backdrop|-bg|overlay/i.test(String(el.className))) return false
  return true
}


const escopo = camadaDoTopo

// a faixa "sem conta / criar conta" é do site, não do jogo: o seletor nunca cai nela
const candidatos = raiz => [...raiz.querySelectorAll(FOCAVEIS)].filter(el => el.getAttribute('tabindex') !== '-1' && !el.closest('[aria-hidden="true"], [inert], .guest-notice') && visivel(el))

const centro = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r } }

// Próximo botão na direção: mede pelas BORDAS, não pelo centro — um botão
// largo logo abaixo (alinhado com o atual) vence um estreito mais longe pro lado.
// painel que rola (ficha, loja): as setas percorrem ele inteiro antes de sair
const rolo = el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4) return p } return null }
function proximo(atual, lista, dir) {
  const r = rolo(atual)
  return (r && maisPerto(atual, lista.filter(el => r.contains(el)), dir)) || maisPerto(atual, lista, dir)
}
function maisPerto(atual, lista, dir) {
  const a = centro(atual).r
  const vert = dir === 'up' || dir === 'down'
  let melhor = null, nota = Infinity
  for (const el of lista) {
    if (el === atual || atual.contains(el)) continue
    const c = centro(el), r = c.r
    // distância na direção (borda a borda) e desalinhamento no outro eixo (0 se sobrepõe)
    const frente = dir === 'down' ? r.top - a.bottom : dir === 'up' ? a.top - r.bottom : dir === 'right' ? r.left - a.right : a.left - r.right
    if (frente < -4) continue
    const lado = vert ? Math.max(0, Math.max(a.left, r.left) - Math.min(a.right, r.right)) : Math.max(0, Math.max(a.top, r.top) - Math.min(a.bottom, r.bottom))
    const desvio = vert ? Math.abs(c.x - (a.left + a.width / 2)) : Math.abs(c.y - (a.top + a.height / 2))
    const n = Math.max(0, frente) + lado * 3 + desvio * 0.05
    if (n < nota) { nota = n; melhor = el }
  }
  return melhor
}

// ↑/↓ num painel: o próximo/anterior na ordem do menu, pulando os que estão na
// MESMA linha (abas lado a lado, ▲ ▼ Tirar) — esses ficam com ←/→.
const mesmaLinha = (a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > Math.min(A.height, B.height) / 2 }
// Na linha achada, fica na mesma coluna (o mais perto na horizontal): numa
// lista de loja, ↑ do nome vai pro nome de cima, não pro preço.
function naOrdem(atual, lista, dir) {
  const passo = dir === 'down' ? 1 : -1
  let linha = null
  for (let i = lista.indexOf(atual) + passo; i >= 0 && i < lista.length; i += passo) if (!mesmaLinha(atual, lista[i])) { linha = lista[i]; break }
  if (!linha) return null
  const x = centro(atual).x
  return lista.filter(el => el === linha || mesmaLinha(linha, el)).reduce((a, b) => (Math.abs(centro(b).x - x) < Math.abs(centro(a).x - x) ? b : a))
}

// Onde o seletor nasce: marcado > campo de texto > principal > conteúdo da tela >
// faixas de topo (aviso de conta sem login, Opções) só se não tiver mais nada.
// botão principal: o do kit (is-principal) ou a escolha de destaque das conversas (variante 'go')
const PRINCIPAL = '.is-principal, .gdlg-btn--go, .gang-cena-btn--go'
const ehPrincipal = el => el.matches(PRINCIPAL) && !el.disabled
const SECUNDARIOS = '.gang-voltar-btn, .gang-dlg-skip'
// o lugar marcado pela tela, o campo de texto ou o botão principal (ou null)
const preferido = lista =>
  // a tela pode marcar onde o seletor começa (ex.: o card do meio do recrutamento)
  lista.find(el => el.hasAttribute('data-nav-inicio'))
  // tela de nome: o campo de texto (Enter nele já confirma)
  || lista.find(el => el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'search' || !el.type))
  // senão, o botão principal da tela (o que a pessoa ia apertar)
  || lista.find(ehPrincipal)
  || null
// faixa de topo, voltar/fechar/✕: só ganha o seletor se não tiver mais nada
const secundario = el => Boolean(el.closest(SECUNDARIOS)) || /voltar|back|sair|close|fechar|__x/i.test(String(el.className)) || ['✕', '×'].includes(el.textContent.trim())
const primeiro = lista => {
  const melhor = preferido(lista)
  if (melhor) return melhor
  const miolo = lista.filter(el => !secundario(el))
  return ordenar(miolo.length ? miolo : lista)
}
const ordenar = lista => [...lista].sort((a, b) => { const A = centro(a), B = centro(b); return Math.abs(A.y - B.y) > 8 ? A.y - B.y : A.x - B.x })[0]

const DIRS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' }

export default function useGanguesNavTeclado(ativo) {
  useEffect(() => {
    if (!ativo) return
    const onKey = e => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
      // Enter/Espaço num "botão" que não é <button> (div com role=button): o
      // navegador não clica sozinho — clica aqui.
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        const f = document.activeElement
        if (f && f.matches?.('[role="button"], [role="option"], [role="tab"]') && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); f.click() }
        return
      }
      // Esc numa folha por cima de outra tela (ficha do item na loja, peça na
      // ficha, talento): fecha só a folha, não a tela de trás junto
      if (e.key === 'Escape' && !e.repeat) {
        const scrim = escopo()?.querySelector(':scope.rua-folha > .rua-folha__scrim')
        if (scrim) { e.preventDefault(); e.stopImmediatePropagation(); scrim.click() }
        return
      }
      // Tab roda só dentro do jogo (do modal aberto, se tiver): no fim volta pro
      // primeiro, em vez de sair pra barra do navegador. Na rua sem nada
      // aberto (e no menu, na bolsa e na ficha dela) o Tab é a mochila (GanguesCena).
      if (e.key === 'Tab') {
        const camada = escopo()
        if (document.querySelector(MUNDO) && (!camada || camada.closest('.gang-menu__painel, .gang-cena-modal'))) return
        const lista = candidatos(camada || document.body)
        if (!lista.length) return
        const i = lista.indexOf(document.activeElement)
        const alvo = i < 0 ? primeiro(lista) : lista[(i + (e.shiftKey ? -1 : 1) + lista.length) % lista.length]
        e.preventDefault(); e.stopImmediatePropagation()
        alvo.focus({ focusVisible: true }); alvo.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
        return
      }
      const dir = DIRS[e.key.toLowerCase()]
      if (!dir) return
      // minigame que anda com as setas (labirinto, infiltração, quebra-cabeça): as setas são dele
      if (document.querySelector('[data-usa-setas]')) return
      const foco = document.activeElement
      // campos que usam as setas pra si: ←/→ no texto e no slider ficam com eles
      if (foco && (dir === 'left' || dir === 'right') && (foco.tagName === 'TEXTAREA' || (foco.tagName === 'INPUT' && foco.type !== 'checkbox' && foco.type !== 'radio' && foco.type !== 'button'))) return
      if (foco?.tagName === 'SELECT' || foco?.tagName === 'TEXTAREA') return
      let camada = escopo()
      if (!camada && document.querySelector(MUNDO)) return
      const raiz = camada || document.body
      const lista = candidatos(raiz)
      if (!lista.length) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const dentro = foco && foco !== document.body && raiz.contains(foco) && lista.includes(foco)
      // Dentro de painel/modal (menu da luta, ficha, conversa): ↑/↓ seguem a
      // ORDEM do menu (Atacar → Talento → Item → Automático → Ajustar — Isaias,
      // 10/11/2026); ←/→ vão pro vizinho do lado. Na tela solta, tudo espacial.
      const emOrdem = camada && (dir === 'up' || dir === 'down')
      const alvo = !dentro ? primeiro(lista) : emOrdem ? naOrdem(foco, lista, dir) : proximo(foco, lista, dir)
      if (!alvo) return
      escolhaDoVigia = null
      alvo.focus({ focusVisible: true })
      alvo.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
    // Seletor sempre visível: tela nova ou modal novo sem nada em foco (o
    // botão focado sumiu, abriu um diálogo por cima) → foca o primeiro botão.
    // Na rua sem modal não mexe (o foco num botão do HUD roubaria o Enter).
    let escolhaDoVigia = null, ultimaCamada = null, chamaram = new Set()
    const vigia = setInterval(() => {
      const foco = document.activeElement
      const camada = escopo()
      const fechou = ultimaCamada && ultimaCamada !== camada
      ultimaCamada = camada
      if (!camada && document.querySelector(MUNDO)) return
      const raiz = camada || document.body
      const lista = candidatos(raiz)
      // botão que chama o seletor quando aparece (a bolinha da luta na vez do
      // jogador, o "sair do automático"): sem camada por cima, vai pra ele
      const chamando = lista.filter(el => el.hasAttribute('data-nav-chama'))
      const novo = chamando.find(el => !chamaram.has(el))
      chamaram = new Set(chamando)
      if (novo && !camada) { escolhaDoVigia = novo; focando = true; novo.focus({ focusVisible: true, preventScroll: true }); focando = false; return }
      if (foco && foco !== document.body && raiz.contains(foco)) {
        // o vigia escolheu algo de passagem (o botão principal estava sumido
        // numa animação) e ele voltou: devolve o seletor pro principal
        // (ou o conteúdo terminou de entrar e o primeiro de verdade é outro)
        const inicio = foco === escolhaDoVigia ? primeiro(lista) : null
        if (foco === escolhaDoVigia && inicio && inicio !== foco) { escolhaDoVigia = inicio; focando = true; inicio.focus({ focusVisible: true, preventScroll: true }); focando = false }
        return
      }
      if (!lista.length) return
      // fechou um diálogo/menu: o seletor volta pro botão que o abriu
      const volta = fechou && vistos.findLast(el => el.isConnected && lista.includes(el))
      // o botão selecionado sumiu no meio do painel (vendeu o último, usou o
      // item): o seletor fica no vizinho de onde ele estava, não volta pro topo
      const vizinho = !volta && camada && ondeEstava?.camada === camada && lista.reduce((a, b) => (dist(b) < dist(a) ? b : a))
      // voltou de uma TELA (Esc/Voltar): o seletor volta no botão que levou até ela
      const deVolta = !volta && !vizinho && !camada && apertado && lista.find(el => assinatura(el) === apertado)
      if (deVolta) apertado = null
      const alvo = volta || vizinho || deVolta || primeiro(lista)
      escolhaDoVigia = volta || vizinho || deVolta ? null : alvo
      focando = true
      alvo.focus({ focusVisible: true, preventScroll: !vizinho })
      focando = false
    }, 350)
    // últimos botões que o JOGADOR selecionou (não os que o vigia escolheu de
    // passagem), pra devolver o seletor quando a camada de cima fecha
    const vistos = []
    let focando = false
    // último botão de tela apertado (fora de diálogo), pela "cara" dele — a tela
    // remonta, então o elemento é outro; acha o de mesma classe e texto
    let apertado = null
    const assinatura = el => `${el.tagName}|${[...el.classList].filter(c => !/^(gang-nav-|is-)/.test(c)).sort().join('.')}|${el.textContent.trim().slice(0, 30)}`
    const aoApertar = e => { const b = e.target?.closest?.(FOCAVEIS); if (b && !b.matches(VOLTAR) && !escopo()) apertado = assinatura(b) }
    let ondeEstava = null
    const dist = el => { const c = centro(el); return Math.hypot(c.x - ondeEstava.x, c.y - ondeEstava.y) }
    const lembrar = e => {
      if (e.target?.matches?.(FOCAVEIS)) { const c = centro(e.target); ondeEstava = { camada: escopo(), x: c.x, y: c.y } }
      if (!focando && e.target?.matches?.(FOCAVEIS)) { vistos.push(e.target); if (vistos.length > 12) vistos.shift() } }
    // Marca visual própria (classe), além do :focus — o contorno aparece mesmo
    // quando o navegador não pinta o foco (janela sem foco, foco programático).
    let marcado = null
    const marcar = () => {
      const f = document.activeElement
      // na rua sem nada aberto o Enter é do jogo (useGanguesTeclado): botão do
      // HUD que ficou com o foco do mouse não ganha a marca do Enter
      const naRua = document.querySelector(MUNDO) && !escopo()
      const alvo = !naRua && f && f !== document.body && f.matches?.(FOCAVEIS) ? f : null
      // (o React reescreve o className ao re-renderizar: confere se a marca ainda está lá)
      if (alvo === marcado && (!alvo || alvo.classList.contains('gang-nav-sel'))) return
      marcado?.classList.remove('gang-nav-sel', 'gang-nav-rel', 'gang-nav-topo')
      marcado = alvo
      marcado?.classList.add('gang-nav-sel')
      // o ícone do Enter (kit.css) se ancora no botão: precisa dele posicionado
      if (marcado && getComputedStyle(marcado).position === 'static') marcado.classList.add('gang-nav-rel')
      // botão colado no topo da tela: o ícone vai pro canto de baixo, senão corta
      marcado?.classList.toggle('gang-nav-topo', marcado.getBoundingClientRect().top < 14)
    }
    const tique = setInterval(marcar, 120)
    document.addEventListener('focusin', marcar)
    document.addEventListener('focusin', lembrar)
    document.addEventListener('click', aoApertar, true)
    document.addEventListener('focusout', marcar)
    // Esc que ninguém usou: aperta o "Voltar" da camada da frente (a pergunta
    // marca o "Não" com data-nav-voltar) ou, sem camada e fora da rua, o da
    // tela — Esc volta um nível em todo lugar.
    const onEsc = e => {
      if (e.key !== 'Escape' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      setTimeout(() => {
        if (e.defaultPrevented) return
        const camada = escopo()
        if (!camada && document.querySelector(MUNDO)) return
        const voltar = [...(camada || document).querySelectorAll(VOLTAR)].find(visivel)
        voltar?.click()
      })
    }
    window.addEventListener('keydown', onEsc)
    window.addEventListener('keydown', onKey, { capture: true })
    return () => {
      window.removeEventListener('keydown', onEsc)
      clearInterval(vigia); clearInterval(tique); document.removeEventListener('focusin', marcar); document.removeEventListener('focusin', lembrar); document.removeEventListener('click', aoApertar, true); document.removeEventListener('focusout', marcar); marcado?.classList.remove('gang-nav-sel', 'gang-nav-rel', 'gang-nav-topo'); window.removeEventListener('keydown', onKey, { capture: true }) }
  }, [ativo])
}
