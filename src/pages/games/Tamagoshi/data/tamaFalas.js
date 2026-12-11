// Falas dos pets nos 7 idiomas: fonte única = conteudo/i18n/falas-<idioma>.json (vem do Unity).
const MODULOS = import.meta.glob('../conteudo/i18n/falas-*.json', { eager: true, import: 'default' })

export const FALAS_POR_IDIOMA = Object.fromEntries(
  Object.entries(MODULOS).map(([caminho, dados]) => [caminho.match(/falas-(.+)\.json$/)[1], dados])
)

export function falasDoIdioma(idioma) {
  return FALAS_POR_IDIOMA[idioma] || FALAS_POR_IDIOMA.pt
}
