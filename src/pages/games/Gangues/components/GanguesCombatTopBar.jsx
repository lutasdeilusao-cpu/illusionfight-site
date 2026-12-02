import GanguesMultidaoTutorial from './GanguesMultidaoTutorial'

// Barra superior do combate: botão de sair, rodada/vez, switch da Briga em
// Multidão.
export default function GanguesCombatTopBar({
  t, onPedirSair, machine, modoMultidaoAtivo, estadoMultidao, result, revelandoRodada,
  multidaoDisponivel, modoMultidaoOn, alternarMultidao, podeLigar,
  multidaoBlinkVisto,
}) {
  return (
    <div className="gang-vs-bar">
      {/* METE O PÉ = fugir da luta, sem recompensa. Só abre a confirmação
          (`onPedirSair`); quem decide é o modal GanguesCombatSairConfirm. */}
      <button className="gang-vs-bar-back" onClick={onPedirSair}>{t('games.gangues.btn_fugir')}</button>
      <div className="gang-vs-bar-line" />
      <span className={`gang-vs-bar-turn ${machine.phase === 'player' ? 'gang-vs-bar-turn--player' : machine.phase === 'enemy' ? 'gang-vs-bar-turn--enemy' : ''}`}>
        {t('games.gangues.loadout.round', { n: modoMultidaoAtivo ? (estadoMultidao?.round || 1) : machine.round })}
        {!modoMultidaoAtivo && (machine.phase === 'player' || machine.phase === 'enemy') && (
          <><i className="gang-vs-bar-turn-dot" />{t(machine.phase === 'player' ? 'games.gangues.combat_specials.sua_vez' : 'games.gangues.combat_specials.vez_inimiga')}</>
        )}
      </span>
      <div className="gang-vs-bar-line" />
      {multidaoDisponivel && (
        // Ligar só na sua vez, sem golpe pendente (podeLigar); desligar a qualquer momento.
        <button
          type="button"
          className={`gk-botao gang-multidao-switch ${modoMultidaoOn ? 'gang-multidao-switch--on' : ''} ${!multidaoBlinkVisto && !modoMultidaoOn ? 'gang-multidao-switch--blink' : ''}`}
          disabled={revelandoRodada || Boolean(result) || (!modoMultidaoOn && !podeLigar)}
          title={!modoMultidaoOn && !podeLigar ? t('games.gangues.multidao.switch_titulo_bloqueado') : t('games.gangues.multidao.switch_titulo')}
          onClick={alternarMultidao}
        >
          <span className="gang-multidao-switch-track"><span className="gang-multidao-switch-bolinha" /></span>
          <small>{t('games.gangues.multidao.switch_label')}</small>
        </button>
      )}
      {multidaoDisponivel && <GanguesMultidaoTutorial />}
    </div>
  )
}
