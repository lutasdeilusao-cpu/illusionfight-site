import { CONFRONTOS, trechoAtual } from './combate.js'

// As marcações de palco mantêm cada encontro perto do centro, com espaço
// para a passagem pelas bordas. A posição é derivada do percurso salvo.
export function marcasDoPalco(batalha) {
  const { rota, distancia, duracao, saindoDoTrecho, inimigos } = batalha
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
  const idx = marcas.findIndex((marca, i) => i > 0 && distancia <= marca.distancia)
  const segunda = idx === -1 ? marcas.length - 1 : idx
  const antes = marcas[segunda - 1]
  const depois = marcas[segunda]
  const progresso = antes.distancia === depois.distancia ? 1
    : (distancia - antes.distancia) / (depois.distancia - antes.distancia)
  const xAtual = distancia === trecho.inicio && !inimigos.length ? marcas[0].x
    : antes.x + (depois.x - antes.x) * progresso
  // O cenário só acompanha depois que o passo anterior já trouxe Jack para dentro do quadro.
  const entrada = marcas[1]
  const visivel = trecho.inicio + (entrada.distancia - trecho.inicio) *
    (30 - marcas[0].x) / (entrada.x - marcas[0].x)
  const inicioCamera = visivel + 100 / duracao
  const camera = inicioCamera >= trecho.fim ? 0
    : 150 * Math.max(0, distancia - inicioCamera) / (trecho.fim - inicioCamera)
  return { trecho, x: saindoDoTrecho ? marcas.at(-1).x : xAtual, camera, saindo: saindoDoTrecho }
}
