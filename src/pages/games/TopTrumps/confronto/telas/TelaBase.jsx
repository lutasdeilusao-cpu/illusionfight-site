// Casca única de tela do Super Trunfo LDI (100dvh, topo / miolo / rodapé, 9-slice).
import { useRef } from 'react'
import useControle from '../useControle'
import ArteImg from './ArteImg'
import BarraDicas from './BarraDicas'
import './Base.css'

export function useNavegacaoPainel(painelRef, onVoltar, ativo = true) {
  return useControle({
    ativo,
    onAcao: acao => {
      if (acao === 'voltar') { onVoltar?.(); return }
      const botoes = [...(painelRef.current?.querySelectorAll('button:not(:disabled)') || [])]
      if (!botoes.length) return
      const atual = botoes.indexOf(document.activeElement)
      if (acao === 'confirmar') { botoes[Math.max(0, atual)].click(); return }
      if (acao === 'inspecionar') return
      const delta = ['cima', 'esquerda', 'anterior'].includes(acao) ? -1 : 1
      botoes[atual < 0 ? 0 : (atual + delta + botoes.length) % botoes.length].focus()
    },
  })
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
  extras = null,
  containerRef = null,
  tt,
  children,
  ...rest
}) {
  const internoRef = useRef(null)
  const alvoRef = containerRef || internoRef
  const controle = useNavegacaoPainel(alvoRef, onVoltar, !controleExterno && Boolean(onVoltar))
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
          <BarraDicas modo={modo} mostrarVoltar={mostrarVoltar ?? Boolean(onVoltar)} tt={tt} />
        )}
      </footer>

      {extras}
    </div>
  )
}
