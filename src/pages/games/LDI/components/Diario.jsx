import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { focarPrimeiro } from '../controle/lendasControle'
import { motion } from 'framer-motion'
import { emblemaDe } from '../data/emblemas'
import { veiaPorId, romano } from '../data/veias'
import { habilidadesDaVeia } from '../data/habilidades'

// Gaveta com a Veia e as habilidades dela, as pistas e tudo que o jogador escolheu,
// separado por ato.
export default function Diario({ t, save, onFechar }) {
  const veia = veiaPorId(save.veia)
  const atos = [...new Set(save.diario.map(d => d.ato))]
  // teclado/controle: o seletor nasce no Fechar
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ld-diario__fechar'), 150); return () => clearTimeout(tm) }, [])
  return createPortal(
    <motion.div className="ld-diario" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFechar}>
      <motion.aside className="ld-diario__painel" initial={{ x: 40 }} animate={{ x: 0 }} onClick={e => e.stopPropagation()}>
        <header className="ld-diario__topo">
          <h2>{t('games.ldi.diario.titulo')}</h2>
          <button type="button" className="lk-botao lk-botao--papel ld-diario__fechar" onClick={onFechar}>{t('games.ldi.diario.fechar')}</button>
        </header>

        <p className="ld-rotulo">{t('games.ldi.veia_termo')} <small>{t('games.ldi.veia_explica')}</small></p>
        {veia ? (
          <div className="ld-diario__veia" style={{ '--veia-cor': veia.cor }}>
            <img className="ld-diario__emblema" src={emblemaDe(veia.id)} alt="" />
            <div>
              <b>{t(`games.ldi.veias.${veia.id}.nome`)}</b>
              <small>{t(`games.ldi.veias.${veia.id}.area`)}</small>
            </div>
            <ol className="ld-diario__habs">
              {habilidadesDaVeia(veia.id).map(h => {
                const sabe = save.habilidades.includes(h.id)
                return (
                  <li key={h.id} className={sabe ? 'is-on' : ''}>
                    <b>{sabe ? t(`games.ldi.habilidades.${h.id}.nome`) : '???'}</b>
                    <small>{sabe ? t(`games.ldi.habilidades.${h.id}.desc`) : t('games.ldi.diario.nao_sabe')}</small>
                  </li>
                )
              })}
            </ol>
          </div>
        ) : <p className="ld-diario__vazio">{t('games.ldi.lobby.sem_veia')}</p>}

        {save.pistas.length > 0 && (
          <>
            <p className="ld-rotulo">{t('games.ldi.diario.pistas')}</p>
            <ul className="ld-diario__pistas">{save.pistas.map((p, i) => <li key={i}>{p}</li>)}</ul>
          </>
        )}

        {save.flags?.BATALHA_FACILITADA && <p className="ld-diario__facil">{t('games.ldi.facil.marca')}</p>}
        <p className="ld-rotulo">{t('games.ldi.diario.escolhas')}</p>
        {!save.diario.length && <p className="ld-diario__vazio">{t('games.ldi.diario.vazio')}</p>}
        {atos.map(a => (
          <section key={a} className="ld-diario__ato">
            <h3>{t('games.ldi.jogo.ato', { n: romano(a) })}</h3>
            <ol>
              {save.diario.filter(d => d.ato === a).map((d, i) => (
                <li key={i}><small>{d.cena}</small><span>{d.escolha}</span></li>
              ))}
            </ol>
          </section>
        ))}
      </motion.aside>
    </motion.div>,
    document.body,
  )
}
