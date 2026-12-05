import { arteJack } from './arte'

// Cena viva: carros, pedestres, fumaça e halos de luz por cima da arte da cidade.
// Cada cidade define trilhas (em % da arte); os sprites só aparecem se a arte existir.
const TRILHAS = {
  marelia: {
    carros: [{ y: 95, dur: 15, atraso: 0 }, { y: 62, dur: 21, atraso: 8, volta: true }],
    pedestres: [{ y: 99, dur: 34, atraso: 3 }, { y: 68, dur: 42, atraso: 14, volta: true }],
    halos: [[51, 32], [48, 60], [35, 13], [68, 4], [74, 80]],
    fumaca: [[57, 61], [94, 3]],
  },
  auranis: {
    carros: [{ y: 63, dur: 16, atraso: 2, volta: true }, { y: 52, dur: 22, atraso: 9 }],
    pedestres: [{ y: 80, dur: 38, atraso: 6 }, { y: 57, dur: 44, atraso: 18, volta: true }],
    halos: [[5, 48], [22, 47], [35, 64], [66, 65], [86, 58], [85, 38], [34, 41]],
    fumaca: [[75, 58], [64, 9], [70, 7]],
  },
  karnazar: {
    carros: [{ y: 50, dur: 18, atraso: 4 }, { y: 70, dur: 24, atraso: 12, volta: true }],
    pedestres: [{ y: 54, dur: 42, atraso: 9, volta: true }, { y: 88, dur: 46, atraso: 2 }],
    halos: [[14, 40], [48, 54], [60, 72], [85, 47], [66, 38], [53, 30], [25, 13]],
    fumaca: [[84, 63], [67, 22], [91, 30]],
  },
}

const POCAS = [[22, 64], [48, 71], [71, 58], [36, 88], [83, 92], [57, 38], [14, 46], [64, 82]]

export default function Ambiente({ cidade, noite, parado, chuva, acesos = [] }) {
  const perto = ([x, y]) => acesos.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 20)
  if (parado) return null
  // Bairros de Marelia: trânsito da Marelia antiga, halos nos 5 lugares do bairro
  const trilha = TRILHAS[cidade] ?? { ...TRILHAS.marelia, halos: [[18, 80], [80, 80], [75, 45], [22, 47], [45, 12]] }
  const carro = arteJack('fx-carro')
  const pedestres = [arteJack('fx-pedestre-1'), arteJack('fx-pedestre-2')]
  const halo = arteJack('fx-halo')
  const fumaca = arteJack('fx-fumaca')
  const respingo = arteJack('fx-respingo')
  return (
    <div className="jdb-ambiente" aria-hidden="true">
      {noite && halo && trilha.halos.filter(perto).map(([x, y], i) => (
        <span key={`h${i}`} className="jdb-halo" style={{ left: `${x}%`, top: `${y}%`, backgroundImage: `url("${halo}")`, animationDelay: `${i * .37}s` }} />
      ))}
      {chuva && respingo && POCAS.filter(perto).map(([x, y], i) => (
        <span key={`r${i}`} className="jdb-respingo" style={{ left: `${x}%`, top: `${y}%`, backgroundImage: `url("${respingo}")`, animationDelay: `${(i * .23) % 1}s` }} />
      ))}
      {fumaca && trilha.fumaca.map(([x, y], i) => (
        <span key={`f${i}`} className="jdb-fumaca" style={{ left: `${x}%`, top: `${y}%`, backgroundImage: `url("${fumaca}")`, animationDelay: `${i * .5}s` }} />
      ))}
      {carro && trilha.carros.map((c, i) => (
        <span key={`c${i}`} className="jdb-carro" data-volta={!!c.volta}
          style={{ top: `${c.y}%`, backgroundImage: `url("${carro}")`, animationDuration: `${c.dur}s, .3s`, animationDelay: `${c.atraso}s, 0s` }} />
      ))}
      {trilha.pedestres.map((p, i) => pedestres[i % 2] && (
        <span key={`p${i}`} className="jdb-pedestre" data-volta={!!p.volta} data-vira={!!p.volta === (i % 2 === 0)}
          style={{ top: `${p.y}%`, backgroundImage: `url("${pedestres[i % 2]}")`, animationDuration: `${p.dur}s, .6s`, animationDelay: `${p.atraso}s, 0s` }} />
      ))}
    </div>
  )
}
