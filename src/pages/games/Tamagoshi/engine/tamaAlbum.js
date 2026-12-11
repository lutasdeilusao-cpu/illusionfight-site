// Álbum/Rolês/Férias com o catálogo da Unity (conteudo/dados/Album/catalogo.json). Regras: tamaAlbumNucleo.js.
import catalogo from '../conteudo/dados/Album/catalogo.json'
import { criarNucleo } from './tamaAlbumNucleo'

export * from './tamaAlbumNucleo'
export const A = criarNucleo(catalogo)
export const { CENARIOS, CALENDARIO } = A
