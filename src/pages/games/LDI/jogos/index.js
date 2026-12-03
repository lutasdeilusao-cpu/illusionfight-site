// Registro dos jogos do Lendas: uma escolha com `jogo: { tipo, id }` abre o
// componente do tipo com o caso `id`. Todo jogo recebe { t, caso, onFim } e
// termina com onFim({ ok, flags, itens, pistas }). Jogo novo = uma linha aqui.
import Investigacao from './investigacao/Investigacao'
import Rastro from './rastro/Rastro'
import Diferencas from './diferencas/Diferencas'
import LerLog from './log/LerLog'
import Descosturar from './descosturar/Descosturar'
import Rede from './rede/Rede'
import Fuga from './fuga/Fuga'
import Telhados from './telhados/Telhados'
import LerGolpe from './golpe/LerGolpe'
import Aguentar from './aguentar/Aguentar'
import Rolo from './rolo/Rolo'
import Labia from './labia/Labia'
import Sintonizar from './sintonizar/Sintonizar'
import Separar from './separar/Separar'

export const JOGOS = {
  investigacao: Investigacao,
  rastro: Rastro,
  diferencas: Diferencas,
  log: LerLog,
  descosturar: Descosturar,
  rede: Rede,
  fuga: Fuga,
  telhados: Telhados,
  golpe: LerGolpe,
  aguentar: Aguentar,
  rolo: Rolo,
  labia: Labia,
  sintonizar: Sintonizar,
  separar: Separar,
}

// Todos os casos jogáveis, na ordem do laboratório (/games/ldi/jogos).
export const CATALOGO = [
  { tipo: 'rastro', id: 'beco', veia: 3 },
  { tipo: 'investigacao', id: 'cubo47', veia: 3 },
  { tipo: 'diferencas', id: 'cubo47', veia: 3 },
  { tipo: 'log', id: 'cubo47', veia: 3 },
  { tipo: 'investigacao', id: 'vestiario', veia: 3 },
  { tipo: 'investigacao', id: 'cartorio', veia: 3 },
  { tipo: 'investigacao', id: 'abrigo', veia: 3 },
  { tipo: 'log', id: 'abrigo', veia: 3 },
  { tipo: 'log', id: 'leste', veia: 3 },
  { tipo: 'investigacao', id: 'leste', veia: 3 },
  { tipo: 'investigacao', id: 'deposito', veia: 3 },
  { tipo: 'investigacao', id: 'mural', veia: 3 },
  { tipo: 'descosturar', id: 'predio', veia: 1 },
  { tipo: 'rede', id: 'energia', veia: 1 },
  { tipo: 'fuga', id: 'servidor', veia: 1 },
  { tipo: 'rede', id: 'mdi', veia: 1 },
  { tipo: 'descosturar', id: 'ferro', veia: 1 },
  { tipo: 'fuga', id: 'mascate', veia: 1 },
  { tipo: 'rede', id: 'cameras', veia: 1 },
  { tipo: 'descosturar', id: 'yohu', veia: 1 },
  { tipo: 'fuga', id: 'cofre', veia: 1 },
  { tipo: 'descosturar', id: 'null', veia: 1 },
  { tipo: 'aguentar', id: 'saco', veia: 2 },
  { tipo: 'telhados', id: 'perseguicao', veia: 2 },
  { tipo: 'golpe', id: 'storm', veia: 2 },
  { tipo: 'golpe', id: 'kaeda', veia: 2 },
  { tipo: 'telhados', id: 'mercado', veia: 2 },
  { tipo: 'aguentar', id: 'rua', veia: 2 },
  { tipo: 'golpe', id: 'chefe', veia: 2 },
  { tipo: 'telhados', id: 'arena', veia: 2 },
  { tipo: 'golpe', id: 'vigia', veia: 2 },
  { tipo: 'aguentar', id: 'cabine', veia: 2 },
  { tipo: 'golpe', id: 'null', veia: 2 },
  { tipo: 'rolo', id: 'ingresso', veia: 4 },
  { tipo: 'labia', id: 'porteiro', veia: 4 },
  { tipo: 'rolo', id: 'vinil', veia: 4 },
  { tipo: 'labia', id: 'celeste', veia: 4 },
  { tipo: 'rolo', id: 'uniforme', veia: 4 },
  { tipo: 'labia', id: 'mascate', veia: 4 },
  { tipo: 'labia', id: 'engenheiro', veia: 4 },
  { tipo: 'separar', id: 'voz', veia: 5 },
  { tipo: 'sintonizar', id: 'menino', veia: 5 },
  { tipo: 'separar', id: 'fita', veia: 5 },
  { tipo: 'sintonizar', id: 'coleta', veia: 5 },
  { tipo: 'separar', id: 'ronda', veia: 5 },
  { tipo: 'separar', id: 'presos', veia: 5 },
]
