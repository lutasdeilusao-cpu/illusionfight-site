import { CONFRONTOS, trechoAtual } from './combate.js'

// As marcações de palco mantêm cada encontro perto do centro, com espaço
// para a passagem pelas bordas. A posição é derivada do percurso salvo.
export function marcasDoPalco(batalha) {
  const { rota, distancia, saindoDoTrecho, inimigos } = batalha
  const trecho = trechoAtual(rota, distancia)
  const encontros = CONFRONTOS[rota].filter(({ inicio }) => inicio >= trecho.inicio && inicio < trecho.fim)
  const marcas = [
    { distancia: trecho.inicio, x: -35 },
    ...encontros.map(({ inicio }, i) => ({
      distancia: inicio,
      x: encontros.length === 1 ? 43 : 39 + i * 10 / (encontros.length - 1),
    })),
    { distancia: trecho.fim, x: 139 },
  ]
  const segunda = marcas.findIndex((marca, i) => i > 0 && distancia <= marca.distancia)
  const antes = marcas[segunda - 1]
  const depois = marcas[segunda]
  const progresso = antes.distancia === depois.distancia ? 1
    : (distancia - antes.distancia) / (depois.distancia - antes.distancia)
  const xAtual = distancia === trecho.inicio && !inimigos.length ? marcas[0].x
    : antes.x + (depois.x - antes.x) * progresso
  const camera = 150 * (distancia - trecho.inicio) / (trecho.fim - trecho.inicio)
  return { trecho, x: saindoDoTrecho ? marcas.at(-1).x : xAtual, camera, saindo: saindoDoTrecho }
}
