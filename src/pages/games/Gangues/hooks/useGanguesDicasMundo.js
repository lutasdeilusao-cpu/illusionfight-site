// Dicas do mundo: o Nego Véio solta UMA frase curta quando a situação pede
// (nunca pop-up que trava), cada dica uma vez por save. As já ditas ficam no
// menu (Caderno) pra reler. Desligável nas Opções.
import { useEffect, useState } from 'react'

const chave = saveId => `ldi-gangues-dicas:${saveId || 'guest'}`
const DESLIGA = 'ldi-gangues-dicas-desligadas'
// Sem conta (sem saveId): só na memória da página — o progresso do convidado também some ao recarregar.
let lidasConvidado = []
const ler = saveId => { if (!saveId) return lidasConvidado; try { return JSON.parse(localStorage.getItem(chave(saveId)) || '[]') } catch { return [] } }
const gravar = (saveId, l) => { if (!saveId) { lidasConvidado = l; return } try { localStorage.setItem(chave(saveId), JSON.stringify(l)) } catch { /* sem storage: vale só agora */ } }
export const dicasDesligadas = () => { try { return localStorage.getItem(DESLIGA) === '1' } catch { return false } }
export const desligarDicas = v => { try { localStorage.setItem(DESLIGA, v ? '1' : '0') } catch { /* sem storage */ } }

const MOSTRA_MS = 7000

/** `gatilhos` = { id: boolean } na ordem de prioridade; a 1ª verdadeira e
 *  nunca dita aparece. */
export default function useGanguesDicasMundo({ saveId, gatilhos, ativo }) {
  const [lidas, setLidas] = useState(() => ler(saveId))
  const [atual, setAtual] = useState(null)
  useEffect(() => { setLidas(ler(saveId)) }, [saveId])
  const proxima = ativo && !atual && !dicasDesligadas() ? Object.keys(gatilhos).find(id => gatilhos[id] && !lidas.includes(id)) : null
  useEffect(() => {
    if (!proxima) return
    const nova = [...lidas, proxima]
    gravar(saveId, nova); setLidas(nova); setAtual(proxima)
  }, [proxima]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!atual) return
    const id = setTimeout(() => setAtual(null), MOSTRA_MS)
    return () => clearTimeout(id)
  }, [atual])
  return { atual, lidas, fechar: () => setAtual(null) }
}
