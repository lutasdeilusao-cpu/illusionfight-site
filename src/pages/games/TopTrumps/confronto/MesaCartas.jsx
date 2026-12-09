import Carta from './Carta'
import versoUrl from '../arte/verso.webp'
import pptPedraUrl from '../arte/ppt-pedra.webp'
import pptPapelUrl from '../arte/ppt-papel.webp'
import pptTesouraUrl from '../arte/ppt-tesoura.webp'

const PPT_IMG = { pedra: pptPedraUrl, papel: pptPapelUrl, tesoura: pptTesouraUrl }

export function LequeMao({
  maoJogador,
  estadoMao,
  escolhida,
  focoAtivo,
  onAbrirZoom,
  onConfirmar,
  tt,
}) {
  return (
    <>
      <p className="cf-instr">
        {estadoMao === 'embaralhando'
          ? tt('cf.embaralhando')
          : tt('cf.escolha_carta')}
      </p>
      <div className="cf-leque-palco">
        <div className={`cf-leque is-${estadoMao}`} role="listbox" aria-label={tt('cf.sua_mao')}>
          <div className="cf-monte" aria-hidden="true">
            <img src={versoUrl} alt="" draggable={false} />
          </div>
          {maoJogador.map((c, i) => {
            const off = i - (maoJogador.length - 1) / 2
            const ang = off * 7
            const arc = off * off * 7
            const selAtual = escolhida === c
            const focadoAtual = focoAtivo && selAtual
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={selAtual}
                className={`cf-leque-carta${selAtual ? ' is-sel' : ''}${focadoAtual ? ' is-foco' : ''}`}
                style={{ '--i': i, '--off': off, '--ang': `${ang}deg`, '--arc': `${arc}px` }}
                disabled={estadoMao === 'voando' || estadoMao === 'embaralhando'}
                onClick={() => onAbrirZoom(c, i)}
              >
                <span className="cf-leque-flip">
                  <span className="cf-leque-face is-frente">
                    <Carta carta={c} tamanho="mini" selecionada={selAtual} />
                  </span>
                  <span className="cf-leque-face is-verso" aria-hidden="true">
                    <img src={versoUrl} alt="" draggable={false} />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="cf-acoes">
        <button
          className={`cf-btn${focoAtivo && escolhida ? ' is-foco' : ''}`}
          disabled={!escolhida || estadoMao === 'voando' || estadoMao === 'embaralhando'}
          onClick={onConfirmar}
        >
          {tt('cf.confirmar_carta')}
        </button>
      </div>
    </>
  )
}

export function PainelPPT({ opcoes, ppt, focoAtivo, focoPpt, quem, onJogar, tt }) {
  return (
    <>
      <p className="cf-instr"><b>{tt('cf.ppt_titulo')}</b> {tt('cf.ppt_sub')}</p>
      {ppt.length > 0 && (
        <div className="cf-ppt-hist">
          {ppt.map((x, i) => (
            <div key={i} className="cf-ppt-linha">
              <img src={PPT_IMG[x.m]} alt={tt(`cf.ppt_${x.m}`)} className="cf-ppt-mini" />
              <span>×</span>
              <img src={PPT_IMG[x.mIA]} alt={tt(`cf.ppt_${x.mIA}`)} className="cf-ppt-mini" />
              <b>→ {quem(x.r)}</b>
            </div>
          ))}
        </div>
      )}
      <div className="cf-acoes cf-ppts">
        {opcoes.map((m, i) => (
          <button
            key={m}
            className={`cf-ppt is-${m}${focoAtivo && focoPpt === i ? ' is-foco' : ''}`}
            aria-label={tt(`cf.ppt_${m}`)}
            onClick={() => onJogar(m)}
          >
            <span>{tt(`cf.ppt_${m}`)}</span>
          </button>
        ))}
      </div>
    </>
  )
}

export function MesaCartas({
  cartaJ,
  cartaIA,
  revelarIA = false,
  descartando = false,
  tt,
}) {
  if (!cartaJ && !cartaIA) return null

  return (
    <div className={`cf-mesa-cartas${descartando ? ' is-descartando' : ''}`}>
      {cartaJ && (
        <div className="cf-mesa-slot is-jogador">
          <span className="cf-mesa-etiqueta">{tt('cf.voce')}</span>
          <div className="cf-mesa-carta-wrap">
            <Carta carta={cartaJ} tamanho="mini" />
          </div>
        </div>
      )}

      {cartaIA && (
        <div className="cf-mesa-slot is-ia">
          <span className="cf-mesa-etiqueta">{tt('cf.ia')}</span>
          <div className={`cf-mesa-carta-wrap cf-ia-flip${revelarIA ? ' is-revelada' : ''}`}>
            <div className="cf-ia-flip-inner">
              <div className="cf-ia-face is-verso" aria-hidden={revelarIA}>
                <img src={versoUrl} alt={tt('cf.carta_virada')} draggable={false} />
              </div>
              <div className="cf-ia-face is-frente" aria-hidden={!revelarIA}>
                <Carta carta={cartaIA} tamanho="mini" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function PlacarFinal({ placar, tt }) {
  const [pJ, pIA] = placar
  const venceu = pJ > pIA
  const fichasJ = Array.from({ length: pJ }, (_, i) => i)
  const fichasIA = Array.from({ length: pIA }, (_, i) => i)

  return (
    <div className="cf-painel cf-placar-final">
      <p className="cf-titulo">
        {venceu ? tt('cf.venceu_partida') : tt('cf.ia_venceu_partida')}
      </p>
      <div className="cf-fichas-placar" aria-label={tt('cf.placar_final', { pJ, pIA })}>
        <div className={`cf-fichas-lado is-jogador${venceu ? ' is-vencedor' : ''}`}>
          <span className="cf-fichas-nome">{tt('cf.voce')}</span>
          <div className="cf-fichas-pilha" aria-hidden="true">
            {fichasJ.map(i => (
              <span key={i} className="cf-ficha-disco" />
            ))}
          </div>
          <strong className="cf-fichas-num">{pJ}</strong>
        </div>

        <span className="cf-fichas-vs" aria-hidden="true">×</span>

        <div className={`cf-fichas-lado is-ia${!venceu ? ' is-vencedor' : ''}`}>
          <span className="cf-fichas-nome">{tt('cf.ia')}</span>
          <div className="cf-fichas-pilha" aria-hidden="true">
            {fichasIA.map(i => (
              <span key={i} className="cf-ficha-disco" />
            ))}
          </div>
          <strong className="cf-fichas-num">{pIA}</strong>
        </div>
      </div>
      <p className="cf-texto">{tt('cf.placar_final', { pJ, pIA })}</p>
    </div>
  )
}

export function ModalSair({ focoAtivo, focoSair, onContinuar, onSair, tt }) {
  return (
    <div className="cf-modal-fundo" role="dialog" aria-modal="true" aria-label={tt('cf.sair_partida')}>
      <div className="cf-modal">
        <p className="cf-modal-titulo">{tt('cf.sair_titulo')}</p>
        <p className="cf-modal-texto">{tt('cf.sair_texto')}</p>
        <div className="cf-acoes">
          <button
            type="button"
            className={`cf-btn cf-btn-sec${focoAtivo && focoSair === 0 ? ' is-foco' : ''}`}
            onClick={onContinuar}
          >
            {tt('cf.continuar')}
          </button>
          <button
            type="button"
            className={`cf-btn${focoAtivo && focoSair === 1 ? ' is-foco' : ''}`}
            onClick={onSair}
          >
            {tt('cf.sair')}
          </button>
        </div>
      </div>
    </div>
  )
}
