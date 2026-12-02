// Orientação na rua (no lugar do radar):
// • câmera de objetivo novo — quando o próximo objetivo da cena muda (o jogador
//   fechou um desafio e voltou pra rua), a câmera desliza até ele, mostra o
//   nome e volta pro boneco. Uma vez por objetivo (guardado por cena no
//   localStorage, é preferência de interface); qualquer toque/tecla pula.
// • botão de dica — só aparece quando o jogador fica GUIA_EMPACOU_MS sem fechar
//   nada; tocado, mostra uma seta na borda da tela pro lado do objetivo.
import { useCallback, useEffect, useRef, useState } from 'react'

const IDA_MS = 1900, VOLTA_MS = 1300
export const GUIA_EMPACOU_MS = 3 * 60 * 1000
const SETA_MS = 4000

const chave = cenaId => `ldi-gangues-guia-${cenaId}`
// Convidado: só na memória da página (o progresso dele também some ao recarregar).
const convidado = cenaId => String(cenaId).endsWith(':guest')
const vistosConvidado = new Map()
function lerVistos(cenaId) { if (convidado(cenaId)) return new Set(vistosConvidado.get(cenaId) || []); try { return new Set(JSON.parse(localStorage.getItem(chave(cenaId)) || '[]')) } catch { return new Set() } }
function gravarVistos(cenaId, vistos) { if (convidado(cenaId)) { vistosConvidado.set(cenaId, [...vistos]); return } try { localStorage.setItem(chave(cenaId), JSON.stringify([...vistos])) } catch { /* sem storage: só nesta sessão */ } }

/** `alvoRef.current` = { id, nome, pos } do próximo objetivo (ou null);
 *  `progresso` = nº de pontos fechados (muda quando o jogador avança);
 *  `ativo` = na rua, sem intro/modal/fade. */
export default function useGanguesGuiaObjetivo({ cenaId, alvoRef, progresso, ativo }) {
  const focoRef = useRef(null)
  const [mostrando, setMostrando] = useState(null) // nome do objetivo sendo mostrado
  const [empacou, setEmpacou] = useState(false)
  const [setaAte, setSetaAte] = useState(0)
  const ultimoProgresso = useRef(Date.now())

  const terminar = useCallback(() => {
    focoRef.current = null; focoRef.voltando = true; setMostrando(null)
  }, [])

  // Câmera de objetivo novo.
  useEffect(() => {
    const alvo = alvoRef.current
    if (!ativo || !cenaId || !alvo?.pos || mostrando) return
    const vistos = lerVistos(cenaId)
    if (vistos.has(alvo.id)) return
    vistos.add(alvo.id); gravarVistos(cenaId, vistos)
    focoRef.current = alvo.pos; setMostrando(alvo.nome)
  })
  // A ida e a volta da câmera vivem no MESMO efeito que vê o `mostrando`: se a
  // tela remontar ou re-renderizar no meio (troca de idioma), os timers são
  // refeitos — nunca fica o letreiro preso com o boneco travado.
  useEffect(() => {
    if (!mostrando) return
    const ida = setTimeout(() => { focoRef.current = null; focoRef.voltando = true }, IDA_MS)
    const fim = setTimeout(() => setMostrando(null), IDA_MS + VOLTA_MS)
    return () => { clearTimeout(ida); clearTimeout(fim) }
  }, [mostrando])

  // Qualquer tecla ou toque pula a câmera.
  useEffect(() => {
    if (!mostrando) return
    const pular = () => terminar()
    window.addEventListener('keydown', pular, true); window.addEventListener('pointerdown', pular, true)
    return () => { window.removeEventListener('keydown', pular, true); window.removeEventListener('pointerdown', pular, true) }
  }, [mostrando, terminar])

  // Empacou: muito tempo sem fechar nada → aparece o botão de dica.
  useEffect(() => { ultimoProgresso.current = Date.now(); setEmpacou(false) }, [progresso])
  useEffect(() => {
    const id = setInterval(() => { if (ativo && alvoRef.current && Date.now() - ultimoProgresso.current > GUIA_EMPACOU_MS) setEmpacou(true) }, 5000)
    return () => clearInterval(id)
  }, [ativo, alvoRef])

  const [, tick] = useState(0)
  const mostrarSeta = useCallback(() => { setSetaAte(Date.now() + SETA_MS); setTimeout(() => tick(n => n + 1), SETA_MS + 50) }, [])
  return { focoRef, mostrando, empacou, setaAtiva: Date.now() < setaAte, mostrarSeta }
}
