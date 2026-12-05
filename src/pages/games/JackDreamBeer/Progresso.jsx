import { useEffect, useRef, useState } from 'react'
import { NIVEL_PERSONAGEM_MAX, donoExclusivo, nivelMinimoDoItem, xpParaSubir } from './progressao.js'
import { ITENS } from './world.js'
import './Progresso.css'

export function XpMembro({ membro, t, detalhado = false }) {
  const { id, nivel = 1, xp = 0 } = membro
  const maximo = nivel >= NIVEL_PERSONAGEM_MAX
  const meta = xpParaSubir(nivel)
  return (
    <span className="jdb-xp">
      <span>{t('nivelCurto')} {nivel}</span>
      <progress value={maximo ? meta : xp} max={meta}
        aria-label={`${t(`membro-${id}`)} · ${maximo ? t('nivelMaximo') : 'XP'}`} />
      {detalhado && <small>{maximo ? t('nivelMaximo') : `${xp}/${meta} XP`}</small>}
    </span>
  )
}

export function AvisosNivel({ avisos, slot, t }) {
  const vistos = useRef({})
  const [recentes, setRecentes] = useState([])

  useEffect(() => {
    vistos.current = {}
    setRecentes([])
  }, [slot])

  useEffect(() => {
    if (slot === null) return
    const novos = Object.entries(avisos).filter(([id, nivel]) => nivel > (vistos.current[id] ?? 0))
    if (!novos.length) return
    vistos.current = avisos
    setRecentes(novos)
  }, [avisos, slot])

  useEffect(() => {
    if (!recentes.length) return
    const timer = setTimeout(() => setRecentes([]), 5500)
    return () => clearTimeout(timer)
  }, [recentes])

  return (
    <div className="jdb-avisos-nivel" role="status">
      {recentes.map(([id, nivel]) => (
        <p key={id}>{t('subiuNivel').replace('{membro}', t(`membro-${id}`)).replace('{nivel}', nivel)}</p>
      ))}
    </div>
  )
}

export function DadosDoItem({ id, t, restricao }) {
  const item = ITENS[id]
  if (!item.espaco) return null
  const dono = donoExclusivo(id, item)
  const nome = membro => t(`membro-${membro}`)
  return (
    <>
      <p className="jdb-item-nivel">
        {dono ? t('itemExclusivo').replace('{membro}', nome(dono)) : t('itemQualquerMembro')}
        {' · '}{t('nivelCurto')} {nivelMinimoDoItem(item)}
      </p>
      {restricao && restricao.chave !== 'itemExclusivo' && (
        <p>{t(restricao.chave).replace('{membro}', nome(restricao.membro)).replace('{nivel}', restricao.nivel)}</p>
      )}
    </>
  )
}
