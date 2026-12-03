import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { veiaPorId } from '../data/veias'
import { emblemaDe } from '../data/emblemas'
import { habilidadePorId } from '../data/habilidades'
import { somEscolha } from '../batalha/som'

// As escolhas são o último painel da página: cada uma é um quadrinho que se
// toca. A escolhida dá um estalo antes da página virar. Escolha com `decisao`
// pede confirmação em tela cheia antes de valer; escolha trancada mostra a
// Veia e o nível que abririam.
const ESTALO = 380
export default function Escolhas({ t, escolhas, veiaJogador, onEscolher }) {
  const [pendente, setPendente] = useState(null)
  const [escolhida, setEscolhida] = useState(null)

  const valer = ch => { somEscolha(); setEscolhida(ch.id); setTimeout(() => onEscolher(ch), ESTALO) }
  const tocar = ch => {
    if (!ch.disponivel || escolhida) return
    if (ch.decisao) setPendente(ch)
    else valer(ch)
  }

  return (
    <motion.section className="ld-escolhas-painel" initial={{ opacity: 0, y: 18, rotate: -1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.4 }}>
      <p className="ld-escolhas__titulo">{t('games.ldi.jogo.decidir')}</p>
      <ol className={`ld-escolhas${escolhida ? ' tem-escolhida' : ''}`}>
        {escolhas.map((ch, i) => <Cartao key={ch.id} t={t} ch={ch} i={i} veiaJogador={veiaJogador} escolhida={escolhida === ch.id} onClick={() => tocar(ch)} />)}
      </ol>
      {createPortal(
        <AnimatePresence>
          {pendente && (
            <Decisao t={t} ch={pendente}
              onConfirmar={() => { const ch = pendente; setPendente(null); valer(ch) }}
              onVoltar={() => setPendente(null)} />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.section>
  )
}

function Cartao({ t, ch, i, veiaJogador, escolhida, onClick }) {
  const veia = veiaPorId(ch.veia || habilidadePorId(ch.motivo)?.veia)
  if (ch.motivoItem || ch.motivoGrana) ch = { ...ch }
  const classes = ['ld-escolha', !ch.disponivel && 'is-trancada', ch.veia && 'is-veia', ch.decisao && 'is-decisao', escolhida && 'is-escolhida'].filter(Boolean).join(' ')
  return (
    <li>
      <button type="button" className={classes} onClick={onClick} disabled={!ch.disponivel}
        style={veia ? { '--veia-cor': veia.cor } : undefined}>
        <span className="ld-escolha__n">{String(i + 1).padStart(2, '0')}</span>
        <span className="ld-escolha__corpo">
          {ch.veia && <span className="ld-escolha__veia"><img className="ld-emblema-mini" src={emblemaDe(ch.veia)} alt="" /> {t(`games.ldi.veias.${ch.veia}.nome`)} · {t(`games.ldi.veias.${ch.veia}.area`)}</span>}
          <span className="ld-escolha__texto">{ch.label}</span>
          {ch.motivo && <Trava t={t} hab={ch.motivo} veiaJogador={veiaJogador} />}
          {ch.motivoItem && <span className="ld-escolha__requer">{t('games.ldi.jogo.requer_item', { item: t(`games.ldi.itens.${ch.motivoItem}.nome`) })}</span>}
          {ch.motivoGrana && <span className="ld-escolha__requer">{t('games.ldi.jogo.requer_grana', { n: ch.motivoGrana })}</span>}
          {ch.custa && ch.disponivel && <span className="ld-escolha__requer">− $ {ch.custa}</span>}
        </span>
      </button>
    </li>
  )
}

// Porta trancada: o nome da habilidade e, se ela é da Veia do jogador, onde
// se aprende; se é de outra Veia, só dá pra abrir seguindo aquela Veia.
function Trava({ t, hab, veiaJogador }) {
  const h = habilidadePorId(hab)
  const daMinhaVeia = h?.veia === veiaJogador
  return (
    <>
      <span className="ld-escolha__requer">🔒 {t('games.ldi.jogo.requer', { hab: t(`games.ldi.habilidades.${hab}.nome`) })}</span>
      <span className="ld-escolha__dica">
        {daMinhaVeia ? t(`games.ldi.habilidades.${hab}.onde`) : t('games.ldi.jogo.requer_outra', { veia: t(`games.ldi.veias.${h?.veia}.nome`) })}
      </span>
    </>
  )
}

function Decisao({ t, ch, onConfirmar, onVoltar }) {
  const veia = veiaPorId(ch.veia)
  // teclado/controle: o seletor nasce no Confirmar; Esc/B volta
  useEffect(() => {
    const tm = setTimeout(() => document.querySelector('.ld-decisao__ok')?.focus(), 300)
    const h = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onVoltar() } }
    window.addEventListener('keydown', h, true)
    return () => { clearTimeout(tm); window.removeEventListener('keydown', h, true) }
  }, [onVoltar])
  return (
    <motion.div className="ld-decisao" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={veia ? { '--veia-cor': veia.cor } : undefined}>
      <motion.div className="ld-decisao__card lk-painel" initial={{ scale: 0.94, y: 16 }} animate={{ scale: 1, y: 0 }}>
        <p className="ld-rotulo">{t('games.ldi.decisao.eyebrow')}</p>
        {veia && (
          <>
            <img className="ld-decisao__emblema" src={emblemaDe(veia.id)} alt="" />
            <h2 className="ld-decisao__veia">{t(`games.ldi.veias.${ch.veia}.nome`)}</h2>
            <p className="ld-decisao__area">{t(`games.ldi.veias.${ch.veia}.area`)}</p>
            <p className="ld-decisao__desc">{t(`games.ldi.veias.${ch.veia}.desc`)}</p>
          </>
        )}
        <p className="ld-decisao__escolha">“{ch.label}”</p>
        <p className="ld-decisao__aviso">{t('games.ldi.decisao.aviso')}</p>
        <button type="button" className="lk-botao lk-botao--principal ld-decisao__ok" onClick={onConfirmar}>{t('games.ldi.decisao.confirmar')}</button>
        <button type="button" className="lk-botao lk-botao--papel ld-decisao__voltar" onClick={onVoltar}>{t('games.ldi.decisao.voltar')}</button>
      </motion.div>
    </motion.div>
  )
}
