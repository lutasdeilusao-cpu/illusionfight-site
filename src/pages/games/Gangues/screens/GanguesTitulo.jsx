// Tela de título: logo sobre a Pista à noite, "aperte qualquer botão" e o menu
// (Jogar / Opções). Aparece uma vez por aba (sessionStorage).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { sfx } from '../../../../lib/sfx'
import { useModoControle } from '../hooks/ganguesControle'
import GanguesOpcoes from '../components/GanguesOpcoes'
import fundo from '../assets/ui/titulo-fundo.webp'
import './GanguesTitulo.css'

const LOGOS = import.meta.glob('../assets/logos/logo-*.png', { eager: true, import: 'default' })
const CHAVE = 'ldi-gangues-titulo-visto'

export const tituloJaVisto = () => { try { return sessionStorage.getItem(CHAVE) === '1' } catch { return false } }

export default function GanguesTitulo({ t, lang, onJogar }) {
  const [menu, setMenu] = useState(false)
  const [opcoes, setOpcoes] = useState(false)
  const modo = useModoControle()
  const jogar = () => { sfx.select?.(); try { sessionStorage.setItem(CHAVE, '1') } catch { /* sem storage: aparece de novo no próximo carregamento */ } onJogar() }
  // Primeiro toque/clique/tecla/botão do controle em qualquer lugar abre o menu.
  useEffect(() => {
    if (menu) return
    const abrir = () => setMenu(true)
    const tecla = e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      e.preventDefault()
      sfx.select?.()
      setMenu(true)
    }
    window.addEventListener('pointerdown', abrir)
    window.addEventListener('keydown', tecla)
    return () => { window.removeEventListener('pointerdown', abrir); window.removeEventListener('keydown', tecla) }
  }, [menu])
  // No menu, o "Jogar" já nasce com o foco (teclado e controle).
  useEffect(() => { if (menu) document.querySelector('.gang-titulo__jogar')?.focus() }, [menu])
  const logo = LOGOS[`../assets/logos/logo-${lang}.png`] || LOGOS['../assets/logos/logo-pt.png']

  return (
    <div className="gang-titulo" style={{ '--titulo-fundo': `url(${fundo})` }}>
      <motion.img className="gang-titulo__logo" src={logo} alt="LDI Gangues" initial={{ opacity: 0, scale: 0.9, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8 }} draggable="false" />
      <AnimatePresence mode="wait">
        {!menu ? (
          <motion.p key="aperte" className="gang-titulo__aperte" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {t(modo === 'toque' ? 'games.gangues.titulo.toque' : 'games.gangues.titulo.aperte')}
          </motion.p>
        ) : (
          <motion.nav key="menu" className="gang-titulo__menu" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <button type="button" className="gk-botao gang-titulo__jogar" onClick={jogar}>{t('games.gangues.titulo.jogar')}</button>
            <button type="button" className="gk-botao" onClick={() => setOpcoes(true)}>{t('games.gangues.opcoes.titulo')}</button>
          </motion.nav>
        )}
      </AnimatePresence>
      {opcoes && <GanguesOpcoes t={t} onFechar={() => setOpcoes(false)} />}
    </div>
  )
}
