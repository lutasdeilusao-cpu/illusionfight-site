// Telas secundárias do Super Trunfo LDI:
// Coleção, Loja de packs, Como jogar (tutorial curto com Pular), Opções e Créditos.
import { useState } from 'react'
import { isSwitch } from '../config'
import useControle from '../useControle'
import ArteImg from './ArteImg'
import BarraDicas from './BarraDicas'

function SubtelaBase({ titulo, onVoltar, children, tt, extraAcoes = null, focoVoltar = true, onFocoVoltar, modo, focoAtivo }) {
  return (
    <div className="cf st-tela st-subtela">
      <div className="st-subtela-miolo">
        <header className="st-subtela-topo">
          <ArteImg nome="placa" className="st-topo-placa" decorativa />
          <h2 className="st-subtela-titulo">{titulo}</h2>
        </header>

        <div className="st-painel-arte">
          <ArteImg nome="painel" fallbackNome="placa" className="st-painel-fundo" decorativa />
          <div className="st-painel-conteudo">{children}</div>
        </div>

        <div className="st-subtela-rodape">
          {extraAcoes}
          <button
            type="button"
            className={`cf-btn cf-btn-sec st-btn-voltar${focoVoltar && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (onFocoVoltar) : undefined}
            onClick={onVoltar}
          >
            {tt('cf.voltar')}
          </button>
        </div>
      </div>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}

export function TelaColecao({ totalCatalogo, cartasSave = [], onVoltar, tt }) {
  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar' || acao === 'confirmar') onVoltar()
    },
  })

  return (
    <SubtelaBase titulo={tt('cf.menu_colecao')} onVoltar={onVoltar} tt={tt} modo={modo} focoAtivo={focoAtivo}>
      <p className="st-destaque">{tt('cf.colecao_resumo', { obtidas: cartasSave.length, total: totalCatalogo })}</p>
      <p className="cf-texto">{tt('cf.colecao_breve')}</p>
    </SubtelaBase>
  )
}

export function TelaLoja({ onVoltar, tt }) {
  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar' || acao === 'confirmar') onVoltar()
    },
  })

  return (
    <SubtelaBase titulo={tt('cf.menu_loja')} onVoltar={onVoltar} tt={tt} modo={modo} focoAtivo={focoAtivo}>
      <p className="st-destaque">{tt('cf.loja_titulo_packs')}</p>
      <p className="cf-texto">{tt('cf.loja_breve')}</p>
    </SubtelaBase>
  )
}

export function TelaTutorial({ onFechar, tt }) {
  const passos = [
    { titulo: tt('cf.tut_1_titulo'), texto: tt('cf.tut_1_texto') },
    { titulo: tt('cf.tut_2_titulo'), texto: tt('cf.tut_2_texto') },
    { titulo: tt('cf.tut_3_titulo'), texto: tt('cf.tut_3_texto') },
  ]
  const [passo, setPasso] = useState(0)
  // foco: 0 = Pular, 1 = Anterior (se >0), 2 = Próximo/Concluir
  const [foco, setFoco] = useState(2)
  const ultimo = passo === passos.length - 1

  function avancar() {
    if (ultimo) onFechar()
    else setPasso(p => p + 1)
  }

  function voltarPasso() {
    if (passo > 0) setPasso(p => p - 1)
  }

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') { onFechar(); return }
      const botoes = passo > 0 ? [0, 1, 2] : [0, 2]
      const pos = botoes.indexOf(foco)
      if (acao === 'esquerda' || acao === 'cima') {
        setFoco(botoes[(pos - 1 + botoes.length) % botoes.length])
      } else if (acao === 'direita' || acao === 'baixo') {
        setFoco(botoes[(pos + 1) % botoes.length])
      } else if (acao === 'confirmar') {
        if (foco === 0) onFechar()
        else if (foco === 1) voltarPasso()
        else avancar()
      }
    },
  })

  return (
    <div className="cf st-tela st-subtela">
      <div className="st-subtela-miolo">
        <header className="st-subtela-topo">
          <ArteImg nome="placa" className="st-topo-placa" decorativa />
          <h2 className="st-subtela-titulo">
            {tt('cf.menu_como_jogar')} ({passo + 1}/{passos.length})
          </h2>
        </header>

        <div className="st-painel-arte">
          <ArteImg nome="painel" fallbackNome="placa" className="st-painel-fundo" decorativa />
          <div className="st-painel-conteudo">
            <h3 className="st-tut-titulo">{passos[passo].titulo}</h3>
            <p className="cf-texto">{passos[passo].texto}</p>
          </div>
        </div>

        <div className="st-subtela-rodape">
          <button
            type="button"
            className={`cf-btn cf-btn-sec${foco === 0 && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(0)) : undefined}
            onClick={onFechar}
          >
            {tt('cf.pular')}
          </button>
          {passo > 0 && (
            <button
              type="button"
              className={`cf-btn cf-btn-sec${foco === 1 && focoAtivo ? ' is-foco' : ''}`}
              onMouseEnter={modo === 'mouse' ? (() => setFoco(1)) : undefined}
              onClick={voltarPasso}
            >
              {tt('cf.anterior')}
            </button>
          )}
          <button
            type="button"
            className={`cf-btn${foco === 2 && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(2)) : undefined}
            onClick={avancar}
          >
            {ultimo ? tt('cf.entendi') : tt('cf.proximo')}
          </button>
        </div>
      </div>
      <BarraDicas modo={modo} mostrarVoltar tt={tt} />
    </div>
  )
}

export function TelaOpcoes({ opcoes, onAlterar, onVoltar, tt }) {
  const itens = [
    { chave: 'sfx', label: tt('cf.op_sfx') },
    { chave: 'musica', label: tt('cf.op_musica') },
    { chave: 'reduzirMovimento', label: tt('cf.op_reduzir_mov') },
  ]
  const [foco, setFoco] = useState(0) // 0..2 itens, 3 voltar

  function alternar(chave) {
    onAlterar({ ...opcoes, [chave]: !opcoes[chave] })
  }

  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar') { onVoltar(); return }
      if (acao === 'cima') setFoco(f => (f - 1 + itens.length + 1) % (itens.length + 1))
      else if (acao === 'baixo') setFoco(f => (f + 1) % (itens.length + 1))
      else if (acao === 'confirmar' || acao === 'esquerda' || acao === 'direita') {
        if (foco === itens.length) {
          if (acao === 'confirmar') onVoltar()
        } else {
          alternar(itens[foco].chave)
        }
      }
    },
  })

  return (
    <SubtelaBase
      titulo={tt('cf.menu_opcoes')}
      onVoltar={onVoltar}
      tt={tt}
      modo={modo}
      focoAtivo={focoAtivo}
      focoVoltar={foco === itens.length}
      onFocoVoltar={() => setFoco(itens.length)}
    >
      <div className="st-opcoes-lista">
        {itens.map((item, idx) => (
          <button
            key={item.chave}
            type="button"
            className={`cf-btn st-opcao-btn${foco === idx && focoAtivo ? ' is-foco' : ''}`}
            onMouseEnter={modo === 'mouse' ? (() => setFoco(idx)) : undefined}
            onClick={() => alternar(item.chave)}
          >
            <span>{item.label}</span>
            <b>{opcoes[item.chave] ? tt('cf.ligado') : tt('cf.desligado')}</b>
          </button>
        ))}
      </div>
      {isSwitch() && <p className="st-nota-rodape">{tt('cf.op_switch_nota')}</p>}
    </SubtelaBase>
  )
}

export function TelaCreditos({ onVoltar, tt }) {
  const { modo, focoAtivo } = useControle({
    onAcao: acao => {
      if (acao === 'voltar' || acao === 'confirmar') onVoltar()
    },
  })

  return (
    <SubtelaBase titulo={tt('cf.menu_creditos')} onVoltar={onVoltar} tt={tt} modo={modo} focoAtivo={focoAtivo}>
      <p className="st-destaque">{tt('cf.titulo')}</p>
      <p className="cf-texto">{tt('cf.creditos_criacao')}</p>
      <p className="cf-texto">{tt('cf.creditos_universo')}</p>
    </SubtelaBase>
  )
}
