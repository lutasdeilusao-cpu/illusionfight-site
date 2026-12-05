import { CIDADES } from './world.js'

const RUAS = {
  marelia: [
    ['paje', 'onibus', [[119, 257], [126, 222], [145, 204]]],
    ['paje', 'boteco', [[151, 283], [226, 284]]],
    ['onibus', 'oficina', [[206, 151], [242, 157], [272, 154]]],
    ['oficina', 'boteco', [[351, 148], [383, 169], [386, 224], [343, 259]]],
    ['oficina', 'estacao', [[359, 145], [395, 129]]],
  ],
  auranis: [
    ['cais', 'guiche', [[164, 243], [197, 213], [224, 187]]],
    ['guiche', 'torre', [[302, 174], [345, 197], [408, 219]]],
  ],
  karnazar: [
    ['porto', 'observatorio', [[178, 256], [195, 213], [180, 166], [205, 130]]],
    ['porto', 'embarcadouro', [[182, 255], [245, 241], [307, 240]]],
    ['embarcadouro', 'ilha', [[431, 217], [448, 175], [441, 128]]],
  ],
}

// Bairro sem ruas desenhadas: liga os lugares em sequência, em linha reta
const ruasDe = cidade => RUAS[cidade] ?? CIDADES[cidade].locais.slice(1).map((local, i) => [CIDADES[cidade].locais[i], local, []])

export function pontoDoLocal(cidade, local) {
  const { locais, pontos } = CIDADES[cidade]
  return pontos[locais.indexOf(local)]
}

export function caminhoEntre(cidade, origem, destino) {
  const fila = [{ local: origem, pontos: [pontoDoLocal(cidade, origem)] }]
  const visitados = new Set([origem])
  for (const entrada of fila) {
    if (entrada.local === destino) return entrada.pontos
    for (const [a, b, trecho] of ruasDe(cidade)) {
      const direto = a === entrada.local
      const proximo = direto ? b : b === entrada.local ? a : null
      if (!proximo || visitados.has(proximo)) continue
      visitados.add(proximo)
      const via = direto ? trecho : [...trecho].reverse()
      fila.push({ local: proximo, pontos: [...entrada.pontos, ...via, pontoDoLocal(cidade, proximo)] })
    }
  }
  return []
}

const VETORES = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
}

export function vizinhoNaDirecao(cidade, origem, tecla, disponivel) {
  const vetor = VETORES[tecla]
  if (!vetor) return null
  const [ox, oy] = pontoDoLocal(cidade, origem)
  let alvo = null
  let menor = Infinity
  for (const local of CIDADES[cidade].locais) {
    if (local === origem || !disponivel(local)) continue
    const [x, y] = pontoDoLocal(cidade, local)
    const dx = x - ox
    const dy = y - oy
    const distancia = Math.hypot(dx, dy)
    const direcao = dx * vetor[0] + dy * vetor[1]
    if (direcao <= distancia * .34) continue
    const nota = distancia ** 2 / direcao
    if (nota < menor) {
      alvo = local
      menor = nota
    }
  }
  return alvo
}
