// OPÇÕES do LDI Gangues (Isaias, 01/10/2026: "coloca um painel de controles no
// menu do jogo... controle de áudio pro sound effects — o jogo não tem trilha
// sonora, a gente oferece a Rádio Nina... e tem que avisar caso você esteja
// jogando no computador"). Abre da tela de fundar gangue e do lobby.
//   • SOM — efeitos liga/desliga + volume (lib/sfx), e a Rádio Nina como a
//     trilha do jogo (o mesmo tocador do site, useRadio).
//   • CONTROLES — o mapa do teclado (hooks/useGanguesTeclado.js); no
//     computador avisa que dá pra jogar só no teclado.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { sfx } from '../../../../lib/sfx'
import { useRadio } from '../../../../components/RadioNina/RadioNinaContext'
import useGanguesTeclado from '../hooks/useGanguesTeclado'
import { useModoControle, noComputador } from '../hooks/ganguesControle'
import GanguesIcone from './GanguesIcone'
import { useLanguage } from '../../../../context/LanguageContext'
import { dicasDesligadas, desligarDicas } from '../hooks/useGanguesDicasMundo'
import './GanguesOpcoes.css'

const PROMPTS = import.meta.glob('../assets/ui/prompts/kb-*.svg', { eager: true, import: 'default' })
const ICONES = import.meta.glob('../assets/ui/icone-*.webp', { eager: true, import: 'default' })
const icone = nome => ICONES[`../assets/ui/icone-${nome}.webp`]
const SETAS = ['seta-cima', 'seta-baixo', 'seta-esquerda', 'seta-direita']

// ação → teclas (nome do kb-*.svg; '…' é texto), e as alternativas depois do "ou"
const TECLAS = [
  ['setas', SETAS, 'ou', ['w', 'a', 's', 'd']],
  ['interagir', ['e'], 'ou', ['enter', 'espaco']],
  ['voltar', ['escape']],
  ['opcao', ['1', '…', '9']],
  ['atacar', ['a']],
  ['briga_auto', ['b']],
  ['mochila', ['i']],
  ['ficha', ['f']],
  ['menu', ['m']],
  ['navegar', SETAS, 'ou', ['tab']],
]

const Tecla = ({ k, t }) => (PROMPTS[`../assets/ui/prompts/kb-${k}.svg`]
  ? <img src={PROMPTS[`../assets/ui/prompts/kb-${k}.svg`]} alt={k === 'espaco' ? t('games.gangues.opcoes.espaco') : k} draggable="false" />
  : <em>{k}</em>)

function Liga({ t, ligado, onClick, children }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} className={`gk-botao gang-opcoes__switch${ligado ? ' is-on' : ''}`} onClick={onClick}>
      {children}<small>{t(ligado ? 'games.gangues.opcoes.ligado' : 'games.gangues.opcoes.desligado')}</small><i aria-hidden="true"><b /></i>
    </button>
  )
}

function Faixa({ rotulo, valor, onChange, disabled, onPointerUp }) {
  return (
    <label className={`gang-opcoes__faixa${disabled ? ' is-off' : ''}`}>
      <span>{rotulo}<b>{Math.round(valor * 100)}%</b></span>
      <input type="range" min="0" max="1" step="0.05" value={valor} disabled={disabled} style={{ '--cheio': `${valor * 100}%` }} onChange={e => onChange(Number(e.target.value))} onPointerUp={onPointerUp} />
    </label>
  )
}

export default function GanguesOpcoes({ t, onFechar }) {
  const radio = useRadio()
  const [somLigado, setSomLigado] = useState(sfx.enabled)
  const [volume, setVolume] = useState(sfx.volume)
  const pc = noComputador()
  const modo = useModoControle()
  const { locale, changeLocale } = useLanguage()
  const [dicasOff, setDicasOff] = useState(dicasDesligadas)

  useGanguesTeclado({ escape: () => onFechar() }, true, 1)

  const alternarSom = () => { sfx.toggle(); setSomLigado(sfx.enabled); if (sfx.enabled) sfx.select?.() }
  const mudarVolume = v => { sfx.setVolume(v); setVolume(v) }
  const radioNoAr = radio.estado !== 'oculto' && Boolean(radio.faixaAtual)

  return createPortal(
    <div className="gang-opcoes" role="dialog" aria-modal="true" aria-label={t('games.gangues.opcoes.titulo')}>
      <button type="button" tabIndex={-1} className="gang-opcoes__fundo" onClick={onFechar} aria-label={t('games.gangues.opcoes.fechar')} />
      <div className="gang-opcoes__card">
        <h2 className="gang-opcoes__titulo"><GanguesIcone arte={icone('opcoes')} emoji="⚙" />{t('games.gangues.opcoes.titulo')}</h2>

        <div className="gang-opcoes__corpo">
          <section className="gang-opcoes__secao">
            <h3>{t('games.gangues.opcoes.som')}</h3>
            <Liga t={t} ligado={somLigado} onClick={alternarSom}>{t('games.gangues.opcoes.efeitos')}</Liga>
            <Faixa rotulo={t('games.gangues.opcoes.volume')} valor={volume} disabled={!somLigado} onChange={mudarVolume} onPointerUp={() => sfx.select?.()} />
            <p className="gang-opcoes__nota">{t('games.gangues.opcoes.sem_trilha')}</p>
            <button type="button" className="gk-botao gang-opcoes__switch" onClick={() => (radioNoAr ? radio.alternar() : radio.ligar('gangues'))}>
              <span className="gang-opcoes__radio">{t('games.gangues.opcoes.radio')}{radioNoAr && <small>{radio.faixaAtual.titulo}</small>}</span>
              <small>{radio.tocando ? `⏸ ${t('games.gangues.opcoes.pausar_radio')}` : `▶ ${t('games.gangues.opcoes.ligar_radio')}`}</small>
            </button>
            <Faixa rotulo={t('games.gangues.opcoes.volume_radio')} valor={radio.volume} onChange={radio.setVolume} />
          </section>

          <section className="gang-opcoes__secao">
            <h3>{t('games.gangues.opcoes.jogo')}</h3>
            <span className="gang-opcoes__rotulo">{t('games.gangues.opcoes.idioma')}</span>
            <div className="gang-opcoes__idiomas">
              {['pt', 'en', 'es'].map(l => <button key={l} type="button" aria-pressed={locale === l} className={`gk-botao${locale === l ? ' is-ativo' : ''}`} onClick={() => changeLocale(l)}>{l.toUpperCase()}</button>)}
            </div>
            <Liga t={t} ligado={!dicasOff} onClick={() => { desligarDicas(!dicasOff); setDicasOff(!dicasOff) }}>{t('games.gangues.opcoes.dicas')}</Liga>
          </section>

          <section className="gang-opcoes__secao">
            <h3>{t('games.gangues.opcoes.controles')}</h3>
            <p className="gang-opcoes__detectado">{t('games.gangues.controle.opcao')}<b>{t(`games.gangues.controle.${modo}`)}</b></p>
            <p className="gang-opcoes__nota">{t(pc ? 'games.gangues.opcoes.aviso_pc' : 'games.gangues.opcoes.aviso_toque')}</p>
            <ul className="gang-opcoes__teclas">
              {TECLAS.map(([acao, teclas, liga, outras]) => (
                <li key={acao}>
                  <span>{t(`games.gangues.opcoes.teclas.${acao}`)}</span>
                  <span className="gang-opcoes__keys">
                    {teclas.map(k => <Tecla key={k} k={k} t={t} />)}
                    {liga && <small>{t(`games.gangues.opcoes.${liga}`)}</small>}
                    {(outras || []).map(k => <Tecla key={k} k={k} t={t} />)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <button type="button" className="gk-botao gang-opcoes__fechar" onClick={onFechar}>{t('games.gangues.opcoes.fechar')}</button>
      </div>
    </div>,
    document.body,
  )
}
