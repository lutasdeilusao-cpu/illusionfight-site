// LDI Controller — celular vira teclas (pra jogos que navegam por teclado).
// Cada jogo passa o mapa de botões e as funções dele de apertar/soltar.
// O analógico vira setas: UMA seta por empurrada, mesmo segurando (Isaias,
// 04/12: segurar não pode sair rodando o menu). Pra andar outra, volta o
// analógico pro meio e empurra de novo. Histerese pra diagonal não pular: depois
// que saiu a seta, só volta a valer quando o dedo volta perto do meio.
import { aoBotao, eixoCelular, rotulosController } from './host'

/**
 * @param {object} o
 * @param {string} o.id        nome único (recarga do dev desliga o anterior)
 * @param {Record<string,string>} o.botoes  { A:'Enter', B:'Escape', ... }
 * @param {(k:string)=>void} o.apertar
 * @param {(k:string)=>void} o.soltar
 * @param {()=>void} [o.aoUsar]           ex.: trocar o jogo pro modo controle
 * @param {()=>boolean} [o.setasLigadas]  false = o analógico não vira seta agora (ex.: rua do Gangues)
 * @param {()=>boolean} [o.pausado]       true = ignora tudo (ex.: minigame com controle próprio)
 * @param {(y:number)=>boolean} [o.rolar]   true = está numa tela de leitura: o analógico ROLA (contínuo, y −1..1) em vez de virar seta
 * @param {Record<string,string>} [o.rotulos] nome de cada botão no celular, enquanto este jogo está na tela
 */
export function celularComoTeclas({ id, botoes, apertar, soltar, aoUsar = () => {}, setasLigadas = () => true, pausado = () => false, rotulos = null, rolar = null }) {
  if (typeof window === 'undefined') return () => {}
  const chave = `__ldiCelular_${id}`
  window[chave]?.()
  const segurando = new Set()
  const soltarTudo = () => { for (const k of segurando) soltar(k); segurando.clear() }
  const tira = aoBotao(m => {
    if (m.t === 'soltar-tudo') { soltarTudo(); soltarSeta(); return }
    if (pausado()) return
    const k = botoes[m.b]; if (!k) return
    if (m.d) { if (segurando.has(k)) return; aoUsar(); segurando.add(k); apertar(k) }
    else if (segurando.delete(k)) soltar(k)
  })
  let seta = null
  const soltarSeta = () => { if (seta) soltar(seta); seta = null }
  const ENTRA = 0.5, SAI = 0.3
  let rotulosAtivos = false
  const leitor = setInterval(() => {
    const ativo = !pausado()
    if (rotulos && ativo && !rotulosAtivos) rotulosController(rotulos)
    rotulosAtivos = ativo
    const { x, y } = eixoCelular()
    if (ativo && rolar?.(y)) { soltarSeta(); return }
    const forca = Math.hypot(x, y)
    let k = seta
    if (pausado() || !setasLigadas() || forca < SAI) k = null
    else if (!seta && forca > ENTRA) k = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : (y > 0 ? 'ArrowDown' : 'ArrowUp')
    if (k !== seta) {
      soltarSeta()
      seta = k
      if (k) { aoUsar(); apertar(k) }
    }
  }, 30)
  const desligar = () => { clearInterval(leitor); tira(); soltarTudo(); soltarSeta() }
  window[chave] = desligar
  return desligar
}
