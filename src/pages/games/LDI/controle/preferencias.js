// Preferências do Lendas (interface, nunca progresso): tempo do quadro, vitória
// automática e tamanho do texto. Uma fonte só, lembrada no aparelho; o jogo e
// as Opções leem e escrevem aqui e re-renderizam juntos.
import { useSyncExternalStore } from 'react'

export const TEMPOS = [3, 5, 8]
export const TEXTOS = [1, 1.25, 1.5]
const CHAVES = { tempo: 'ldi-lendas-tempo-quadro', auto: 'ldi-lendas-auto-vitoria', texto: 'ldi-lendas-texto' }
const ler = (k, p) => { try { const v = localStorage.getItem(k); return v === null ? p : v } catch { return p } }

let prefs = {
  tempo: Number(ler(CHAVES.tempo, 5)) || 5,
  auto: ler(CHAVES.auto, '1') !== '0',
  texto: Number(ler(CHAVES.texto, 1)) || 1,
}
const ouvintes = new Set()

function aplicarTexto() {
  if (typeof document === 'undefined') return
  const h = document.documentElement
  h.classList.toggle('ld-texto-125', prefs.texto === 1.25)
  h.classList.toggle('ld-texto-150', prefs.texto === 1.5)
}
aplicarTexto()

export function mudarPref(nome, valor) {
  prefs = { ...prefs, [nome]: valor }
  try { localStorage.setItem(CHAVES[nome], typeof valor === 'boolean' ? (valor ? '1' : '0') : String(valor)) } catch { /* sem storage */ }
  if (nome === 'texto') aplicarTexto()
  ouvintes.forEach(fn => fn())
}
export const proximo = (lista, atual) => lista[(lista.indexOf(atual) + 1) % lista.length]
const assinar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn) }
/** { tempo, auto, texto } — re-renderiza quando muda. */
export const usePreferencias = () => useSyncExternalStore(assinar, () => prefs, () => prefs)
