// Casca única de tela do Super Trunfo LDI (100dvh, topo / miolo / rodapé, 9-slice).
import { useLayoutEffect, useRef } from 'react'
import useControle from '../useControle'
import ArteImg from './ArteImg'
import BarraDicas from './BarraDicas'
import './Base.css'

export function useNavegacaoPainel(painelRef, onVoltar, ativo = true, { focoInicial, onInspecionar } = {}) {
  const botoesVisiveis = () => [...(painelRef.current?.querySelectorAll('button:not(:disabled)') || [])]
    .filter(botao => botao.getClientRects().length && !botao.closest('[inert]'))
  const controle = useControle({
    ativo,
    onAcao: acao => {
      if (acao === 'voltar') { onVoltar?.(); return }
      const botoes = botoesVisiveis()
      if (!botoes.length) return
      const atual = botoes.includes(document.activeElement) ? document.activeElement
        : botoes.find(botao => focoInicial && botao.matches(focoInicial)) ?? botoes[0]
      if (acao === 'confirmar') { atual.click(); return }
      if (acao === 'inspecionar') { onInspecionar?.(atual); return }
      const indice = botoes.indexOf(atual)
      if (acao === 'anterior' || acao === 'proximo') {
        const delta = acao === 'anterior' ? -1 : 1
        botoes[(indice + delta + botoes.length) % botoes.length].focus()
        return
      }
      const horizontal = acao === 'esquerda' || acao === 'direita'
      const sinal = acao === 'esquerda' || acao === 'cima' ? -1 : 1
      const centro = botao => {
        const { x, y, width, height } = botao.getBoundingClientRect()
        return [x + width / 2, y + height / 2]
      }
      const [x, y] = centro(atual)
      const vizinhos = botoes.flatMap(botao => {
        const [bx, by] = centro(botao)
        const frente = sinal * (horizontal ? bx - x : by - y)
        const lateral = Math.abs(horizontal ? by - y : bx - x)
        return frente > 4 ? [{ botao, custo: frente + lateral * 3 }] : []
      })
      vizinhos.sort((a, b) => a.custo - b.custo)[0]?.botao.focus()
    },
  })
  useLayoutEffect(() => {
    if (!ativo || !controle.focoAtivo || painelRef.current?.contains(document.activeElement)) return
    const botoes = botoesVisiveis()
    const inicial = botoes.find(botao => focoInicial && botao.matches(focoInicial)) ?? botoes[0]
    inicial?.focus({ preventScroll: true })
  })
  return controle
}

export default function TelaBase({
  titulo,
  topo,
  topoDireita = null,
  rodape,
  onVoltar,
  rotuloVoltar,
  lista = false,
  largo = false,
  fundo = null,
  fallbackFundo = 'mesa_rua',
  className = '',
  controleExterno = false,
  modo: modoExterno,
  mostrarVoltar,
  esconderDicas = false,
  focoInicial,
  onInspecionar,
  extras = null,
  containerRef = null,
  tt,
  children,
  ...rest
}) {
  const internoRef = useRef(null)
  const alvoRef = containerRef || internoRef
  const controle = useNavegacaoPainel(alvoRef, onVoltar, !controleExterno && Boolean(onVoltar), { focoInicial, onInspecionar })
  const modo = controleExterno ? modoExterno : controle.modo

  const temTopo = topo !== undefined ? topo !== null && topo !== false : Boolean(titulo || topoDireita)
  const renderRodapeAcoes = rodape !== undefined
    ? rodape
    : (onVoltar ? (
      <button type="button" className="cf-btn cf-btn-sec st-shell-voltar" onClick={onVoltar}>
        {rotuloVoltar || tt('cf.voltar')}
      </button>
    ) : null)

  const classes = [
    'cf',
    'st-shell',
    lista ? 'is-lista' : '',
    largo ? 'is-largo' : '',
    className,
  ].filter(Boolean).join(' ')

  return (
    <div ref={alvoRef} className={classes} data-modo={modo} {...rest}>
      {fundo && (
        <ArteImg nome={fundo} fallbackNome={fallbackFundo} className="st-shell-fundo" decorativa />
      )}

      <header className="st-shell-topo">
        {topo !== undefined ? topo : (
          temTopo && (
            <>
              <div className="st-moldura-placa">
                <h2 className="st-shell-titulo">{titulo}</h2>
              </div>
              {topoDireita}
            </>
          )
        )}
      </header>

      <main className="st-shell-miolo">
        {children}
      </main>

      <footer className="st-shell-rodape">
        {renderRodapeAcoes && (
          <div className="st-shell-rodape-acoes">{renderRodapeAcoes}</div>
        )}
        {!esconderDicas && tt && (
          <BarraDicas inspecionar={Boolean(onInspecionar)} modo={modo} mostrarVoltar={mostrarVoltar ?? Boolean(onVoltar)} tt={tt} />
        )}
      </footer>

      {extras}
    </div>
  )
}
