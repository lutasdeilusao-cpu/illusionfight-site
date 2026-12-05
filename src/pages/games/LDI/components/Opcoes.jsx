import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useRadio } from '../../../../components/RadioNina/RadioNinaContext'
import icoRadio from '../../../../assets/images/characters/nina-radio.webp'
import { focarPrimeiro, useModoControle } from '../controle/lendasControle'
import { usePreferencias, mudarPref, TEMPOS, TEXTOS } from '../controle/preferencias'
import { volumes, mudarVolume, estaMudo, alternarMudo, somEscolha } from '../batalha/som'
import icoEfeitos from '../assets/ui/op-efeitos.webp'
import icoMusica from '../assets/ui/op-musica.webp'
import icoTexto from '../assets/ui/op-texto.webp'
import icoVelocidade from '../assets/ui/op-velocidade.webp'
import icoIdioma from '../assets/ui/op-idioma.webp'
import icoControle from '../assets/ui/op-controle.webp'
import icoMudo from '../assets/ui/op-mudo.webp'
import icoLuta from '../assets/ui/icone-luta.webp'
import chaveOn from '../assets/ui/chave-on.webp'
import chaveOff from '../assets/ui/chave-off.webp'
import '../styles/opcoes.css'

// Opções do Lendas, como menu de jogo: som (efeitos, música, mudo), leitura
// (tamanho do texto, tempo do quadro), jogo (idioma; vitória automática só no dev) e
// controles (dispositivo detectado + teclas). Tudo é preferência do aparelho.
// Abre da tela de título e do menu de pausa. Esc/B volta.
export default function Opcoes({ t, onFechar }) {
  const { locale, changeLocale } = useLanguage()
  const { tocando: radioTocando, alternar: alternarRadio } = useRadio()
  const prefs = usePreferencias()
  const modo = useModoControle()
  const [vol, setVol] = useState(volumes)
  const [mudo, setMudo] = useState(estaMudo)
  // só ao ABRIR: quem abre passa onFechar novo a cada render (o menu redesenha
  // a cada 2 s com o celular ligado) e o seletor voltava pro topo sozinho
  const fecharRef = useRef(onFechar)
  fecharRef.current = onFechar
  useEffect(() => {
    const tm = setTimeout(() => focarPrimeiro('.ld-op input'), 150)
    const h = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharRef.current() } }
    window.addEventListener('keydown', h, true)
    return () => { clearTimeout(tm); window.removeEventListener('keydown', h, true) }
  }, [])

  const volume = (qual, v) => { mudarVolume(qual, v); setVol(volumes()); if (qual === 'efeitos') somEscolha() }
  const linha = (ico, rotulo, controle) => (
    <div className="ld-op__linha"><img className="ld-op__ico" src={ico} alt="" /><span className="ld-op__rotulo">{rotulo}</span><div className="ld-op__controle">{controle}</div></div>
  )
  const deslizante = (qual, rotulo) => (
    <span className="ld-op__trilho" style={{ '--v': vol[qual] }}>
      <input type="range" min="0" max="100" step="5" value={Math.round(vol[qual] * 100)} aria-label={rotulo} disabled={mudo}
        onChange={e => volume(qual, Number(e.target.value) / 100)} />
    </span>
  )
  const chave = (ligada, onTrocar, rotulo) => (
    <button type="button" className="ld-op__chave" role="switch" aria-checked={ligada} aria-label={rotulo} onClick={onTrocar}>
      <img src={ligada ? chaveOn : chaveOff} alt="" />
    </button>
  )
  const abas = (lista, atual, rotular, onEscolher) => (
    <div className="ld-op__abas" role="radiogroup">
      {lista.map(v => <button key={v} type="button" role="radio" aria-checked={v === atual} className={`ld-op__aba${v === atual ? ' is-on' : ''}`} onClick={() => onEscolher(v)}>{rotular(v)}</button>)}
    </div>
  )
  const O = k => t(`games.ldi.opcoes.${k}`)

  return (
    <motion.div className="ld-opcoes" role="dialog" aria-label={O('titulo')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
      <motion.div className="lk-painel ld-op" initial={{ scale: 0.94 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()}>
        <h2 className="ld-op__titulo">{O('titulo')}</h2>

        <h3 className="ld-op__secao">{O('som')}</h3>
        {linha(icoEfeitos, O('efeitos'), deslizante('efeitos', O('efeitos')))}
        {linha(icoMusica, O('musica'), deslizante('musica', O('musica')))}
        {linha(icoRadio, O('radio'), chave(radioTocando, alternarRadio, O('radio')))}
        {linha(icoMudo, O('mudo'), chave(mudo, () => setMudo(alternarMudo()), O('mudo')))}

        <h3 className="ld-op__secao">{O('leitura')}</h3>
        {linha(icoTexto, O('texto'), abas(TEXTOS, prefs.texto, v => `${Math.round(v * 100)}%`, v => mudarPref('texto', v)))}
        {linha(icoVelocidade, O('tempo'), abas(TEMPOS, prefs.tempo, v => `${v}s`, v => mudarPref('tempo', v)))}

        <h3 className="ld-op__secao">{O('jogo')}</h3>
        {import.meta.env.DEV && linha(icoLuta, O('auto'), chave(prefs.auto, () => mudarPref('auto', !prefs.auto), O('auto')))}
        {linha(icoIdioma, O('idioma'), abas(['pt', 'en', 'es'], locale, v => v.toUpperCase(), v => changeLocale(v)))}

        <h3 className="ld-op__secao">{O('controles')}</h3>
        {linha(icoControle, O('jogando_com'), <span className="ld-op__modo">{O(`modo_${modo}`)}</span>)}
        <p className="ld-op__teclas">{O(modo === 'toque' ? 'teclas_toque' : modo === 'controle' ? 'teclas_controle' : 'teclas_teclado')}</p>

        <button type="button" className="lk-botao lk-botao--principal" onClick={onFechar}>{O('voltar')}</button>
      </motion.div>
    </motion.div>
  )
}
