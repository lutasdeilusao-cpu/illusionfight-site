// "Como jogar": a explicação curta que aparece na 1ª vez que cada jogo ou
// mecânica surge (Isaias, 05/12/2026: "sempre que aparecer uma coisa nova, tem
// que dar uma explicadinha"). Entra ANTES do jogo montar, então nenhum relógio
// corre enquanto a pessoa lê. Sempre com "Pular" e "Pular todas" (quem já jogou).
// Visto fica em localStorage['ldi-como-jogar'] = { <id>: true, todas: true }.
// Textos: games.ldi.como_jogar.<id>.{titulo, p1..pN}; PASSOS diz quantos.
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'

const CHAVE = 'ldi-como-jogar'
// quantos passos cada explicação tem
export const PASSOS = {
  investigacao: 3, rastro: 3, diferencas: 2, log: 2, descosturar: 3, rede: 2, fuga: 3,
  telhados: 2, golpe: 2, aguentar: 2, rolo: 2, labia: 3, sintonizar: 3, separar: 2,
  duelo_poder: 2, duelo_barreira: 1, duelo_rajada: 2, duelo_acorde: 1, duelo_fases: 2,
}

const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {} } catch { return {} } }
const gravar = v => { try { localStorage.setItem(CHAVE, JSON.stringify(v)) } catch { /* sem armazenamento */ } }

// já viu (ou pulou todas)? Dev: ?tutorial na URL força mostrar sempre
export function jaViu(id) {
  if (import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('tutorial')) return false
  const v = ler()
  return Boolean(v.todas || v[id] || !PASSOS[id])
}

// ids: uma ou mais explicações em sequência (o duelo junta as mecânicas novas da luta)
export default function ComoJogar({ ids, onFechar }) {
  const { t } = useLanguage()
  const lista = (Array.isArray(ids) ? ids : [ids]).filter(id => PASSOS[id])
  const passos = lista.flatMap(id => Array.from({ length: PASSOS[id] }, (_, i) => ({ id, n: i + 1 })))
  const [i, setI] = useState(0)
  const botao = useRef(null)
  useEffect(() => { botao.current?.focus() }, [i])
  if (!passos.length) return null
  const atual = passos[i]
  const fechar = todas => { const v = ler(); for (const id of lista) v[id] = true; if (todas) v.todas = true; gravar(v); onFechar() }
  const ultimo = i === passos.length - 1
  return (
    <div className="ld-pausa ld-como" role="dialog" aria-modal="true" aria-label={t('games.ldi.como_jogar.titulo')}>
      <div className="lk-painel ld-pausa__caixa">
        <small className="ld-como__selo">{t('games.ldi.como_jogar.titulo')}</small>
        <h2 className="ld-pausa__titulo">{t(`games.ldi.como_jogar.${atual.id}.titulo`)}</h2>
        <p className="ld-como__texto" key={i}>{t(`games.ldi.como_jogar.${atual.id}.p${atual.n}`)}</p>
        {passos.length > 1 && <div className="ld-como__pontos" aria-hidden="true">{passos.map((_, k) => <i key={k} data-on={k === i || undefined} />)}</div>}
        <button ref={botao} type="button" className="lk-botao lk-botao--principal ld-pausa__continuar" onClick={() => ultimo ? fechar(false) : setI(i + 1)}>
          {t(`games.ldi.como_jogar.${ultimo ? 'comecar' : 'proximo'}`)}
        </button>
        <div className="ld-como__pular">
          {!ultimo && <button type="button" className="lk-botao lk-botao--papel" onClick={() => fechar(false)}>{t('games.ldi.como_jogar.pular')}</button>}
          <button type="button" className="ld-como__todas" onClick={() => fechar(true)}>{t('games.ldi.como_jogar.pular_todas')}</button>
        </div>
      </div>
    </div>
  )
}
