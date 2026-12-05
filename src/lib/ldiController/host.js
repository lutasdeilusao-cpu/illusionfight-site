// LDI Controller — lado do jogo. Uma sala por aba, reutilizável por qualquer jogo.
// O jogo lê `eixoCelular()` (vetor do analógico) e assina `aoBotao(fn)`.
// Enquanto o celular está ligado, o <html> ganha a classe `ldi-celular-controle`
// (o jogo esconde os controles de toque da tela).
import { useSyncExternalStore } from 'react'
import { conectar, novoCodigo } from './conexao'

const ouvintes = new Set()
const botoes = new Set()
let info = { codigo: null, estado: 'desligado', ligado: false, latencia: null }
let conexao = null
let eixo = { x: 0, y: 0 }
let ultimoPing = 0
// rótulos dos botões no celular, por jogo: { A:'Ação', B:'Voltar', Y:'Mochila' } (botão sem rótulo some)
let rotulos = null
let rotulosEnviados = false

function publicar(parcial) {
  info = { ...info, ...parcial }
  document.documentElement.classList.toggle('ldi-celular-controle', info.ligado)
  ouvintes.forEach(fn => fn())
}

function soltarTudo() {
  eixo = { x: 0, y: 0 }
  botoes.forEach(fn => fn({ t: 'soltar-tudo' }))
}

function aoMsg(m) {
  if (m.t === 'eixo') { eixo = { x: +m.x || 0, y: +m.y || 0 }; return }
  if (m.t === 'btn') { botoes.forEach(fn => fn(m)); return }
  if (m.t === 'pong') { const ms = Math.round(performance.now() - m.e); conexao?.enviar({ t: 'lat', ms }); publicar({ latencia: ms, ligado: true }); return }
  if (m.t === 'ola') { if (!rotulosEnviados && rotulos) { conexao?.enviar({ t: 'rotulos', rotulos }); rotulosEnviados = true } publicar({ ligado: true }); return }
  if (m.t === 'saiu') { rotulosEnviados = false; soltarTudo(); publicar({ ligado: false, latencia: null }) }
}

/** Cria a sala (ou devolve a que já existe) e mostra o código. */
export function abrirSalaController() {
  if (conexao) return info.codigo
  const codigo = novoCodigo()
  publicar({ codigo, estado: 'sala', ligado: false })
  conexao = conectar({
    codigo, papel: 'host', onMsg: aoMsg,
    onEstado: estado => {
      if (estado === 'caiu' || estado === 'sala') soltarTudo()
      publicar({ estado, ligado: estado === 'caiu' || estado === 'sala' ? false : info.ligado })
    },
  })
  // mede a latência a cada 2 s
  ultimoPing = setInterval(() => conexao?.enviar({ t: 'ping', e: performance.now() }), 2000)
  return codigo
}

export function fecharSalaController() {
  clearInterval(ultimoPing)
  conexao?.fechar(); conexao = null
  soltarTudo()
  publicar({ codigo: null, estado: 'desligado', ligado: false, latencia: null })
}

/** O jogo diz o nome de cada botão no celular (troca ao mudar de jogo). */
export function rotulosController(r) {
  rotulos = r; rotulosEnviados = false
  conexao?.enviar({ t: 'rotulos', rotulos: r })
}

/** Manda o layout atual pro celular ('rua' | 'menu'). */
export function layoutController(layout) { conexao?.enviar({ t: 'layout', layout }) }

/** Vetor do analógico do celular, x/y em −1..1. */
export const eixoCelular = () => eixo

/** fn({t:'btn', b:'A'|'B'|'Y'|'M'|'cima'|..., d:true|false}) ou {t:'soltar-tudo'} */
export function aoBotao(fn) { botoes.add(fn); return () => botoes.delete(fn) }

const assinar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn) }
const ler = () => info
const SERVIDOR = { codigo: null, estado: 'desligado', ligado: false, latencia: null }
export function useController() { return useSyncExternalStore(assinar, ler, () => SERVIDOR) }

// QA (só em dev): simula o celular sem abrir outro navegador.
// window.__ldiControle({t:'eixo',x,y}) · ({t:'btn',b:'A',d:true})
if (import.meta.env.DEV && typeof window !== 'undefined') window.__ldiControle = m => aoMsg(m)
