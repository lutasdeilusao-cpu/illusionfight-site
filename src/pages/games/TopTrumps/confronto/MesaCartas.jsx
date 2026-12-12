import { useLanguage } from '../../../../context/LanguageContext'
import ArteImg from './telas/ArteImg'
import Carta, { ATRIBUTOS_ORDEM } from './Carta'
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
  mostrarAcoes = true,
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
      {mostrarAcoes && (
        <div className="cf-acoes">
          <button
            className={`cf-btn${focoAtivo && escolhida ? ' is-foco' : ''}`}
            disabled={!escolhida || estadoMao === 'voando' || estadoMao === 'embaralhando'}
            onClick={onConfirmar}
          >
            {tt('cf.confirmar_carta')}
          </button>
        </div>
      )}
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

const FICHAS = [
  'ui/ficha_25_caveira', 'ui/ficha_50_raio', 'ui/ficha_100_katana',
  'ui/ficha_250_machado', 'ui/ficha_500_coroa',
]

export function PilhaFichas({ reduzida, valor }) {
  const total = valor >= 500 ? 5 : valor >= 100 ? 4 : 3
  return (
    <div className={`st-pilha-fichas${reduzida ? ' is-sem-movimento' : ''}`} aria-hidden="true">
      {FICHAS.slice(0, total).reverse().map(nome => (
        <ArteImg key={nome} nome={nome} fallbackNome="ui/slot_simbolo_ficha" decorativa />
      ))}
    </div>
  )
}

export function RetratoComFala({ rival, fala, expressao, tt }) {
  const { locale } = useLanguage()
  const nome = tt(`cf.hist_rival_${rival}`)
  const pose = fala?.pose?.split('_').at(-1) ?? expressao
  const reacao = { convencido: 'rindo', focado: 'serio' }[pose] ?? pose
  const texto = fala?.texto ?? fala
  const frase = fala?.textoChave ? tt(fala.textoChave) : texto?.[locale] ?? texto?.pt
  return (
    <figure className="st-rival-cena">
      <ArteImg nome={`reacoes/${rival}_${reacao}`} fallbackNome={`rivais/${rival}`}
        className="st-rival-retrato" alt={nome} />
      <figcaption className="st-rival-fala">
        <strong>{nome}</strong>
        {frase && <blockquote>{frase}</blockquote>}
      </figcaption>
    </figure>
  )
}

export function PlacarFinal({ placar, tt, saldo, rival, fala, trofeu, reduzirMovimento }) {
  const [pJ, pIA] = placar
  const venceu = pJ > pIA
  return (
    <section className="cf-placar-final st-resultado-cena">
      <RetratoComFala rival={rival} fala={fala} expressao={venceu ? 'surpreso' : 'rindo'} tt={tt} />
      <div className="st-resultado-placar">
        <h2>{venceu ? tt('cf.venceu_partida') : tt('cf.resultado_rival_venceu', { rival: tt(`cf.hist_rival_${rival}`) })}</h2>
        <div className="cf-fichas-placar" role="group" aria-label={tt('cf.placar_final', { pJ, pIA })}>
          <div className={`cf-fichas-lado is-jogador${venceu ? ' is-vencedor' : ''}`}>
            <span className="cf-fichas-nome">{tt('cf.voce')}</span>
            <strong className="cf-fichas-num">{pJ}</strong>
          </div>
          <span className="cf-fichas-vs" aria-hidden="true">×</span>
          <div className={`cf-fichas-lado is-ia${venceu ? '' : ' is-vencedor'}`}>
            <span className="cf-fichas-nome">{tt(`cf.hist_rival_${rival}`)}</span>
            <strong className="cf-fichas-num">{pIA}</strong>
          </div>
        </div>
        {(saldo != null || trofeu) && (
          <div className="st-resultado-premios">
            {saldo != null && (
              <div>
                {saldo > 0 && <PilhaFichas valor={saldo} reduzida={reduzirMovimento} />}
                <p>{tt('cf.cass_saldo_partida', { n: saldo > 0 ? `+${saldo}` : saldo })}</p>
              </div>
            )}
            {trofeu && <ArteImg nome={`trofeu_${trofeu}`} fallbackNome="trofeu_platina"
              className="st-resultado-trofeu" alt={tt('cf.resultado_trofeu')} />}
          </div>
        )}
      </div>
    </section>
  )
}

export function AcoesPlacar({ tt, campanha, foco, onFoco, onSair, onRevanche }) {
  return (
    <div className="cf-acoes">
      <button type="button" className={`cf-btn${foco === 0 ? ' is-foco' : ''}`} onFocus={() => onFoco(0)} onClick={onSair}>
        {tt(campanha ? 'cf.voltar' : 'cf.cass_mesa')}
      </button>
      {onRevanche && (
        <button type="button" className={`cf-btn${foco === 1 ? ' is-foco' : ''}`} onFocus={() => onFoco(1)} onClick={onRevanche}>
          {tt('cf.e4_revanche')}
        </button>
      )}
    </div>
  )
}

export function ModalSair({ focoAtivo, focoSair, onContinuar, onSair, tt, comAposta }) {
  return (
    <div className="cf-modal-fundo" role="dialog" aria-modal="true" aria-label={tt('cf.sair_partida')}>
      <div className="cf-modal">
        <p className="cf-modal-titulo">{tt('cf.sair_titulo')}</p>
        <p className="cf-modal-texto">{tt(comAposta ? 'cf.cass_sair_aposta' : 'cf.sair_texto')}</p>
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

export function primeiroAtribLivre(gastos) {
  return ATRIBUTOS_ORDEM.find(k => !gastos.includes(k)) || null
}

export function moverAtrib(atual, direcao, gastos) {
  const livres = ATRIBUTOS_ORDEM.filter(k => !gastos.includes(k))
  if (!livres.length) return null
  const idx = atual ? ATRIBUTOS_ORDEM.indexOf(atual) : -1
  if (idx === -1) return livres[0]
  const dr = direcao === 'baixo' ? 1 : direcao === 'cima' ? -1 : 0
  const dc = direcao === 'direita' ? 1 : direcao === 'esquerda' ? -1 : 0
  let r = Math.floor(idx / 3)
  let c = idx % 3
  for (let passo = 0; passo < 9; passo++) {
    r = (r + dr + 3) % 3
    c = (c + dc + 3) % 3
    if (passo === 2 && (dr !== 0 || dc !== 0)) {
      const posLivre = livres.indexOf(atual)
      const delta = (dr > 0 || dc > 0) ? 1 : -1
      return livres[(posLivre + delta + livres.length) % livres.length]
    }
    const cand = ATRIBUTOS_ORDEM[r * 3 + c]
    if (!gastos.includes(cand)) return cand
  }
  return livres[0]
}
