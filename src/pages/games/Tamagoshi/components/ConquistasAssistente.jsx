import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getCriaturaById } from '../data/tama2Catalog'
import { useAlbumI18n } from '../engine/tamaAlbumI18n'
import { C, CONQUISTAS, arteConquista } from '../engine/tamaConquistas'
import { ArtImg, useArteAlbum } from '../screens/album/albumBase'
import { sfx } from '../sfx'
import { ctxTama } from '../store/tamaConquistasStore'
import { useTama2Store } from '../store/useTama2Store'
import '../Tama2Conquistas.css'

function Conquistas({ idAtivo, t }) {
  const estado = useTama2Store()
  const contexto = ctxTama(estado)
  const atual = useRef(null)

  useEffect(() => {
    if (!idAtivo) return undefined
    const quadro = requestAnimationFrame(() => atual.current?.scrollIntoView({ block: 'nearest' }))
    return () => cancelAnimationFrame(quadro)
  }, [idAtivo])

  return (
    <>
      <p className="tconq-total">{t('tama.conq.geral', { n: CONQUISTAS.filter(({ id }) => C.desbloqueada(estado, id)).length })}</p>
      <ul className="tconq-grade">
        {CONQUISTAS.map(({ id, meta, premio }) => {
          const aberta = C.desbloqueada(estado, id)
          const valor = C.progressoDe(estado, id, contexto)
          const nome = t(`tama.conq.${id}.nome`)
          return (
            <li key={id} ref={id === idAtivo ? atual : null} className={id === idAtivo ? 'tconq-destaque' : undefined}>
              <ArtImg nome={arteConquista(id, aberta)} className="tconq-medalha" />
              <h3>{nome}</h3>
              <p>{t(`tama.conq.${id}.desc`)}</p>
              <progress aria-label={nome} max={meta} value={valor} />
              <span>{t('tama.conq.progresso', { a: valor, b: meta })}</span>
              <small>{aberta ? t('tama.conq.premio', { n: premio }) : t('tama.conq.bloqueada')}</small>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Assistente({ onTarefa, t, tw }) {
  const pets = useTama2Store((s) => s.pets)
  const [tarefas] = useState(() => useTama2Store.getState().tarefasAssistente())
  const primeira = tarefas[0]

  useEffect(() => {
    useTama2Store.getState().registrarSugestaoVista(primeira)
  }, [primeira])

  return (
    <ul className="tconq-tarefas">
      {tarefas.map((tarefa) => {
        const pet = pets.find(({ uid }) => uid === tarefa.petUid)
        const args = { ...tarefa.args }
        if (pet && !args.pet) args.pet = getCriaturaById(pet.criaturaId)?.nome || tw('petAtual')
        for (const [campo, chave] of Object.entries(tarefa.chaves)) args[campo] = t(chave)
        return (
          <li key={tarefa.id}>
            <button type="button" className="alb-btn tconq-tarefa" onClick={() => onTarefa(tarefa)}>
              {tarefa.urgente && <small>{t('tama.assistente.urgente')}</small>}
              <strong>{t(`tama.assistente.tarefa.${tarefa.tipo}`, args)}</strong>
              <span>{t(`tama.assistente.destino.${tarefa.destino}`)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function FolhaConquistas({ ui, onFechar, onTarefa, t, tw }) {
  const dialog = useRef(null)
  const tituloId = useId()
  const conquistas = ui.tela === 'conquistas'
  const titulo = t(conquistas ? 'tama.conq.titulo' : 'tama.assistente.titulo')

  useEffect(() => {
    const elemento = dialog.current
    elemento.showModal()
    return () => elemento.close()
  }, [])

  return createPortal(
    <dialog
      ref={dialog}
      className="tconq-dialogo"
      aria-labelledby={tituloId}
      onCancel={(evento) => { evento.preventDefault(); onFechar() }}
      onClick={(evento) => { if (evento.target === evento.currentTarget) onFechar() }}
    >
      <section className="alb-folha tconq-folha">
        <h2 className="alb-placa" id={tituloId}>{titulo}</h2>
        <button type="button" className="alb-x" aria-label={tw('fechar')} onClick={onFechar} autoFocus>✕</button>
        {conquistas ? <Conquistas idAtivo={ui.id} t={t} /> : <Assistente onTarefa={onTarefa} t={t} tw={tw} />}
      </section>
    </dialog>,
    document.body,
  )
}

function AvisoConquista({ id, t }) {
  const def = C.buscar(id)
  const consumir = useTama2Store((s) => s.consumirAvisoConquista)

  useEffect(() => {
    if (def) sfx.conclusao()
    const timer = setTimeout(consumir, def ? 6000 : 0)
    return () => clearTimeout(timer)
  }, [def, consumir])

  if (!def) return null
  const nome = t(`tama.conq.${id}.nome`)

  return createPortal(
    <div role="status" className="tconq-aviso">
      <ArtImg nome={arteConquista(id, true)} className="tconq-medalha" />
      <span>{t('tama.conq.desbloqueou', { nome, n: def.premio })}</span>
    </div>,
    document.body,
  )
}

export default function ConquistasAssistente({ onTarefa }) {
  const { t, tw } = useAlbumI18n()
  useArteAlbum()
  const ui = useTama2Store((s) => s.conquistasUi)
  const aviso = useTama2Store((s) => s.avisosConquistasTrabalho?.[0])
  const abrir = useTama2Store((s) => s.abrirConquistasUi)
  const fechar = useTama2Store((s) => s.fecharConquistasUi)

  function escolher(tarefa) {
    if (tarefa.destino === 'Conquistas') {
      abrir('conquistas', { id: tarefa.param })
      return
    }
    fechar()
    onTarefa(tarefa)
  }

  if (ui?.tela === 'conquistas' || ui?.tela === 'assistente') {
    return <FolhaConquistas ui={ui} onFechar={fechar} onTarefa={escolher} t={t} tw={tw} />
  }
  return aviso ? <AvisoConquista key={aviso} id={aviso} t={t} /> : null
}
