// Assistente com os dados da Unity (conteudo/compartilhado/assistente.json). Regras: tamaAssistenteNucleo.js.
import regras from '../conteudo/compartilhado/assistente.json'
import { TAMA_MINIGAMES } from '../data/tama2Economy'
import { limitePasseios, passeiosPremiadosHoje, podePassearGuiado } from '../store/passeioGuiado'
import { CATALOGO_PREMIUM, CONTAS, dataDe, mesDe, possuiAcessorio } from './tamaEconomiaTrabalho'
import { empregoDoDia, primeiroTurnoPendente } from './tamaEmpregos'
import { A } from './tamaAlbum'
import { C, DESTINO_CONQUISTA } from './tamaConquistas'
import { criarAssistente } from './tamaAssistenteNucleo'

export const ASSISTENTE = criarAssistente({
  regras, C, A, contas: CONTAS, premium: CATALOGO_PREMIUM, mesDe, dataDe, empregoDoDia, primeiroTurnoPendente,
  minigames: TAMA_MINIGAMES, podeGuiado: podePassearGuiado, limitePasseios, passeiosHoje: passeiosPremiadosHoje,
  possuiAcessorio, destinoConquista: DESTINO_CONQUISTA,
})
