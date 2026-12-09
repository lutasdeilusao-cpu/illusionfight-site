// Funções puras de texto/explicação dos 12 desafios do Super Trunfo LDI (i18n PT/EN/ES).

const somaDigitos = v => Math.floor(v / 10) + (v % 10)
const espelho = v => (v % 10) * 10 + Math.floor(v / 10)

export function nomeDesafio(d, tt) {
  if (!d) return ''
  switch (d.tipo) {
    case 'maior': return tt('cf.des_maior')
    case 'menor': return tt('cf.des_menor')
    case 'alvo': return tt('cf.des_alvo', { alvo: d.alvo })
    case 'estouro': return tt('cf.des_estouro', { alvo: d.alvo })
    case 'faixa': return tt('cf.des_faixa', { min: d.alvo, max: d.alvo + 20, meio: d.alvo + 10 })
    case 'longe': return tt('cf.des_longe')
    case 'digitos': return tt('cf.des_digitos')
    case 'digitos_menor': return tt('cf.des_digitos_menor')
    case 'unidade': return tt('cf.des_unidade')
    case 'par': return tt('cf.des_par')
    case 'impar': return tt('cf.des_impar')
    case 'espelho': return tt('cf.des_espelho')
    default: return ''
  }
}

export function explicarResultado(d, vJ, vIA, r, tt) {
  if (!d) return ''
  if (r === 0) return tt('cf.exp_empate', { vJ, vIA })

  const win = r === 1 ? vJ : vIA
  const lose = r === 1 ? vIA : vJ
  const vencedor = r === 1 ? tt('cf.voce') : tt('cf.ia')

  switch (d.tipo) {
    case 'maior':
      return tt('cf.exp_maior', { vencedor, win, lose })
    case 'menor':
      return tt('cf.exp_menor', { vencedor, win, lose })
    case 'alvo':
      return tt('cf.exp_alvo', { vencedor, win, lose, alvo: d.alvo })
    case 'estouro': {
      const winEstourou = win > d.alvo
      const loseEstourou = lose > d.alvo
      if (!winEstourou && loseEstourou) {
        return tt('cf.exp_estouro_um', { vencedor, win, lose, alvo: d.alvo })
      }
      if (winEstourou && loseEstourou) {
        return tt('cf.exp_estouro_ambos', { vencedor, win, lose, alvo: d.alvo })
      }
      return tt('cf.exp_estouro_nenhum', { vencedor, win, lose, alvo: d.alvo })
    }
    case 'faixa': {
      const min = d.alvo
      const max = d.alvo + 20
      const meio = d.alvo + 10
      const winDentro = win >= min && win <= max
      const loseDentro = lose >= min && lose <= max
      if (winDentro && !loseDentro) {
        return tt('cf.exp_faixa_dentro', { vencedor, win, min, max })
      }
      return tt('cf.exp_faixa_meio', { vencedor, win, lose, meio })
    }
    case 'longe':
      return tt('cf.exp_longe', { vencedor, win, lose })
    case 'digitos': {
      const sW = somaDigitos(win)
      const sL = somaDigitos(lose)
      if (sW === sL) return tt('cf.exp_digitos_desempate', { vencedor, soma: sW, win, lose })
      return tt('cf.exp_digitos', { vencedor, win, sW, lose, sL })
    }
    case 'digitos_menor': {
      const sW = somaDigitos(win)
      const sL = somaDigitos(lose)
      if (sW === sL) return tt('cf.exp_digitos_menor_desempate', { vencedor, soma: sW, win, lose })
      return tt('cf.exp_digitos_menor', { vencedor, win, sW, lose, sL })
    }
    case 'unidade': {
      const uW = win % 10
      const uL = lose % 10
      if (uW === uL) return tt('cf.exp_unidade_desempate', { vencedor, u: uW, win, lose })
      return tt('cf.exp_unidade', { vencedor, win, uW, lose, uL })
    }
    case 'par': {
      const winPar = win % 2 === 0
      const losePar = lose % 2 === 0
      if (winPar && !losePar) return tt('cf.exp_par_um', { vencedor, win, lose })
      return tt('cf.exp_par_desempate', { vencedor, win, lose })
    }
    case 'impar': {
      const winImpar = win % 2 === 1
      const loseImpar = lose % 2 === 1
      if (winImpar && !loseImpar) return tt('cf.exp_impar_um', { vencedor, win, lose })
      return tt('cf.exp_impar_desempate', { vencedor, win, lose })
    }
    case 'espelho': {
      const eW = espelho(win)
      const eL = espelho(lose)
      return tt('cf.exp_espelho', { vencedor, win, eW, lose, eL })
    }
    default:
      return ''
  }
}
