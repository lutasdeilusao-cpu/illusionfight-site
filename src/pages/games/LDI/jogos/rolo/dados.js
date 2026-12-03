// Noites do Rolo. Cada barraca tem `trocas` ({ quer, da }: grana e/ou itens);
// `horas` = trocas que cabem na noite (o mínimo de cada caso, achado por busca,
// mais uma de folga). Quem sempre faz a primeira troca possível não chega no alvo.
import moeda from '../../assets/ui/icone-bolso.webp'
import i_manga from './arte/item-manga.webp'
import i_radio from './arte/item-radio.webp'
import i_cartucho from './arte/item-cartucho.webp'
import i_tenis from './arte/item-tenis.webp'
import i_corrente from './arte/item-corrente.webp'
import i_ingresso from './arte/item-ingresso.webp'
import i_uniforme from './arte/item-uniforme.webp'
import i_cracha from './arte/item-cracha.webp'
import i_energetico from './arte/item-energetico.webp'
import i_vinil from './arte/item-vinil.webp'
import i_cafe from './arte/item-cafe.webp'
import i_dossie from './arte/item-dossie.webp'
import v_fruta from './arte/vend-fruta.webp'
import v_eletronica from './arte/vend-eletronica.webp'
import v_jogos from './arte/vend-jogos.webp'
import v_tenis from './arte/vend-tenis.webp'
import v_joias from './arte/vend-joias.webp'
import v_cambista from './arte/vend-cambista.webp'

export const MOEDA = moeda
export const ITENS = { manga: i_manga, radio: i_radio, cartucho: i_cartucho, tenis: i_tenis, corrente: i_corrente, ingresso: i_ingresso, uniforme: i_uniforme, cracha: i_cracha, energetico: i_energetico, vinil: i_vinil, cafe: i_cafe, dossie: i_dossie }

export const ROLOS = {
  // Ato I do Caô: os trinta da Celeste viram um ingresso do ranked
  ingresso: {
    grana: 30, horas: 5, alvo: 'ingresso', flags: ['CAO_INGRESSO'],
    barracas: [
      { id: 'fruta', rosto: v_fruta, trocas: [{ quer: { grana: 10 }, da: { itens: ['manga'] } }, { quer: { itens: ['radio'] }, da: { grana: 25 } }] },
      { id: 'eletronica', rosto: v_eletronica, trocas: [{ quer: { itens: ['manga'] }, da: { itens: ['radio'] } }, { quer: { grana: 40 }, da: { itens: ['cartucho'] } }] },
      { id: 'jogos', rosto: v_jogos, trocas: [{ quer: { itens: ['manga'] }, da: { grana: 15 } }, { quer: { itens: ['cartucho'] }, da: { itens: ['tenis'] } }] },
      { id: 'tenis', rosto: v_tenis, trocas: [{ quer: { grana: 20 }, da: { itens: ['corrente'] } }, { quer: { itens: ['tenis'] }, da: { grana: 70 } }] },
      { id: 'joias', rosto: v_joias, trocas: [{ quer: { itens: ['corrente'] }, da: { grana: 45 } }] },
      { id: 'cambista', rosto: v_cambista, trocas: [{ quer: { grana: 90 }, da: { itens: ['ingresso'] } }, { quer: { itens: ['corrente', 'radio'] }, da: { itens: ['ingresso'] } }] },
    ],
  },
  // Ato II: o disco de vinil que a Celeste procura há anos
  vinil: {
    grana: 20, horas: 6, alvo: 'vinil', flags: ['CAO_VINIL'],
    barracas: [
      { id: 'fruta', rosto: v_fruta, trocas: [{ quer: { grana: 10 }, da: { itens: ['manga'] } }, { quer: { itens: ['cafe'] }, da: { grana: 30 } }] },
      { id: 'eletronica', rosto: v_eletronica, trocas: [{ quer: { itens: ['manga'] }, da: { itens: ['radio'] } }, { quer: { itens: ['energetico'] }, da: { itens: ['cartucho'] } }] },
      { id: 'jogos', rosto: v_jogos, trocas: [{ quer: { itens: ['radio'] }, da: { itens: ['energetico'] } }, { quer: { itens: ['cartucho'] }, da: { itens: ['cafe'] } }, { quer: { grana: 25 }, da: { itens: ['tenis'] } }] },
      { id: 'tenis', rosto: v_tenis, trocas: [{ quer: { itens: ['tenis'] }, da: { grana: 20 } }, { quer: { itens: ['cafe'] }, da: { itens: ['corrente'] } }] },
      { id: 'joias', rosto: v_joias, trocas: [{ quer: { itens: ['corrente'] }, da: { itens: ['vinil'] } }, { quer: { grana: 60 }, da: { itens: ['vinil'] } }] },
      { id: 'cambista', rosto: v_cambista, trocas: [{ quer: { grana: 15 }, da: { itens: ['energetico'] } }] },
    ],
  },
  // Ato III: o uniforme da limpeza da Yohualticit, que passa pela feira
  uniforme: {
    grana: 40, horas: 9, alvo: 'uniforme', flags: ['CAO_UNIFORME'],
    barracas: [
      { id: 'cambista', rosto: v_cambista, trocas: [{ quer: { grana: 30 }, da: { itens: ['cracha'] } }, { quer: { itens: ['cracha'] }, da: { grana: 10 } }] },
      { id: 'eletronica', rosto: v_eletronica, trocas: [{ quer: { grana: 20 }, da: { itens: ['radio'] } }, { quer: { itens: ['vinil'] }, da: { itens: ['cartucho'] } }] },
      { id: 'joias', rosto: v_joias, trocas: [{ quer: { itens: ['radio'] }, da: { itens: ['corrente'] } }, { quer: { itens: ['cartucho'] }, da: { grana: 50 } }] },
      { id: 'fruta', rosto: v_fruta, trocas: [{ quer: { itens: ['corrente'] }, da: { itens: ['cafe'] } }, { quer: { grana: 10 }, da: { itens: ['manga'] } }] },
      { id: 'jogos', rosto: v_jogos, trocas: [{ quer: { itens: ['cafe'] }, da: { itens: ['vinil'] } }, { quer: { itens: ['manga'] }, da: { itens: ['energetico'] } }] },
      { id: 'tenis', rosto: v_tenis, trocas: [{ quer: { itens: ['cracha', 'cafe'] }, da: { itens: ['uniforme'] } }, { quer: { grana: 80 }, da: { itens: ['uniforme'] } }, { quer: { itens: ['energetico', 'cartucho'] }, da: { itens: ['uniforme'] } }] },
    ],
  },
}
