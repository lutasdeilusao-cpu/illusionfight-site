import { corDe } from '../data/personagens'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import ONOMATOPEIAS from '../data/onomatopeias.json'

// Graphic novel: cada trecho da cena (entre dois ---) é um QUADRO — a arte dele
// (arte/<id da cena>-<n>.webp, n a partir de 1) com as falas daquele momento embaixo.
// Trecho sem arte vira quadro só de texto.
// Lê as linhas da cena e separa em três vozes:
//   narração              → texto corrido
//   [NOME] "fala"         → balão com o nome de quem fala
//   [SISTEMA] "mensagem"  → linha de terminal do LDI
//   *linha inteira*       → pensamento (balão de nuvem)
//   ---                   → corte pro próximo quadro
// Linha que começa com {veia:N} só aparece pra quem segue a Veia N;
// com {hab:ID}, só pra quem já sabe aquela habilidade.
// {nome} vira o nome do jogador; *assim* vira pensamento (itálico).
const NOMES = { NEOGUIDE: 'NeoGuide', STORMBYTE: 'StormByte_91', 'SEU BYTE': 'Seu Byte', MESTRE: 'Mestre Pé-de-Cabra' }

function nomeDe(bruto) {
  if (NOMES[bruto]) return NOMES[bruto]
  if (/[_\d?]/.test(bruto)) return bruto
  return bruto.charAt(0) + bruto.slice(1).toLowerCase()
}

const semAspas = t => t.trim().replace(/^["“]|["”]$/g, '')

export function lerLinha(linha) {
  const m = linha.match(/^\[([^\]]+)\]\s*(.*)$/)
  if (m) {
    return m[1] === 'SISTEMA'
      ? { tipo: 'sistema', texto: semAspas(m[2]) }
      : { tipo: 'fala', nome: nomeDe(m[1]), cor: corDe(m[1]), texto: semAspas(m[2]) }
  }
  if (/^["“]/.test(linha)) return { tipo: 'fala', texto: semAspas(linha) }
  if (/^\*[^*]+\*$/.test(linha.trim())) return { tipo: 'pensa', texto: linha.trim().slice(1, -1) }
  return { tipo: 'narra', texto: linha }
}

// Fala gritada (termina em "!" e vem quase toda em maiúscula, ou com "!!") vira balão estourado.
function gritada(texto) {
  const letras = texto.replace(/[^A-Za-zÀ-ÿ]/g, '')
  return /!\s*$/.test(texto) && (/!!/.test(texto) || (letras.length > 3 && letras === letras.toUpperCase()))
}

// {flag:X} = só pra quem tem a flag X (dedução, escolha feita); {item:X} = só com o item no bolso.
function prepararLinhas(linhas, { veia, habilidades, nome, flags = {} }) {
  return linhas
    .filter(l => {
      const m = l.match(/^\{(veia|hab|flag|item):([\w.]+)\}/)
      if (!m) return true
      if (m[1] === 'veia') return Number(m[2]) === veia
      if (m[1] === 'hab') return habilidades.includes(Number(m[2]))
      if (m[1] === 'flag') return Boolean(flags[m[2]])
      return (flags.itens || []).includes(m[2])
    })
    .map(l => l.replace(/^\{(veia|hab|flag|item):[\w.]+\}\s*/, '').replaceAll('{nome}', nome || ''))
}

// *trecho* → <em>trecho</em>
function comItalico(texto) {
  return texto.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p))
}

const ARTES = import.meta.glob('../arte/*.webp', { eager: true, query: '?url', import: 'default' })
export const arteDe = nome => ARTES[`../arte/${nome}.webp`] || null

function linhaNaAreaDeLeitura(linha) {
  const recuo = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0
  const altura = window.innerHeight - recuo
  const caixa = linha.getBoundingClientRect()
  const parteVisivel = Math.min(caixa.bottom, altura) - Math.max(caixa.top, 0)
  return altura <= 0 || parteVisivel >= Math.min(.95 * caixa.height, .8 * altura)
}

// O último quadro começa a contar quando a última fala terminou de aparecer.
export default function Narrativa({ cenaId, linhas, veia, habilidades = [], nome, flags, tempo = 5000, pausado = false, paginaRevelada = false, onPronto, onContagem }) {
  // A lista de habilidades entra pela chave, não pela referência: aprender no
  // meio da cena não pode reiniciar o texto.
  const chaveHabs = habilidades.join(',')
  const quadros = useMemo(() => {
    const trechos = [[]]
    for (const l of linhas) { if (l.trim() === '---') trechos.push([]); else trechos[trechos.length - 1].push(l) }
    return trechos
      .map((t, i) => ({
        arte: arteDe(`${cenaId}-${i + 1}`),
        // trecho longo tem uma 2ª arte no meio do texto (arte/<cena>-<n>b.webp)
        arte2: arteDe(`${cenaId}-${i + 1}b`),
        onoma: ONOMATOPEIAS[`${cenaId}-${i + 1}`] || null,
        blocos: prepararLinhas(t, { veia, habilidades, nome, flags }).map(lerLinha),
      }))
      .filter(q => q.arte || q.blocos.length)
  }, [cenaId, linhas, veia, chaveHabs, nome]) // eslint-disable-line react-hooks/exhaustive-deps
  const [vistos, setVistos] = useState(() => paginaRevelada ? quadros.length : 1)
  const [acabou, setAcabou] = useState(false)
  const [ultimaLinhaVisivel, setUltimaLinhaVisivel] = useState(false)
  const ultimaLinha = useRef(null)
  const noFim = vistos >= quadros.length
  const temUltimaLinha = noFim && Boolean(quadros.at(-1)?.blocos.length)
  const aguardandoUltimaLinha = temUltimaLinha && !ultimaLinhaVisivel
  const ultimo = useRef(null)
  const avisou = useRef(paginaRevelada)
  // Quem toca na leitura, rola com o dedo ou com a roda do mouse quer ler no
  // próprio ritmo: a página inteira aparece de uma vez, o relógio some, nada rola
  // sozinho, e a escolha só abre quando ele tocar no botão no fim da página.
  // Toque em botão (menu, rodapé, escolha) não conta: é comando, não leitura.
  const [manual, setManual] = useState(paginaRevelada)
  // quadro mais alto que a tela: enquanto a câmera ainda tem parada pra fazer, o relógio do quadro não corre
  const [descendo, setDescendo] = useState(false)
  const pausadoRef = useRef(pausado); pausadoRef.current = pausado
  // Enter/Espaço/A do controle pede o próximo quadro (comando; toque na tela não avança)
  useEffect(() => {
    const h = () => { if (!manual && !pausado && !noFim) setVistos(v => v + 1) }
    window.addEventListener('ld:avancar', h)
    return () => window.removeEventListener('ld:avancar', h)
  }, [manual, pausado, noFim])
  useEffect(() => {
    const montou = Date.now()
    let y0 = null
    // durante a luta/capa por cima, o dedo é da luta: não conta como leitor rolando
    const soltar = () => { if (Date.now() - montou > 800 && !pausadoRef.current) setManual(true) }
    const inicio = e => { y0 = e.touches[0].clientY }
    const toque = e => { if (!e.target.closest?.('button, a, [role="button"], [role="dialog"], .ld-rodape')) soltar() }
    const move = e => { if (y0 !== null && Math.abs(e.touches[0].clientY - y0) > 24) soltar() }
    const roda = e => { if (Math.abs(e.deltaY) > 4) soltar() }
    const tecla = e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home'].includes(e.key)) soltar() }
    window.addEventListener('touchstart', inicio, { passive: true })
    window.addEventListener('pointerdown', toque, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('wheel', roda, { passive: true })
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('touchstart', inicio); window.removeEventListener('touchmove', move); window.removeEventListener('pointerdown', toque)
      window.removeEventListener('wheel', roda); window.removeEventListener('keydown', tecla)
    }
  }, [])
  useEffect(() => {
    if (!manual || avisou.current) return
    setVistos(quadros.length)
    avisou.current = true
    onPronto?.(false)
  }, [manual]) // eslint-disable-line react-hooks/exhaustive-deps

  // A última linha precisa terminar de aparecer e entrar na área de leitura.
  useEffect(() => {
    const linha = ultimaLinha.current
    if (!linha || !aguardandoUltimaLinha || manual || pausado) return

    let quadroAnimacao
    let ultimoAjuste = -Infinity
    const esperarLinha = agora => {
      if (Number(getComputedStyle(linha).opacity) >= .99) {
        if (linhaNaAreaDeLeitura(linha)) {
          setUltimaLinhaVisivel(true)
          return
        }
        // Desce em passos: a última linha inteira na tela vira o topo da próxima
        // vista, então quem está lendo nunca perde o fio (e a arte que carregou
        // no meio do caminho só muda o tamanho do passo).
        if (agora - ultimoAjuste >= (ultimoAjuste === -Infinity ? 0 : tempo)) {
          ultimoAjuste = agora
          const recuo = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0
          const altura = window.innerHeight - recuo
          const blocos = [...document.querySelectorAll('.ld-narrativa .ld-bloco')]
          const ultimaInteira = blocos.filter(b => b.getBoundingClientRect().bottom <= altura && b.getBoundingClientRect().top >= 0).pop()
          const falta = linha.getBoundingClientRect().bottom - altura + 16
          const passo = ultimaInteira ? Math.max(80, ultimaInteira.getBoundingClientRect().top - 12) : altura * 0.6
          window.scrollBy({ top: Math.min(falta, passo), behavior: 'smooth' })
        }
      }
      quadroAnimacao = requestAnimationFrame(esperarLinha)
    }
    quadroAnimacao = requestAnimationFrame(esperarLinha)
    return () => cancelAnimationFrame(quadroAnimacao)
  }, [aguardandoUltimaLinha, manual, pausado, tempo])

  // Avisa que a página acabou UMA vez só. Durante a virada da página, esta Narrativa
  // ainda está montada recebendo o texto da cena nova; sem a trava, ela avisava de novo
  // e a escolha da página nova abria antes de qualquer quadro.
  useEffect(() => {
    if (acabou) { if (!avisou.current) { avisou.current = true; onPronto?.() } return }
    if (manual || pausado || aguardandoUltimaLinha || descendo) return
    const terminaEm = performance.now() + tempo
    let timer
    const contar = () => {
      if (temUltimaLinha && ultimaLinha.current && !linhaNaAreaDeLeitura(ultimaLinha.current)) {
        setUltimaLinhaVisivel(false)
        return
      }
      const restante = terminaEm - performance.now()
      if (restante <= 0) {
        if (noFim) setAcabou(true)
        else setVistos(v => v + 1)
        return
      }
      const segundos = Math.ceil(restante / 1000)
      onContagem?.(segundos)
      timer = setTimeout(contar, Math.ceil(restante - (segundos - 1) * 1000))
    }
    contar()
    return () => {
      clearTimeout(timer)
      onContagem?.(null)
    }
  }, [vistos, acabou, tempo, noFim, onPronto, onContagem, manual, pausado, aguardandoUltimaLinha, temUltimaLinha, descendo])

  // Câmera que acompanha a leitura. Quadro novo entra com a última fala do
  // quadro anterior ainda à vista no alto (âncora pra não se perder). Quadro mais
  // alto que a tela desce em passos de uma tela menos uma linha: a última linha
  // lida sempre continua visível no alto quando a página anda.
  useEffect(() => {
    if (manual || pausado) return
    const q = ultimo.current; if (!q) return
    const recuo = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0
    const altura = window.innerHeight - recuo
    const topoDoc = el => el.getBoundingClientRect().top + window.scrollY
    const anterior = q.previousElementSibling?.querySelectorAll?.('.ld-bloco, .ld-quadro__moldura')
    const ancora = anterior?.length ? anterior[anterior.length - 1] : null
    const rolarPara = y => window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
    if (vistos > 1) {
      // a âncora (última fala anterior) fica no topo, mas nunca empurra o começo do quadro novo pra fora
      const alvo = ancora ? Math.min(topoDoc(ancora) - 12, topoDoc(q) - 16) : topoDoc(q) - 16
      const ancoraAlta = ancora && topoDoc(q) - topoDoc(ancora) > altura * 0.45
      rolarPara(ancoraAlta ? topoDoc(q) - altura * 0.2 : alvo)
    }
    if (temUltimaLinha) { setDescendo(false); return }
    // Cada parada da câmera fica na tela o tempo inteiro do quadro; só depois da
    // última parada o relógio do quadro corre e o próximo quadro entra.
    setDescendo(true)
    const passos = []
    const cabe = () => q.getBoundingClientRect().bottom <= altura - 8
    const passo = () => {
      if (cabe()) { setDescendo(false); return }
      const fundo = q.getBoundingClientRect().bottom
      const linhas = [...q.querySelectorAll('.ld-bloco')]
      // a próxima linha a ficar no topo é a última que ainda está inteira na tela
      const ultimaInteira = linhas.filter(l => l.getBoundingClientRect().bottom <= altura).pop()
      const desce = ultimaInteira ? Math.max(80, ultimaInteira.getBoundingClientRect().top - 12) : altura * 0.7
      window.scrollBy({ top: Math.min(desce, fundo - altura + 24), behavior: 'smooth' })
      // assentou a rolagem: se foi a última parada, o relógio do quadro já conta o tempo dela
      passos.push(setTimeout(() => { if (cabe()) setDescendo(false); else passos.push(setTimeout(passo, Math.max(0, tempo - 700))) }, 700))
    }
    // espera o quadro assentar (arte carregando) antes de medir
    passos.push(setTimeout(() => { if (cabe()) setDescendo(false); else passos.push(setTimeout(passo, Math.max(0, tempo - 700))) }, 700))
    return () => { passos.forEach(clearTimeout); setDescendo(false) }
  }, [vistos, pausado, manual, tempo, temUltimaLinha])

  return (
    <div className="ld-narrativa">
      {/* quanto falta pro próximo quadro: barrinha discreta, presa no pé da tela */}
      {!acabou && !manual && !pausado && !aguardandoUltimaLinha && <span key={`${vistos}-${tempo}`} className="ld-relogio" style={{ '--dur': `${tempo}ms` }} aria-hidden="true" />}
      {quadros.slice(0, vistos).map((q, i) => (
        <motion.figure key={i} ref={i === vistos - 1 ? ultimo : null} className={`ld-quadro${q.arte ? ' tem-arte' : ''}`}
          initial={!paginaRevelada && { opacity: 0, y: 26, rotate: i % 2 ? 1.4 : -1.4, scale: 0.96 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
          {q.arte && (
            <div className="ld-quadro__moldura">
              <img className="ld-quadro__arte" src={q.arte} alt="" />
              {q.onoma && <motion.span className="ld-onoma" initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: -10 }}
                transition={{ delay: 0.5, type: 'spring', stiffness: 380, damping: 11 }}>{q.onoma}</motion.span>}
            </div>
          )}
          {q.blocos.map((b, j) => (
            <Fragment key={j}>
              {q.arte2 && j === Math.ceil(q.blocos.length / 2) && (
                <div className="ld-quadro__moldura is-segunda"><img className="ld-quadro__arte" src={q.arte2} alt="" /></div>
              )}
              <motion.div className={`ld-bloco ld-bloco--${b.tipo}${b.tipo === 'fala' && gritada(b.texto) ? ' is-grito' : ''}`}
                ref={i === quadros.length - 1 && j === q.blocos.length - 1 ? ultimaLinha : null}
                initial={!paginaRevelada && { opacity: 0, y: 6, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3, delay: 0.25 + j * 0.22 }}>
                {b.nome && <span className="ld-bloco__nome" style={{ '--quem': b.cor }}>{b.nome}</span>}
                <p>{comItalico(b.texto)}</p>
              </motion.div>
            </Fragment>
          ))}
        </motion.figure>
      ))}
    </div>
  )
}
