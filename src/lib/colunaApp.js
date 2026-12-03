// Overlays fixos acompanham a coluna real, sem contar a barra de rolagem.
const raiz = document.documentElement
const app = document.getElementById('root')
let ultimaLargura
let ultimaColuna

function medir() {
  const largura = raiz.clientWidth
  const coluna = app.clientWidth
  if (largura === ultimaLargura && coluna === ultimaColuna) return
  ultimaLargura = largura
  ultimaColuna = coluna
  raiz.style.setProperty('--app-gutter', `${Math.max(0, (largura - coluna) / 2)}px`)
  raiz.style.setProperty('--app-vw', `${coluna}px`)
}

medir()
window.addEventListener('resize', medir)
// A rota pode mudar a largura da coluna sem redimensionar a janela.
const observador = new ResizeObserver(medir)
observador.observe(raiz)
observador.observe(app)
