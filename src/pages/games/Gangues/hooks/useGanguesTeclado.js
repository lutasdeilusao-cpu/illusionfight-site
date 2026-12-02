// Teclado do LDI Gangues (Isaias, 01/10/2026: "temos que dar suporte ao
// teclado pra movimento e ações porque vamos lançar na Steam"). O movimento
// (setas/WASD) mora em useGanguesCenaMovimento; aqui ficam as AÇÕES.
//
// MAPA DE TECLAS (o mesmo em todo o jogo):
//   E · Enter · Espaço — interagir / confirmar / avançar a fala
//   Esc                — fechar / voltar / pular a fala; na rua, abre o menu
//   M                  — menu (na rua)
//   1–9                — escolher a opção N (conversa, menu da luta, talento)
//   A                  — atacar (na luta)
//   B                  — liga/desliga a briga automática (na rua)
//   Tab · I            — mochila · F — ficha da tropa (na rua)
// Padrão de mercado (WASD, E interage, Esc pausa, Tab inventário); o controle
// segue Xbox/PS: A/✕ confirma, B/○ volta, Y/△ mochila, Start/Options menu.
// Tab + Enter continuam valendo em qualquer botão (o foco aparece com o
// contorno ciano — ver styles/teclado.css).
import { useEffect, useRef } from 'react'

// Camadas que ficam por cima da tela (a de cima recebe o teclado). As que são
// só o fundo escuro (irmão do cartão) contam pelo pai.
export const MODAIS = '[role="dialog"], [aria-modal="true"], .gang-cena-modal, .gang-modes-party-modal, .gang-world__pergunta-bg, .gang-aviso-conta, .gang-dlg-stage, .gang-tip-overlay, .gang-dados-rodada, .gang-orb-panel, .gang-opcoes'
export const FUNDOS = '.gang-story-vs-bg, .gang-esc-bg'
// telas onde o boneco anda (setas/WASD andam, sem seletor)
export const MUNDO = '.gang-cena-worldpage, .gang-clube'
const aberta = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && (!el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) }
/** A camada aberta mais de cima (a última na ordem do documento), ou null. */
export function camadaDoTopo() {
  const camadas = [...document.querySelectorAll(MODAIS), ...[...document.querySelectorAll(FUNDOS)].map(f => f.parentElement)].filter(Boolean).filter(aberta)
  if (!camadas.length) return null
  camadas.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  return camadas[camadas.length - 1]
}
const BOTAO = 'button, a[href], [role="button"], [role="switch"], [role="tab"], [role="option"]'

const digitando = el => el && ((el.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(el.type)) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

/** Normaliza a tecla: 'enter', 'escape', ' ' → 'espaco', 'e', '1'… */
export const teclaDe = e => (e.key === ' ' ? 'espaco' : e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase())

/** Liga um mapa { tecla: fn } enquanto `ativo`. A fn recebe o evento e pode
 *  devolver `false` pra deixar a tecla seguir (não consumir). Atalho com
 *  tecla modificadora (Ctrl/Alt/Meta) nunca dispara — não briga com o
 *  navegador. `prioridade` alta = escuta antes (um modal por cima da cena). */
export default function useGanguesTeclado(mapa, ativo = true, prioridade = 0) {
  const mapaRef = useRef(mapa)
  mapaRef.current = mapa
  useEffect(() => {
    if (!ativo) return
    const onKey = e => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (digitando(e.target)) return
      const tecla = teclaDe(e)
      // Enter/Espaço com um botão selecionado aperta ESSE botão, desde que ele
      // esteja na camada da frente (diálogo, aviso, modal) — o seletor manda.
      // Botão de uma tela de TRÁS não: aí quem está na frente recebe a tecla.
      // Na rua sem nada aberto não tem seletor: um botão que ficou com o foco (o
      // mouse passou ou clicou nele — HUD, "Criar conta") não rouba o Enter — vai pro jogo.
      if ((tecla === 'enter' || tecla === 'espaco') && document.documentElement.classList.contains('gang-teclado') && e.target?.matches?.(BOTAO)) {
        const topo = camadaDoTopo()
        if (topo ? topo.contains(e.target) : !document.querySelector(MUNDO)) return
        if (!topo) e.target.blur()
      }
      const fn = mapaRef.current[tecla] || (/^[1-9]$/.test(tecla) && mapaRef.current.numero)
      if (!fn) return
      const r = fn(e, tecla)
      if (r === false) return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    // captura: quem tem prioridade maior registra primeiro e consome a tecla
    window.addEventListener('keydown', onKey, { capture: prioridade > 0 })
    return () => window.removeEventListener('keydown', onKey, { capture: prioridade > 0 })
  }, [ativo, prioridade])
}

/** Clica no N-ésimo (1 = primeiro) botão habilitado dentro de `raiz`. */
export function clicarOpcao(raiz, seletor, n) {
  const botoes = [...(raiz?.querySelectorAll(seletor) || [])].filter(b => !b.disabled)
  const b = botoes[n - 1]
  if (!b) return false
  b.click()
  return true
}
