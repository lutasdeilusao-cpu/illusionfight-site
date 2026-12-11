import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useReader } from '../../../../../context/ReaderContext'
import { useTama2Store } from '../../store/useTama2Store'
import { EMPREGOS } from '../../engine/tamaEmpregos'
import { diaEconomia } from '../../engine/tamaEconomiaTrabalho'
import { TamaIdiomaProvider } from '../../i18n/tamaIdioma'
import OverlayEmprego from './OverlayEmprego'
import '../../Tama2.css'
import '../../Tama2Extras.css'
import '../../i18n/Tama2Idioma.css'
import '../../Tama2Empregos.css'
import '../../Tama2Empregos3b.css'
import './TamaEmpregosTeste.css'

const NOMES = {
  entregador: { titulo: 'Entregador', desc: 'Corrida nas 3 faixas, cachorro caramelo, gorjetas e entrega no ponto' },
  garcom: { titulo: 'Garçom', desc: 'Pegar pratos no balcão, servir mesas, limpar manchas e equilíbrio no susto' },
  diarista: { titulo: 'Diarista', desc: 'Recolher bagunça, varrer e limpar manchas pelos cômodos' },
  servente: { titulo: 'Servente de Obra', desc: 'Levar tijolo, cimento e massa no ritmo do pedreiro' },
  lavajato: { titulo: 'Lava-Jato', desc: 'Ensaboar, esfregar barro/pombo/adesivo e enxaguar 4 tipos de carro' },
  repositor: { titulo: 'Repositor & Caixa', desc: 'Repor prateleiras por seção e escanear produtos na esteira' },
  panfleteiro: { titulo: 'Panfleteiro Mascote', desc: 'Entregar panfletos no semáforo, evitar selfie e controlar o calor' },
}

function TamaEmpregosTesteConteudo() {
  const { setReaderMode } = useReader()
  const [ativo, setAtivo] = useState(null)
  const [rodada, setRodada] = useState(0)
  const coins = useTama2Store((s) => s.coins)

  useEffect(() => {
    setReaderMode(true)
    return () => setReaderMode(false)
  }, [setReaderMode])

  const abrirEmprego = (id) => {
    useTama2Store.setState((s) => ({
      trabalho: {
        ...(s.trabalho || {}),
        dia: diaEconomia(),
        emprego: '',
        empregosUsados: 0,
        primeiraSessaoPaga: false,
      },
    }))
    setRodada((r) => r + 1)
    setAtivo(id)
  }

  const resetarTutoriais = () => {
    useTama2Store.setState((s) => {
      const next = { ...(s.tutorialsSeen || {}) }
      EMPREGOS.forEach((id) => { delete next[`emprego_${id}`] })
      return { tutorialsSeen: next }
    })
  }

  return (
    <div className="tama-emp-teste">
      <div className="tama-emp-teste-wrap">
        <div className="tama-emp-teste-topo">
          <span className="tama-emp-teste-tag">LDI Tama · QA Admin</span>
          <span className="tama-emp-teste-moedas">Moedas: {coins ?? 0}</span>
        </div>

        <h1 className="tama-emp-teste-h1">Minigames de Trabalho</h1>
        <p className="tama-emp-teste-sub">
          Toque em qualquer um dos 7 empregos para jogar direto no celular e validar a visão.
        </p>

        <div className="tama-emp-teste-grid">
          {EMPREGOS.map((id, idx) => {
            const info = NOMES[id] || { titulo: id, desc: '' }
            return (
              <button
                key={id}
                type="button"
                className="tama-emp-teste-card"
                onClick={() => abrirEmprego(id)}
              >
                <div>
                  <div className="tama-emp-teste-nome">{idx + 1}. {info.titulo}</div>
                  <div className="tama-emp-teste-desc">{info.desc}</div>
                </div>
                <span className="tama-emp-teste-btn">Jogar</span>
              </button>
            )
          })}
        </div>

        <div className="tama-emp-teste-rodape">
          <button type="button" className="tama-emp-teste-reset" onClick={resetarTutoriais}>
            Rever tutoriais dos empregos
          </button>
        </div>
      </div>

      {ativo && createPortal(
        <OverlayEmprego
          key={`${ativo}-${rodada}`}
          inicial={ativo}
          onFechar={() => setAtivo(null)}
        />,
        document.body
      )}
    </div>
  )
}

export default function TamaEmpregosTeste() {
  return (
    <TamaIdiomaProvider>
      <TamaEmpregosTesteConteudo />
    </TamaIdiomaProvider>
  )
}
