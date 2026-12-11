import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import {
  entrarSlotsTama,
  iniciarSlotsTama,
  inscreverSlotsTama,
  lerSessaoSlotsTama,
  listarSlotsTama,
  sairSlotsTama,
  saveVisitanteTemPets,
  selecionarSlotTama,
  selecionarVisitanteTama,
} from '../engine/tamaSaveSlots'
import './TamaSavesPanel.css'
import { textoSavesTama } from './tamaSavesTextos'

export function TamaSavesRuntime() {
  useEffect(() => iniciarSlotsTama(), [])
  return null
}

export function TamaSavesPanel({ onClose }) {
  const { locale } = useLanguage()
  const t = (chave, vars) => textoSavesTama(locale, chave, vars)
  const sessao = useSyncExternalStore(inscreverSlotsTama, lerSessaoSlotsTama)
  const dialog = useRef(null)
  const fechar = useRef(onClose)
  fechar.current = onClose
  const titleId = useId()
  const [slots, setSlots] = useState(null)
  const [semNuvem, setSemNuvem] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const userId = sessao.user?.id

  useEffect(() => {
    dialog.current?.showModal()
    return platform.navigation.onBackButton(() => {
      fechar.current()
      return true
    })
  }, [])

  useEffect(() => {
    let ativo = true
    setSlots(null)
    setSemNuvem(false)
    setErro('')
    if (userId) {
      listarSlotsTama(userId).then((resultado) => {
        if (ativo) {
          setSlots(resultado.slots)
          setSemNuvem(resultado.semNuvem)
        }
      }).catch(() => {
        if (ativo) setErro('loadError')
      })
    }
    return () => { ativo = false }
  }, [userId, tentativa])

  async function autenticar(evento) {
    evento.preventDefault()
    const form = new FormData(evento.currentTarget)
    setErro('')
    setOcupado(true)
    try {
      const { error } = await entrarSlotsTama(form.get('email'), form.get('password'))
      if (error) setErro('loginError')
    } catch {
      setErro('loginError')
    } finally {
      setOcupado(false)
    }
  }

  async function deslogar() {
    setErro('')
    setOcupado(true)
    try {
      const { error } = await sairSlotsTama()
      if (error) setErro('signOutError')
    } catch {
      setErro('signOutError')
    } finally {
      setOcupado(false)
    }
  }

  async function escolher(entrada, importar) {
    setErro('')
    setOcupado(true)
    try {
      if (await selecionarSlotTama(userId, entrada, importar)) onClose()
      else setErro('slotError')
    } catch {
      setErro('slotError')
    } finally {
      setOcupado(false)
    }
  }

  const progressoVisitante = Boolean(slots && saveVisitanteTemPets())
  const realmenteCarregando = sessao.carregando || (userId && slots === null && !erro)

  return (
    <dialog
      ref={dialog}
      className="t2-qa-panel t2-saves-panel"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <header className="t2-qa-header">
        <strong id={titleId}>{t('menu')}</strong>
        <button className="t2-qa-close" type="button" onClick={onClose} aria-label={t('close')}>×</button>
      </header>
      {realmenteCarregando && <p role="status">{t('loading')}</p>}
      {erro && <p role="alert">{t(erro)}</p>}
      {!sessao.carregando && !userId && platform.isNative && (
        <form className="t2-saves-form" onSubmit={autenticar}>
          <p>{t('loginPrompt')}</p>
          <label>{t('email')}<input name="email" type="email" autoComplete="username" required /></label>
          <label>{t('password')}<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="t2-btn-primary" type="submit" disabled={ocupado}>{t('signIn')}</button>
        </form>
      )}
      {!sessao.carregando && !userId && !platform.isNative && <p>{t('loginPrompt')}</p>}
      {userId && (
        <>
          {slots && sessao.status === 'erro' && <p role="status">{t('syncError')}</p>}
          {slots && sessao.status === 'conflito' && <p role="alert">{t('conflict')}</p>}
          {semNuvem && <p role="status">{t('loadError')}</p>}
          {(semNuvem || erro === 'loadError') && <button className="t2-btn-ghost" type="button" onClick={() => setTentativa((n) => n + 1)}>{t('retry')}</button>}
          <div className="t2-saves-list">
            {slots?.map((entrada) => {
              const { slot, local, remoto } = entrada
              const pets = local?.state?.pets?.length ? local.state.pets : remoto?.state?.pets
              const apelidos = pets?.map((pet) => pet.apelido).filter(Boolean).join(', ')
              return (
                <div className="t2-saves-slot" key={slot}>
                  <button className="t2-btn-ghost" type="button" onClick={() => escolher(entrada, false)} aria-current={sessao.slot === slot || undefined} disabled={ocupado || (!local && semNuvem)}>
                    <strong>{t('slot', { slot })}</strong>
                    <span>{apelidos || t('empty')}</span>
                  </button>
                  {progressoVisitante && !local?.state?.pets?.length && !remoto && !semNuvem && (
                    <button className="t2-btn-mini" type="button" disabled={ocupado} onClick={() => escolher(entrada, true)}>{t('importGuest')}</button>
                  )}
                </div>
              )
            })}
          </div>
          <div className="t2-saves-actions">
            <button className="t2-btn-ghost" type="button" disabled={ocupado} onClick={() => { selecionarVisitanteTama(); onClose() }}>{t('guest')}</button>
            {platform.isNative && <button className="t2-btn-ghost" type="button" disabled={ocupado} onClick={deslogar}>{t('signOut')}</button>}
          </div>
        </>
      )}
    </dialog>
  )
}
