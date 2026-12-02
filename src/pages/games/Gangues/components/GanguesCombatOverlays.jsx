import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getGanguesProgression, ganguesXpMaxForSheet } from '../data/ganguesLoadout.js'
import { fighterName } from '../engine/ganguesCombatPresentation.js'
import useGanguesTeclado from '../hooks/useGanguesTeclado'
import { getGanguesPortraitByTemplateId } from '../data/ganguesPortraits.js'
import { getGanguesEnemyPortraitById } from '../data/ganguesEnemyPortraits.js'
import GanguesGolpe from './golpe/GanguesGolpe'
import GanguesFichaCard from './GanguesFichaCard'
import GanguesRetratoImg from './GanguesRetratoImg'

// Cartão de quem caiu: retrato, nome e "NOCAUTEADO" numa chapa do kit. Quando
// a luta acaba, a fala final do inimigo entra NESTE mesmo cartão (embaixo do
// nome), em vez de abrir um segundo cartão depois do KO.
function CartaoKo({ t, koCena, falaFinal }) {
  const lado = koCena ? koCena.side : falaFinal.outcome === 'victory' ? 'enemy' : 'player'
  const nome = koCena ? koCena.nome : falaFinal.nome
  const retrato = koCena
    ? (koCena.side === 'player' ? getGanguesPortraitByTemplateId(koCena.character_template_id) : getGanguesEnemyPortraitById(koCena.id))
    : falaFinal.retrato
  const caiu = Boolean(koCena) || falaFinal.outcome === 'victory'
  const outroFala = falaFinal && falaFinal.nome !== nome
  return (
    <>
      <motion.span key={nome} className={`gang-ko-cena__foto is-${lado}${caiu ? ' is-caido' : ''}`} initial={{ rotate: -14, scale: 0.8 }} animate={{ rotate: [-14, 10, -5, 0], scale: 1 }} transition={{ duration: 0.45 }}>
        <GanguesRetratoImg src={retrato} fallback={nome?.[0]} />
      </motion.span>
      <strong className="gang-ko-cena__nome">{nome}</strong>
      {caiu && <span className={`gang-ko-cena__label is-${lado}`}>{t(lado === 'enemy' ? 'games.gangues.ko_cena.inimigo' : 'games.gangues.ko_cena.aliado')}</span>}
      {falaFinal && (
        <motion.p className="gang-ko-cena__fala" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          “{falaFinal.texto}”
          {outroFala && <small>{falaFinal.nome}</small>}
        </motion.p>
      )}
    </>
  )
}

// Todos os overlays mutuamente exclusivos do combate: aviso curto, callout
// grande de dano, cartão de KO (com a fala final de
// quem perdeu dentro dele), dado dramático, modal de ficha e a tela de resultado. Ficam juntos porque compartilham muito
// estado e são exclusivos entre si.
export default function GanguesCombatOverlays({
  t, aviso, danoCena, koCena, dispararProximoKo, machine, modoMultidaoAtivo,
  fichaAberta, setFichaAberta, falaFinal, showResultBtn,
  openBattleReport, velocidade = 1,
}) {
  // Acabou a luta (e o último KO já passou): vai direto pro relatório.
  useEffect(() => { if (showResultBtn && !koCena) openBattleReport() }, [showResultBtn, koCena]) // eslint-disable-line react-hooks/exhaustive-deps
  // Teclado (Steam): o aviso por cima da luta passa com Enter/Espaço; Esc fecha a ficha.
  const passar = () => { if (koCena) dispararProximoKo(); else return false }
  useGanguesTeclado({
    enter: passar, espaco: passar,
    escape: () => { if (fichaAberta) setFichaAberta(null); else return passar() },
  }, true, 1)
  return (
    <>
      <AnimatePresence>
        {aviso && (
          <motion.div className="gang-combat-aviso" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {aviso}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {danoCena && !koCena && (
          <motion.div
            key={danoCena.id}
            className={`gang-dano-cena gang-dano-cena--${danoCena.cura ? 'cura' : danoCena.side === 'player' ? 'aliado' : 'inimigo'}${danoCena.critico ? ' gang-dano-cena--crit' : ''}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.i className="gang-dano-cena__faixa" aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0.9 }} animate={{ scaleX: 1, opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }} />
            <motion.div className="gang-dano-cena__txt"
              initial={{ scale: 0.7, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: -8 }}
              transition={{ type: 'spring', stiffness: 340, damping: 16 }}>
              {danoCena.critico && <span className="gang-dano-cena__tag">{t('games.gangues.critico')}</span>}
              <strong className="gang-dano-cena__nome">{danoCena.alvoNome}</strong>
              <span className="gang-dano-cena__valor">
                {danoCena.cura ? `+${danoCena.valor}` : danoCena.valor > 0 ? `−${danoCena.valor}` : '🛡'}
              </span>
              <span className="gang-dano-cena__rot">
                {danoCena.cura
                  ? t('games.gangues.dano_cena_cura', { nome: danoCena.atacanteNome })
                  : danoCena.valor > 0
                    ? t('games.gangues.dano_cena_dano', { nome: danoCena.atacanteNome })
                    : t('games.gangues.dano_cena_guarda', { n: danoCena.escudo })}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {(koCena || falaFinal) && (
          <motion.div
            key="ko-cena"
            className="gang-ko-cena"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => { if (koCena) dispararProximoKo() }}
          >
            <motion.div
              className="gang-fala-final-card gang-ko-cena__card"
              initial={{ scale: 0.7, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <CartaoKo t={t} koCena={koCena} falaFinal={falaFinal} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* mode="wait": o golpe novo só entra depois que o anterior saiu — sem dois painéis de dano sobrepostos */}
      <AnimatePresence mode="wait">
        {machine.pending && !modoMultidaoAtivo && (
          <GanguesGolpe
            key={machine.pending.id}
            result={machine.pending.result}
            atacante={machine.combatants.find(item => item.key === machine.pending.actorKey)}
            alvo={machine.combatants.find(item => item.key === machine.pending.targetKey)}
            side={machine.pending.side}
            velocidade={velocidade}
            onComplete={machine.completePending}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {fichaAberta && (
          <motion.div className="gang-ficha-modal" role="dialog" aria-modal="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFichaAberta(null)}>
            <motion.div
              className="gang-ficha-modal-card"
              initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
              onClick={e => e.stopPropagation()}
            >
              <span className="gang-ficha-modal-kicker">{t('games.gangues.ficha_dossie')}</span>
              <GanguesFichaCard
                nome={fighterName(t, fichaAberta)}
                caminho={fichaAberta.combat_path}
                retrato={fichaAberta.side !== 'enemy' ? getGanguesPortraitByTemplateId(fichaAberta.character_template_id) : getGanguesEnemyPortraitById(fichaAberta.id)}
                nivel={fichaAberta.side !== 'enemy' ? fichaAberta.level : null}
                atributos={fichaAberta.atributosFicha || fichaAberta.attributes || fichaAberta.stats}
                pv={{ atual: fichaAberta.pv || 0, max: fichaAberta.pvMax || 1 }}
                pm={{ atual: fichaAberta.pm || 0, max: fichaAberta.pmMax || 0 }}
                xp={fichaAberta.side !== 'enemy' ? (() => {
                  const progression = getGanguesProgression(fichaAberta)
                  return { atual: progression.ap, max: ganguesXpMaxForSheet(fichaAberta), disponivel: progression.xp_unspent }
                })() : null}
              />
              <button type="button" className="gk-botao is-principal gang-ficha-modal__fechar" onClick={() => setFichaAberta(null)}>{t('games.gangues.ficha_fechar')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
