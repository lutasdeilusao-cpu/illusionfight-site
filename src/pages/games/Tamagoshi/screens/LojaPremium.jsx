// Loja Premium (OverlayLojaPremium.cs): 3 tipos de aba (consumíveis, acessórios por pet, móveis). Só Dinheiro de Trabalho.
import { useEffect, useMemo, useState } from 'react'
import { platform } from '../../../../platform'
import { useTama2Store } from '../store/useTama2Store'
import { useTamaEconomiaI18n } from '../engine/tamaEconomiaI18n'
import { CATALOGO_PREMIUM, estadoItemPremium } from '../engine/tamaEconomiaTrabalho'
import { getCriaturaById } from '../data/tama2Catalog'
import { sfx } from '../sfx'
import { IconeItem, IconeTrabalho, useTeclasEconomia } from './EconomiaTrabalhoHost'

const TIPOS_ABA = {
  consumiveis: ['alimentacao', 'limpeza'],
  acessorios: ['acessorio'],
  moveis: ['movel'],
}

export default function LojaPremium({ onVoltar, onSair }) {
  const { t, tw } = useTamaEconomiaI18n()
  const pets = useTama2Store((s) => s.pets)
  const ativo = useTama2Store((s) => s.activeIndex)
  const trabalho = useTama2Store((s) => s.trabalho)
  const decoracoes = useTama2Store((s) => s.decoracoesDesbloqueadas)
  const casa = useTama2Store((s) => s.casaEquipada)
  const comprar = useTama2Store((s) => s.comprarPremium)
  const [aba, setAba] = useState(0) // 0 consumíveis, 1..n acessórios por pet, n+1 móveis
  const [foco, setFoco] = useState(0)
  const [aviso, setAviso] = useState(null)
  const [agora, setAgora] = useState(Date.now())
  const total = pets.length + 2
  const ehMoveis = aba === pets.length + 1
  const petAba = aba > 0 && !ehMoveis ? pets[aba - 1] : null
  const alvo = petAba || pets[ativo] || pets[0]
  const nomePet = (p) => p?.apelido || (p ? getCriaturaById(p.criaturaId).nome : '')
  const itens = useMemo(() => CATALOGO_PREMIUM.filter((i) => TIPOS_ABA[ehMoveis ? 'moveis' : petAba ? 'acessorios' : 'consumiveis'].includes(i.tipo)), [ehMoveis, petAba])
  const estadoGlobal = { trabalho, decoracoesDesbloqueadas: decoracoes, casaEquipada: casa }

  useEffect(() => { const id = setInterval(() => setAgora(Date.now()), 30000); return () => clearInterval(id) }, [])
  useEffect(() => { if (!aviso) return undefined; const id = setTimeout(() => setAviso(null), 2600); return () => clearTimeout(id) }, [aviso])

  const trocarAba = (d) => { setAba((a) => (a + d + total) % total); setFoco(0); setAviso(null); sfx.clique() }

  const agir = (item) => {
    const st = estadoItemPremium(item, estadoGlobal, alvo, agora)
    if (!st.acao) return
    const r = comprar(item.id, alvo?.uid)
    if (r.ok) {
      sfx.compra(); platform.haptics.notification('success')
      setAviso({ ok: true, texto: t('tama.trabalho.sucesso') })
    } else {
      sfx.erro(); platform.haptics.notification('error')
      setAviso({ ok: false, texto: t(r.motivo === 'sem_saldo' ? 'tama.trabalho.semSaldo' : 'tama.economia.indisponivel') })
    }
  }

  useTeclasEconomia({
    voltar: onVoltar,
    esq: () => trocarAba(-1), dir: () => trocarAba(1),
    cima: () => setFoco((f) => Math.max(0, f - 1)),
    baixo: () => setFoco((f) => Math.min(itens.length - 1, f + 1)),
    ok: () => itens[foco] && agir(itens[foco]),
  })

  const rotuloAba = (i) => (i === 0 ? t('tama.trabalho.consumiveis') : i === pets.length + 1 ? t('tama.trabalho.moveis') : nomePet(pets[i - 1]))

  const detalhe = (item, st) => {
    if (st.detalhe === 'preco') return t('tama.trabalho.preco', { valor: item.preco })
    if (st.detalhe === 'alimentado' || st.detalhe === 'limpo') return `${t('tama.trabalho.preco', { valor: item.preco })} · ${t(`tama.trabalho.${st.detalhe}`)}`
    return t(`tama.trabalho.${st.detalhe}`)
  }

  return (
    <div className="tec-backdrop" onClick={onSair}>
      <section className="tec-folha" role="dialog" aria-modal="true" aria-label={t('tama.trabalho.loja')} onClick={(e) => e.stopPropagation()}>
        <header className="tec-topo">
          <button type="button" className="tec-x" onClick={onVoltar} aria-label={tw('irCarteira')}>‹</button>
          <h2>{t('tama.trabalho.loja')}</h2>
          <button type="button" className="tec-x" onClick={onSair} aria-label={tw('fechar')}>✕</button>
        </header>

        <div className="tec-saldos tec-saldo-unico">
          <div className="tec-saldo is-trabalho"><span>{t('tama.trabalho.dinheiro')}</span><strong><IconeTrabalho /> {trabalho.saldo}</strong></div>
        </div>

        <nav className="tec-abas" role="tablist">
          {Array.from({ length: total }, (_, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === aba} className={`tec-aba ${i === aba ? 'is-ativa' : ''}`} onClick={() => { setAba(i); setFoco(0); setAviso(null) }}>
              {rotuloAba(i)}
            </button>
          ))}
        </nav>

        <div className="tec-rolagem">
          <p className="tec-alvo">{!ehMoveis && !petAba && alvo ? t('tama.trabalho.alvo', { pet: nomePet(alvo) }) : petAba ? t('tama.trabalho.acessorios', { pet: nomePet(petAba) }) : ''}</p>
          {!alvo && !ehMoveis && <p className="tec-vazio">{tw('petSem')}</p>}
          <ul className="tec-cards">
            {itens.map((item, i) => {
              const st = estadoItemPremium(item, estadoGlobal, alvo, agora)
              const falta = st.acao === 'comprar' && trabalho.saldo < item.preco
              return (
                <li key={item.id} className={`tec-card ${i === foco ? 'is-foco' : ''}`} onPointerEnter={() => setFoco(i)}>
                  <IconeItem icone={item.icone} />
                  <div className="tec-card-txt">
                    <strong>{t(`tama.trabalho.nome.${item.id}`)}</strong>
                    <span>{detalhe(item, st)}</span>
                  </div>
                  {st.acao ? (
                    <button type="button" className={`tec-btn tec-btn-ouro ${falta ? 'is-sem' : ''}`} onClick={() => { setFoco(i); agir(item) }}>
                      {t(`tama.trabalho.${st.acao}`)}{st.acao === 'comprar' ? ` · ${item.preco}` : ''}
                    </button>
                  ) : <span className="tec-ativo">{t(`tama.trabalho.${st.detalhe}`)}</span>}
                </li>
              )
            })}
          </ul>
          <div className="tec-aviso" role="status" aria-live="polite">{aviso && <span className={aviso.ok ? 'is-ok' : 'is-erro'}>{aviso.texto}</span>}</div>
        </div>

        <footer className="tec-rodape tec-rodape-abas">
          <button type="button" className="tec-btn tec-btn-ghost" onClick={() => trocarAba(-1)}>‹ {tw('anterior')}</button>
          <button type="button" className="tec-btn tec-btn-ghost" onClick={() => trocarAba(1)}>{tw('proxima')} ›</button>
        </footer>
      </section>
    </div>
  )
}
