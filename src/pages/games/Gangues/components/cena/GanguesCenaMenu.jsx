// Menu da rua: uma bolinha no canto que abre tudo (objetivos, mochila, gangue,
// ficha, catálogo, briga automática, opções, voltar). Na tela fica só o mapa.
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useGanguesTeclado from '../../hooks/useGanguesTeclado'
import GanguesIcone from '../GanguesIcone'
import GanguesTecla from '../GanguesTecla'

const ICONES = import.meta.glob('../../assets/ui/icone-*.webp', { eager: true, import: 'default' })
const TECLA_DO_ITEM = { bolsa: 'mochila', ficha: 'ficha' }
const icone = nome => ICONES[`../../assets/ui/icone-${nome}.webp`]

export default function GanguesCenaMenu({ aberto, setAberto, escondida, t, lugar, grana, rep, metas, rodapeMetas, dominada, aviso, itens, brigaAuto, caderno = [] }) {
  useGanguesTeclado({ escape: () => setAberto(false), m: () => setAberto(false) }, aberto, 1)
  // o menu reabre com o seletor no último item escolhido (volta da bolsa/ficha no mesmo lugar)
  const [ultimo, setUltimo] = useState(null)
  return <>
    <AnimatePresence>{!aberto && !escondida && <motion.button key="bola" type="button" className={`gang-menu-bola${aviso ? ' tem-aviso' : ''}`} initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .6, opacity: 0 }} onClick={() => setAberto(true)} aria-label={t('games.gangues.cena.menu.abrir')}>
      <span aria-hidden="true"><i /><i /><i /></span><GanguesTecla acao="menu" />
    </motion.button>}</AnimatePresence>
    <AnimatePresence>{aberto && <motion.div key="menu" className="gang-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={e => { if (e.target === e.currentTarget) setAberto(false) }}>
      <motion.nav role="dialog" aria-modal="true" className="gang-menu__painel gk-painel" initial={{ x: -24 }} animate={{ x: 0 }} exit={{ x: -24 }} aria-label={t('games.gangues.cena.menu.titulo')}>
        <header className="gang-menu__topo">
          <b>{lugar}</b>
          <span>💵 {grana}　⚑ {rep}</span>
        </header>
        {metas.length > 0 && <section className="gang-menu__metas">
          <h3>{dominada ? t('games.gangues.cena.dominada') : t('games.gangues.cena.checklist_titulo')}</h3>
          <ul>{metas.map(m => <li key={m.id} className={m.feito ? 'is-feito' : ''}><span>{m.feito ? '✓' : '○'}</span>{m.nome}</li>)}</ul>
          {rodapeMetas && <p>{rodapeMetas}</p>}
        </section>}
        {caderno.length > 0 && <details className="gang-menu__caderno">
          <summary>{t('games.gangues.dicas_mundo.titulo')} ({caderno.length})</summary>
          <ul>{caderno.map((d, i) => <li key={i}>{d}</li>)}</ul>
        </details>}
        <ul className="gang-menu__lista">
          {itens.filter(it => !it.fim).map(it => <ItemMenu key={it.id} it={it} setAberto={setAberto} ultimo={ultimo} setUltimo={setUltimo} />)}
          {brigaAuto && <li><button type="button" role="switch" aria-checked={brigaAuto.ligado} disabled={brigaAuto.bloqueado} className={`gk-botao gang-menu__switch${brigaAuto.ligado ? ' is-on' : ''}`} onClick={brigaAuto.alternar}><span aria-hidden="true"><GanguesIcone arte={icone('briga')} emoji="⚔" /></span>{t('games.gangues.cena.briga_auto')}<GanguesTecla acao="briga" className="gang-menu__tecla" /><i aria-hidden="true"><b /></i></button></li>}
          {itens.filter(it => it.fim).map(it => <ItemMenu key={it.id} it={it} setAberto={setAberto} ultimo={ultimo} setUltimo={setUltimo} />)}
        </ul>
        <button type="button" className="gk-botao gang-menu__fechar" onClick={() => setAberto(false)}><GanguesTecla acao="voltar" />{t('games.gangues.cena.menu.continuar')}</button>
      </motion.nav>
    </motion.div>}</AnimatePresence>
  </>
}

function ItemMenu({ it, setAberto, ultimo, setUltimo }) {
  return <li><button type="button" data-nav-inicio={ultimo === it.id ? '' : undefined} className={`gk-botao${it.aviso ? ' tem-aviso' : ''}`} onClick={() => { setUltimo(it.id); setAberto(false); it.onClick() }}><span aria-hidden="true"><GanguesIcone arte={icone(it.icone)} emoji={it.icone} /></span>{it.rotulo}<GanguesTecla acao={TECLA_DO_ITEM[it.id]} className="gang-menu__tecla" /></button></li>
}
