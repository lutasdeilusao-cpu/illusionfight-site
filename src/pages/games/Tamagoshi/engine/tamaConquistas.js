// Conquistas de trabalho com os dados da Unity (conteudo/compartilhado/conquistas.json). Regras: tamaConquistasNucleo.js.
import dados from '../conteudo/compartilhado/conquistas.json'
import catalogo from '../conteudo/dados/Album/catalogo.json'
import { criarConquistas } from './tamaConquistasNucleo'

export * from './tamaHotel'
export const C = criarConquistas({ conquistas: dados.conquistas, feitosEmprego: dados.feitosEmprego, calendario: catalogo.calendario })
export const CONQUISTAS = C.defs

/** Qual medalha/ícone da Unity: aberta = Icones/Conquistas/t_XX; bloqueada = ..._off (cinza). */
export const arteConquista = (id, aberta) => (aberta ? `Icones/Conquistas/${id}` : `Icones/Conquistas/${id}_off`)

/** Destino do atalho do assistente por conquista (TamaJogo.Assistente.cs). */
export const DESTINO_CONQUISTA = {
  t_08: 'Empregos', t_10: 'Carteira', t_11: 'Carteira', t_13: 'Roles', t_14: 'Roles', t_16: 'Ferias', t_17: 'Album', t_18: 'Album',
}
