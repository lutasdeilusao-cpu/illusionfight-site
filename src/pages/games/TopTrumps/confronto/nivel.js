// Sistema de nível (1–100), nivelamento (cap) e regras das mesas do Super Trunfo LDI.
// Módulo puro (sem DOM / sem JSON import) para rodar no jogo (Vite) e nos scripts Node.

export const CHAVES_ATRIBUTOS = [
  'potencia',
  'agilidade',
  'resistencia',
  'protecao',
  'poder_elemental',
  'poder_mental',
  'nivel_xama',
  'fator_caos',
  'energia',
]

// Âncoras fixas das 105 cartas (cartas.json + cartas-expansao.json):
// mais fraca = 437.0 (#16 Thunderbolt), mais forte = 556.5 (#30/#33/#47).
export const S_MIN = 437.0
export const S_MAX = 556.5

// Fator de contraste calibrado por simulação IA × IA (meta 45–55%):
// preserva picos e aprofunda vales para a carta capada competir de igual para igual.
export const FATOR_CONTRASTE_CAP = 1.10

export function medirCarta(carta, chaves = CHAVES_ATRIBUTOS) {
  let soma = 0
  let largura = 0
  let fortes = 0
  for (const k of chaves) {
    const { min, max } = carta.atributos[k]
    const meio = (min + max) / 2
    soma += meio
    largura += max - min
    if (meio >= 70) fortes++
  }
  return { soma, largura, larguraMedia: largura / chaves.length, fortes }
}

/** Nível 1–100 a partir do orçamento (soma dos pontos médios das 9 faixas). */
export function calcularNivel(carta, sMin = S_MIN, sMax = S_MAX) {
  const { soma } = medirCarta(carta)
  const norm = (soma - sMin) / (sMax - sMin)
  return Math.max(1, Math.min(100, Math.round(1 + 99 * norm)))
}

/** Orçamento-alvo (soma dos pontos médios) correspondente ao nível N (1–100). */
export function orcamentoDoNivel(nivel, sMin = S_MIN, sMax = S_MAX) {
  const n = Math.max(1, Math.min(100, nivel))
  return sMin + ((n - 1) / 99) * (sMax - sMin)
}

/**
 * Reescala as 9 faixas da carta para caber no orçamento do nível N,
 * usando translação para a média-alvo com preservação de contraste:
 *   m'_i = mediaAlvo + c * (m_i - mediaAtual)
 * Mantém a ordem relativa dos atributos, preserva a largura das faixas e
 * respeita estritamente [1, 99].
 */
export function caparCarta(carta, nivelMax, contraste = FATOR_CONTRASTE_CAP, sMin = S_MIN, sMax = S_MAX) {
  const nivelOriginal = calcularNivel(carta, sMin, sMax)
  if (!nivelMax || nivelOriginal <= nivelMax) {
    return {
      ...carta,
      nivelOriginal,
      nivel: nivelOriginal,
      nivelada: false,
    }
  }

  const { soma: somaAtual } = medirCarta(carta)
  const somaAlvo = orcamentoDoNivel(nivelMax, sMin, sMax)
  const mediaAtual = somaAtual / CHAVES_ATRIBUTOS.length
  const mediaAlvo = somaAlvo / CHAVES_ATRIBUTOS.length

  const novosAtributos = {}
  for (const k of CHAVES_ATRIBUTOS) {
    const { min, max } = carta.atributos[k]
    const meio = (min + max) / 2
    const largura = max - min

    const novoMeio = mediaAlvo + contraste * (meio - mediaAtual)
    let nMin = Math.round(novoMeio - largura / 2)
    let nMax = nMin + largura

    if (nMin < 1) {
      nMin = 1
      nMax = Math.min(99, nMin + largura)
    }
    if (nMax > 99) {
      nMax = 99
      nMin = Math.max(1, nMax - largura)
    }
    novosAtributos[k] = { min: nMin, max: nMax }
  }

  // Ajuste fino de arredondamento / clamping para bater exatamente no orçamento de nivelMax
  let iter = 0
  while (iter < 80) {
    const somaNova = CHAVES_ATRIBUTOS.reduce(
      (acc, k) => acc + (novosAtributos[k].min + novosAtributos[k].max) / 2,
      0
    )
    const diff = somaNova - somaAlvo
    if (Math.abs(diff) <= 0.5) break

    const passo = diff > 0 ? -1 : 1
    const ordenado = [...CHAVES_ATRIBUTOS].sort((a, b) => {
      const ma = (novosAtributos[a].min + novosAtributos[a].max) / 2
      const mb = (novosAtributos[b].min + novosAtributos[b].max) / 2
      return passo < 0 ? mb - ma : ma - mb
    })

    let mudou = false
    for (const k of ordenado) {
      const f = novosAtributos[k]
      if (passo < 0) {
        if (f.min > 1 && f.max > 1) {
          if (iter % 2 === 0 && f.min > 1) f.min -= 1
          else if (f.max > f.min + 1) f.max -= 1
          else f.min -= 1
          mudou = true
          break
        }
        if (f.max > f.min + 1) {
          f.max -= 1
          mudou = true
          break
        }
      } else if (f.max < 99) {
        f.max += 1
        mudou = true
        break
      }
    }
    if (!mudou) break
    iter++
  }

  const cartaCapada = {
    ...carta,
    atributos: novosAtributos,
    nivelOriginal,
    nivel: nivelMax,
    nivelada: true,
  }
  cartaCapada.nivel = calcularNivel(cartaCapada, sMin, sMax)
  return cartaCapada
}

// ── Definição das Mesas (Rua e Clube jogáveis; Neon e Alta travadas com aviso) ─
export const MESAS_CASSINO = [
  {
    id: 'treino',
    turnos: 5,
    tamDeck: 5,
    tetoNivel: null,
    somaMax: null,
    apostaMin: 0,
    apostaMax: 0,
    travada: false,
    requisitoTipo: 'livre',
    requisitoValor: 0,
  },
  {
    id: 'rua',
    turnos: 3,
    tamDeck: 3,
    tetoNivel: 45,
    somaMax: 120,
    apostaMin: 25,
    apostaMax: 50,
    travada: false,
    requisitoTipo: 'livre',
    requisitoValor: 0,
  },
  {
    id: 'clube',
    turnos: 5,
    tamDeck: 5,
    tetoNivel: 70,
    somaMax: 280,
    apostaMin: 50,
    apostaMax: 500,
    travada: false,
    requisitoTipo: 'fichas_ganhas',
    requisitoValor: 1000,
  },
  {
    id: 'neon',
    turnos: 5,
    tamDeck: 5,
    tetoNivel: null,
    somaMax: 360,
    apostaMin: 100,
    apostaMax: 500,
    travada: false,
    requisitoTipo: 'trofeu',
    requisitoValor: 1,
  },
  {
    id: 'alta',
    turnos: 5,
    tamDeck: 5,
    tetoNivel: null,
    somaMax: null,
    apostaMin: 500,
    apostaMax: 2000,
    travada: false,
    requisitoTipo: 'trofeu',
    requisitoValor: 1,
  },
]

export function obterMesaPorId(id) {
  return MESAS_CASSINO.find(m => m.id === id) || MESAS_CASSINO[1]
}

export function mesaDesbloqueada(mesa, dadosSave) {
  if (!mesa || mesa.travada) return false
  if (mesa.requisitoTipo === 'livre' || (mesa.requisitoTipo === 'trofeu' && Object.keys(dadosSave?.progresso?.trofeus || {}).some(id => !id.startsWith('torre_') && id !== 'platina'))) return true
  if (mesa.requisitoTipo === 'fichas_ganhas') {
    return (Number(dadosSave?.fichasGanhasTotal) || 0) >= mesa.requisitoValor
  }
  return false
}

/**
 * Aplica o teto de nível individual e a regra de soma máxima da mesa
 * sobre um deck de cartas, marcando `nivelada: true` e `nivelOriginal`.
 */
export function prepararDeckParaMesa(cartas, mesa) {
  if (!Array.isArray(cartas) || !cartas.length) return []
  const teto = mesa?.tetoNivel || null
  let preparadas = cartas.map(c => (teto ? caparCarta(c, teto) : {
    ...c,
    nivelOriginal: calcularNivel(c),
    nivel: calcularNivel(c),
    nivelada: false,
  }))

  if (mesa?.somaMax) {
    const soma = preparadas.reduce((acc, c) => acc + c.nivel, 0)
    if (soma > mesa.somaMax) {
      const tetoMedio = Math.max(1, Math.floor(mesa.somaMax / preparadas.length))
      preparadas = preparadas.map((c, i) => (c.nivel > tetoMedio ? caparCarta(cartas[i], tetoMedio) : c))
    }
  }

  if (mesa?.modificador === 'faixa_dobrada') {
    preparadas = preparadas.map(c => {
      const atributos = {}
      for (const k of CHAVES_ATRIBUTOS) {
        const { min, max } = c.atributos[k]
        const meio = (min + max) / 2
        const meiaLargura = Math.max(1, Math.round(max - min))
        atributos[k] = {
          min: Math.max(1, Math.round(meio - meiaLargura)),
          max: Math.min(99, Math.round(meio + meiaLargura)),
        }
      }
      return { ...c, atributos }
    })
  }
  return preparadas
}

/**
 * Seleciona automaticamente o melhor deck válido de `tamanho` cartas para a mesa,
 * priorizando o maior nível efetivo dentro do teto individual e da soma máxima.
 */
export function selecionarMelhorDeck(cartas, mesa) {
  if (!Array.isArray(cartas) || !cartas.length) return []
  const tamanho = Math.min(mesa?.tamDeck || 5, cartas.length >= 5 ? 5 : Math.min(3, cartas.length))
  if (tamanho <= 0) return []

  const teto = mesa?.tetoNivel || null
  const medidas = cartas.map(carta => {
    const nv = calcularNivel(carta)
    const efetivo = teto ? Math.min(nv, teto) : nv
    return { carta, nv, efetivo, excesso: Math.max(0, nv - efetivo) }
  })

  const ordenadas = [...medidas].sort((a, b) =>
    b.efetivo - a.efetivo || a.excesso - b.excesso || b.nv - a.nv
  )

  const somaMax = mesa?.somaMax || null
  if (!somaMax) return ordenadas.slice(0, tamanho).map(item => item.carta)

  const top = ordenadas.slice(0, tamanho)
  if (top.reduce((acc, it) => acc + it.efetivo, 0) <= somaMax) {
    return top.map(it => it.carta)
  }

  // Ordena por nível efetivo crescente para calcular piso das cartas restantes
  const escolhidas = []
  let soma = 0
  for (let i = 0; i < ordenadas.length && escolhidas.length < tamanho; i++) {
    const cand = ordenadas[i]
    const faltam = tamanho - escolhidas.length - 1
    if (faltam === 0) {
      if (soma + cand.efetivo <= somaMax) {
        escolhidas.push(cand)
        soma += cand.efetivo
      }
      continue
    }
    const menoresRestantes = ordenadas
      .slice(i + 1)
      .sort((a, b) => a.efetivo - b.efetivo)
      .slice(0, faltam)
    if (menoresRestantes.length < faltam) continue
    const piso = menoresRestantes.reduce((acc, it) => acc + it.efetivo, 0)
    if (soma + cand.efetivo + piso <= somaMax) {
      escolhidas.push(cand)
      soma += cand.efetivo
    }
  }

  if (escolhidas.length < tamanho) {
    const usados = new Set(escolhidas.map(it => it.carta))
    const sobrando = [...ordenadas].reverse().filter(it => !usados.has(it.carta))
    for (const it of sobrando) {
      if (escolhidas.length >= tamanho) break
      escolhidas.push(it)
    }
  }

  return escolhidas.slice(0, tamanho).map(it => it.carta)
}
