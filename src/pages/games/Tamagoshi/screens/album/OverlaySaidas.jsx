// Rolês do mês (3) e Férias do mês (3) — OverlayRoles/OverlayFerias.cs. Retrato: lista vertical de cartões com o cenário,
// saldo de Trabalho e escolha do bichinho no topo, confirmação em arte antes de pagar.
import { useEffect, useState } from 'react'
import { useTama2Store } from '../../store/useTama2Store'
import { mesAlbum } from '../../store/tamaAlbumStore'
import { A } from '../../engine/tamaAlbum'
import { useAlbumI18n } from '../../engine/tamaAlbumI18n'
import { getCriaturaById } from '../../data/tama2Catalog'
import { sfx } from '../../sfx'
import { ArtImg, Folha, useTeclasAlbum } from './albumBase'

const MOTIVO = {
  petFora: 'tama.roles.petFora', petDormindo: 'tama.roles.petDormindo', outroPetJaSaiu: 'tama.roles.outroPetFora',
  jaTemFigurinha: 'tama.roles.jaTem', semPetLivre: 'tama.roles.semPet',
}

export default function OverlaySaidas({ tipoInicial = 'role', entradaId = null, onFechar, onAlbum }) {
  const { t, tw } = useAlbumI18n()
  const pets = useTama2Store((s) => s.pets)
  const ativo = useTama2Store((s) => s.activeIndex)
  const saldo = useTama2Store((s) => s.trabalho.saldo)
  const album = useTama2Store((s) => s.album)
  const iniciar = useTama2Store((s) => s.iniciarSaida)
  const podeSair = useTama2Store((s) => s.podeSairAgora)
  const [tipo, setTipo] = useState(tipoInicial)
  const [petIdx, setPetIdx] = useState(ativo)
  const [foco, setFoco] = useState(0)
  const [confirma, setConfirma] = useState(null) // entrada
  const [aviso, setAviso] = useState('')
  const mes = mesAlbum()
  const ferias = tipo === 'ferias'
  const entradas = A.doMes(mes, tipo)
  const pet = pets[petIdx] || pets[0]
  const nomePet = pet ? pet.apelido || getCriaturaById(pet.criaturaId).nome : ''

  useEffect(() => {
    const i = entradas.findIndex((e) => e.id === entradaId)
    if (i >= 0) setFoco(i)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!aviso) return undefined
    const id = setTimeout(() => setAviso(''), 3200)
    return () => clearTimeout(id)
  }, [aviso])

  const motivoDe = (e) => (pet ? podeSair(pet.uid, e.id) : 'semPetLivre')
  const textoMotivo = (m, e) => {
    if (m === 'semSaldo') return t('tama.roles.faltaTrabalho', { n: Math.max(0, e.preco - saldo) })
    if (m === 'foraDoMes') return t('tama.album.disponivelEm', { mes: t(`tama.meses.${e.mes}`) })
    return t(MOTIVO[m] || 'tama.roles.semPet')
  }
  const trocarPet = () => { if (pets.length > 1) { sfx.navegar(); setPetIdx((i) => (i + 1) % pets.length) } }
  const trocarAba = (novo) => { if (novo !== tipo) { sfx.navegar(); setTipo(novo); setFoco(0); setConfirma(null) } }

  const escolher = (e) => {
    const m = motivoDe(e)
    if (m === 'jaTemFigurinha') { sfx.clique(); onAlbum(e.id); return }
    if (m !== 'ok') {
      sfx.erro()
      setAviso(textoMotivo(m, e) + (m === 'semSaldo' ? ` · ${t('tama.roles.escolhaEmprego')}` : ''))
      return
    }
    sfx.clique()
    setConfirma(e)
  }
  const pagar = () => {
    const e = confirma
    const r = iniciar(pet.uid, e.id)
    if (!r.ok) { sfx.erro(); setConfirma(null); setAviso(textoMotivo(r.motivo, e)); return }
    sfx.compra()
    window.dispatchEvent(new CustomEvent('tama:album-toast', { detail: { texto: t('tama.roles.saiu', { pet: nomePet }), icone: ferias ? 'Icones/ic-ferias' : 'Icones/ic-roles' } }))
    onFechar()
  }

  useTeclasAlbum(confirma ? {
    ok: pagar, voltar: () => setConfirma(null), esq: () => setConfirma(null), dir: pagar,
  } : {
    cima: () => setFoco((f) => Math.max(0, f - 1)), baixo: () => setFoco((f) => Math.min(entradas.length - 1, f + 1)),
    esq: () => trocarAba('role'), dir: () => trocarAba('ferias'), ant: () => trocarAba('role'), prox: () => trocarAba('ferias'),
    pet: trocarPet, ok: () => entradas[foco] && escolher(entradas[foco]), voltar: onFechar,
  })

  const titulo = t(ferias ? 'tama.ferias.titulo' : 'tama.roles.titulo')
  return (
    <Folha titulo={titulo} onFechar={onFechar} fecharRotulo={tw('fechar')} largo>
      <div className="alb-abas" role="tablist">
        {['role', 'ferias'].map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tipo === k} className={`alb-aba ${tipo === k ? 'is-ativa' : ''}`} onClick={() => trocarAba(k)}>
            <ArtImg nome={k === 'ferias' ? 'Icones/ic-ferias' : 'Icones/ic-roles'} className="alb-aba-ic" />
            <span>{t(k === 'ferias' ? 'tama.ferias.titulo' : 'tama.roles.titulo')}</span>
          </button>
        ))}
      </div>
      <div className="alb-saldos">
        <div className="alb-saldo"><ArtImg nome="Icones/ic-trabalho" className="alb-ic" /><span>{saldo}</span></div>
        <button type="button" className="alb-pet-troca" onClick={trocarPet} disabled={pets.length < 2} aria-label={t('tama.roles.trocarPet')}>
          <small>{t('tama.trabalho.alvo', { pet: nomePet })}</small>
          {pets.length > 1 && <em>{t('tama.roles.trocarPet')}</em>}
        </button>
      </div>
      {ferias && <p className="alb-nota">{t('tama.ferias.volta24h')}</p>}

      <ul className={`alb-ofertas ${ferias ? 'is-ferias' : ''}`}>
        {entradas.map((e, i) => {
          const m = motivoDe(e)
          const fig = A.achaFigurinha(album, e.id)
          return (
            <li key={e.id}>
              <button type="button" className={`alb-oferta ${foco === i ? 'is-foco' : ''} ${m === 'ok' ? '' : 'is-bloqueada'}`} onClick={() => { setFoco(i); escolher(e) }}>
                <span className="alb-oferta-foto">
                  <ArtImg nome={`Album/Cenarios/${e.cenario}`} />
                  {fig && <ArtImg nome="UI/selo-completo" className="alb-oferta-selo" />}
                </span>
                <span className="alb-oferta-txt">
                  <strong>{t(e.nomeKey)}</strong>
                  <span className="alb-oferta-meta">
                    {ferias ? t('tama.ferias.duracao') : t('tama.roles.duracao', { min: e.duracaoMin })}
                    <b><ArtImg nome="Icones/ic-trabalho" className="alb-ic" />{e.preco}</b>
                  </span>
                  {m !== 'ok' && <em>{textoMotivo(m, e)}</em>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="alb-aviso" aria-live="polite">{aviso}</p>
      <div className="alb-rodape"><button type="button" className="alb-btn" onClick={onFechar}>{tw('fechar')}</button></div>

      {confirma && (
        <div className="alb-confirma-bg" onClick={() => setConfirma(null)}>
          <div className="alb-confirma" role="alertdialog" aria-modal="true" onClick={(ev) => ev.stopPropagation()}>
            <h2 className="alb-placa">{titulo}</h2>
            <ArtImg nome={ferias ? 'Icones/ic-ferias' : 'Icones/ic-roles'} className="alb-confirma-ic" />
            <p>{t(ferias ? 'tama.ferias.confirmar' : 'tama.roles.confirmar', { nome: t(confirma.nomeKey), preco: confirma.preco })}</p>
            {ferias && <small>{t('tama.ferias.volta24h')}</small>}
            <div className="alb-rodape">
              <button type="button" className="alb-btn" onClick={() => setConfirma(null)}>{tw('cancelar')}</button>
              <button type="button" className="alb-btn alb-btn-ouro" onClick={pagar} autoFocus>{tw('confirmar')}</button>
            </div>
          </div>
        </div>
      )}
    </Folha>
  )
}
