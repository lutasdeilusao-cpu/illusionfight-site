// Menu Principal do Super Trunfo LDI.
// Vertical: logo acima + pilha centralizada. Horizontal: cena à esquerda + menu à direita.
import { useMemo, useState } from 'react'
import { isSwitch } from '../config'
import useControle from '../useControle'
import ArteImg from './ArteImg'
import BarraDicas from './BarraDicas'

export default function TelaMenu({ onSelecionar, onVoltarTitulo, tt }) {
  const itens = useMemo(() => {
    const base = [
      { id: 'slots', label: tt('cf.menu_iniciar') },
      { id: 'colecao', label: tt('cf.menu_colecao') },
      { id: 'loja', label: tt('cf.menu_loja') },
      { id: 'carteira', label: tt('cf.cass_carteira') },
      { id: 'tutorial', label: tt('cf.menu_como_jogar') },
      { id: 'opcoes', label: tt('cf.menu_opcoes') },
      { id: 'creditos', label: tt('cf.menu_creditos') },
    ]
    if (!isSwitch()) {
      base.push({ id: 'sair', label: tt('cf.menu_sair') })
    }
    return base
  }, [tt])

  const [foco, setFoco] = useState(0)

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'cima' || acao === 'esquerda') {
        setFoco(i => (i - 1 + itens.length) % itens.length)
      } else if (acao === 'baixo' || acao === 'direita') {
        setFoco(i => (i + 1) % itens.length)
      } else if (acao === 'confirmar') {
        onSelecionar(itens[foco].id)
      } else if (acao === 'voltar') {
        onVoltarTitulo()
      }
    },
  })

  return (
    <div className="cf st-tela st-menu">
      <div className="st-menu-layout">
        <div className="st-menu-vitrine">
          <div className="st-menu-cena-wrap">
            <ArteImg nome="titulo-cena-h" fallbackNome="salao_saguao_h" className="st-menu-cena" decorativa />
          </div>
          <div className="st-logo-wrap is-compacto">
            <ArteImg nome="logo" alt={tt('cf.titulo')} className="st-logo-img" />
            <h1 className="st-logo-texto">{tt('cf.titulo')}</h1>
          </div>
        </div>

        <nav className="st-menu-lista" aria-label={tt('cf.menu_aria')}>
          {itens.map((item, idx) => {
            const ativo = foco === idx
            return (
              <button
                key={item.id}
                type="button"
                className={`cf-btn st-menu-btn${ativo && focoAtivo ? ' is-foco' : ''}${ativo ? ' is-selecionado' : ''}`}
                onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
                onFocus={() => setFoco(idx)}
                onClick={() => onSelecionar(item.id)}
              >
                {ativo && <ArteImg nome="foco" className="st-foco-moldura" decorativa />}
                <span className="st-btn-texto">{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}
