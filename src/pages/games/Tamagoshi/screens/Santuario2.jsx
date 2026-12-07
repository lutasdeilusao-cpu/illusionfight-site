import { useEffect, useState } from 'react'
import bgDia from '../arte/cenario-dia.webp'
import bgTarde from '../arte/cenario-tarde.webp'
import bgNoite from '../arte/cenario-noite.webp'
import { getCriaturaById } from '../data/tama2Catalog'
import { calcularPeriodoDia, resolverReacaoNatural, useTama2Store } from '../store/useTama2Store'
import TamaSprite6x from '../components/TamaSprite6x'
import AtividadeInterativa from '../components/AtividadeInterativa'
import { useTamaInput } from '../components/useTamaInput'

const CENARIOS = {
  dia: { img: bgDia, label: '☀️ Manhã Ensolarada' },
  tarde: { img: bgTarde, label: '🌅 Fim de Tarde' },
  noite: { img: bgNoite, label: '🌙 Noite Estrelada' },
}

const ACOES = [
  { id: 'alimentar', emoji: '🍖', label: 'Alimentar', keyHint: '1' },
  { id: 'brincar',   emoji: '🎮', label: 'Brincar',   keyHint: '2' },
  { id: 'banhar',    emoji: '🛁', label: 'Banho',     keyHint: '3' },
  { id: 'dormir',    emoji: '💤', label: 'Dormir',    keyHint: '4' },
  { id: 'carinho',   emoji: '❤️', label: 'Carinho',   keyHint: 'C / X' },
  { id: 'conversar', emoji: '💬', label: 'Conversar', keyHint: 'T / Y' },
]

function StatBar({ icon, label, value, color }) {
  const pct = Math.round(value)
  const low = pct < 30
  return (
    <div className={`t2-stat ${low ? 'is-low' : ''}`}>
      <div className="t2-stat-head">
        <span>
          {icon} {label}
        </span>
        <strong>{pct}%</strong>
      </div>
      <div className="t2-stat-track">
        <div className="t2-stat-fill" style={{ width: `${pct}%`, background: low ? '#EF4444' : color }} />
      </div>
    </div>
  )
}

export default function Santuario2() {
  const {
    pets,
    activeIndex,
    setActiveIndex,
    ciclarPet,
    executarAcao,
    dispararBanter,
    setScreen,
    toggleQa,
    qaOpen,
    timeScale,
    forcedTimeOfDay,
    moedas,
    missoes,
    tick,
  } = useTama2Store()

  const [hearts, setHearts] = useState([])
  const [now, setNow] = useState(Date.now())
  const [atividade, setAtividade] = useState(null) // 'alimentar' | 'banhar' | 'brincar' | null

  // Loop de simulação (roda a cada 1s para atualizar barras e Modo Acelerado)
  useEffect(() => {
    const id = setInterval(() => {
      tick()
      setNow(Date.now())
    }, 1000)
    return () => clearInterval(id)
  }, [tick])

  // Conversa espontânea entre pets quando há 2 ou 3 no santuário
  useEffect(() => {
    if (pets.length < 2) return
    const id = setInterval(() => {
      if (Math.random() < 0.45) dispararBanter()
    }, 16000)
    return () => clearInterval(id)
  }, [pets.length, dispararBanter])

  const activePet = pets[activeIndex] || pets[0]
  const activeCriatura = activePet ? getCriaturaById(activePet.criaturaId) : null

  const spawnHeart = (emoji = '❤️') => {
    const id = Date.now() + Math.random()
    setHearts((h) => [...h.slice(-5), { id, emoji, x: 40 + Math.random() * 20 }])
    setTimeout(() => {
      setHearts((h) => h.filter((item) => item.id !== id))
    }, 1100)
  }

  const handleAction = (acaoId) => {
    if (acaoId === 'alimentar' || acaoId === 'banhar' || acaoId === 'brincar') {
      setAtividade(acaoId)
      return
    }
    executarAcao(acaoId)
    if (acaoId === 'carinho') spawnHeart('❤️')
    else if (acaoId === 'conversar') spawnHeart('💬')
  }

  const handleConcluirAtividade = (modo) => {
    setAtividade(null)
    executarAcao(modo)
    if (modo === 'alimentar') spawnHeart('🍖')
    else if (modo === 'banhar') spawnHeart('✨')
    else if (modo === 'brincar') spawnHeart('⭐')
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: ACOES.length,
    onSelect: (idx) => {
      const a = ACOES[idx]
      if (a) handleAction(a.id)
    },
    onCancel: () => {
      if (qaOpen) toggleQa()
    },
    onPrevPet: () => ciclarPet(-1),
    onNextPet: () => ciclarPet(1),
    onSelectPetIndex: (idx) => {
      if (idx < pets.length) setActiveIndex(idx)
    },
    onPetAction: () => handleAction('carinho'),
    onTalkAction: () => handleAction('conversar'),
    onToggleQa: toggleQa,
    enabled: !qaOpen && !atividade,
  })

  if (!activePet || !activeCriatura) return null

  const periodo = calcularPeriodoDia(forcedTimeOfDay)
  const cenario = CENARIOS[periodo] || CENARIOS.dia
  const xpMeta = activePet.vinculoNivel * 100
  const xpPct = Math.min(100, Math.round((activePet.vinculoXp / xpMeta) * 100))

  return (
    <div className="t2-santuario" data-periodo={periodo}>
      {/* Barra Superior */}
      <header className="t2-topbar">
        <div className="t2-pet-tabs" role="tablist" aria-label="Bichinhos adotados">
          {pets.map((p, i) => {
            const c = getCriaturaById(p.criaturaId)
            const alerta = p.fome < 30 || p.higiene < 25 || p.diversao < 25
            return (
              <button
                key={p.uid}
                role="tab"
                aria-selected={i === activeIndex}
                className={`t2-pet-tab ${i === activeIndex ? 'is-active' : ''} ${alerta ? 'is-alert' : ''}`}
                style={{ '--pet-color': c.cor }}
                onClick={() => setActiveIndex(i)}
              >
                <span>{c.emoji}</span>
                <span>{c.nome}</span>
                <small>Nv.{p.vinculoNivel}</small>
              </button>
            )
          })}
          {pets.length < 3 && (
            <button className="t2-pet-tab is-add" onClick={() => setScreen('selecao')}>
              + Adotar ({pets.length}/3)
            </button>
          )}
        </div>

        <div className="t2-top-meta">
          <span className="t2-pill">{cenario.label}</span>
          <span className="t2-pill is-coin">🪙 {moedas}</span>
          {timeScale > 1 && <span className="t2-pill is-speed">⚡ {timeScale}x</span>}
          {gamepadName && <span className="t2-pad-badge">🎮 Gamepad</span>}
          <button className="t2-btn-icon" onClick={() => setScreen('titulo')} title="Tela Inicial">
            🏠
          </button>
          <button className="t2-btn-icon" onClick={toggleQa} title="Opções & Modo Acelerado (H / Start)">
            ⚙️
          </button>
        </div>
      </header>

      {/* Layout Principal: Palco + Painel Lateral no PC (empilhado no Mobile) */}
      <main className="t2-main-grid">
        {/* PALCO DO SANTUÁRIO */}
        <section
          className="t2-stage"
          style={{ backgroundImage: `url(${cenario.img})` }}
          aria-label="Santuário dos bichinhos"
        >
          <div className="t2-stage-vignette" />

          {/* Corações e partículas flutuantes */}
          <div className="t2-particles" aria-hidden="true">
            {hearts.map((h) => (
              <span key={h.id} className="t2-particle" style={{ left: `${h.x}%` }}>
                {h.emoji}
              </span>
            ))}
          </div>

          {/* Balão de fala do pet ativo */}
          {activePet.fala && now < activePet.falaAte && (
            <div className="t2-speech-bubble" key={activePet.fala}>
              <strong>{activeCriatura.nome}:</strong> “{activePet.fala}”
            </div>
          )}

          {/* Todos os pets (1 a 3) juntos no tapete */}
          <div className={`t2-stage-pets count-${pets.length}`}>
            {pets.map((p, i) => {
              const isFocus = i === activeIndex
              const reacao = resolverReacaoNatural(p, now)
              const c = getCriaturaById(p.criaturaId)
              return (
                <div key={p.uid} className={`t2-stage-slot ${isFocus ? 'is-center' : 'is-side'}`}>
                  <TamaSprite6x
                    criaturaId={p.criaturaId}
                    reacao={reacao}
                    size={isFocus ? 200 : 128}
                    active={isFocus}
                    title={isFocus ? 'Clique para carinho • Duplo clique para cócegas!' : `Trocar para ${c.nome}`}
                    onClick={() => {
                      if (isFocus) handleAction('carinho')
                      else setActiveIndex(i)
                    }}
                    onDoubleClick={() => {
                      if (isFocus) {
                        executarAcao('cutucar')
                        spawnHeart('😆')
                      }
                    }}
                  />
                  <span className="t2-slot-name">
                    {c.nome} {isFocus ? '★' : ''}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="t2-stage-tip">
            Toque no <strong>{activeCriatura.nome}</strong> para fazer carinho • Duplo toque para cócegas!
          </div>

          {atividade && (
            <AtividadeInterativa
              modo={atividade}
              pet={activePet}
              onConcluir={handleConcluirAtividade}
              onCancelar={() => setAtividade(null)}
            />
          )}
        </section>

        {/* PAINEL DE STATUS + VÍNCULO + MISSÕES */}
        <aside className="t2-sidebar">
          <div className="t2-card-panel">
            <div className="t2-pet-header">
              <div>
                <h2>
                  {activeCriatura.emoji} {activeCriatura.nome}
                </h2>
                <span className="t2-pers-tag" style={{ background: activeCriatura.cor }}>
                  {activeCriatura.tipo}
                </span>
              </div>
              <button className="t2-btn-mini" onClick={() => setScreen('selecao')}>
                Trocar Grupo
              </button>
            </div>

            <div className="t2-bond-box">
              <div className="t2-stat-head">
                <span>💖 Amizade Nível {activePet.vinculoNivel}</span>
                <strong>
                  {activePet.vinculoXp}/{xpMeta} XP
                </strong>
              </div>
              <div className="t2-stat-track">
                <div className="t2-stat-fill is-bond" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="t2-stats-list">
              <StatBar icon="🍖" label="Fome" value={activePet.fome} color="#F59E0B" />
              <StatBar icon="🎮" label="Diversão" value={activePet.diversao} color="#8B5CF6" />
              <StatBar icon="🛁" label="Higiene" value={activePet.higiene} color="#06B6D4" />
              <StatBar icon="⚡" label="Energia" value={activePet.energia} color="#10B981" />
            </div>
          </div>

          <div className="t2-card-panel">
            <h3 className="t2-panel-title">🎯 Missões Rápidas (30s)</h3>
            <ul className="t2-missions">
              {missoes.map((m) => (
                <li key={m.id} className={m.concluida ? 'is-done' : ''}>
                  <span>
                    {m.concluida ? '✅' : '⬜'} {m.titulo}
                  </span>
                  <strong>
                    {m.atual}/{m.meta}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>

      {/* DOCK DE AÇÕES (Mobile-First no polegar + Teclado/Gamepad) */}
      <footer className="t2-dock-wrap">
        <div className="t2-action-dock">
          {ACOES.map((a, idx) => {
            const focused = inputMode !== 'pointer' && focusIndex === idx
            const label = a.id === 'dormir' && activePet.dormindo ? 'Acordar' : a.label
            return (
              <button
                key={a.id}
                type="button"
                className={`t2-action-btn ${focused ? 'is-focused' : ''}`}
                onClick={() => handleAction(a.id)}
              >
                <span className="t2-action-emoji">{a.emoji}</span>
                <span className="t2-action-label">{label}</span>
              </button>
            )
          })}
        </div>
        <div className="t2-input-hint">
          <span>⌨️ Setas/WASD + Enter • 1-3 Trocar Pet • C Carinho • T Falar • H QA</span>
          <span>🎮 D-Pad + A • LB/RB Trocar Pet • X Carinho • Y Falar • Start QA</span>
        </div>
      </footer>
    </div>
  )
}
