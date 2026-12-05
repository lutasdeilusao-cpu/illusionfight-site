// LDI Controller — conexão entre o jogo (host) e o celular (controle).
// Plano: docs/Games/Gangues/PLANO_DESKTOP.md §7.
//
// 1. Os dois entram na mesma sala (WebSocket no Worker workers/ldi-controller).
// 2. A sala só serve de "aperto de mão" do WebRTC (offer/answer/ICE).
// 3. Depois o input vai direto PC↔celular por dois DataChannels:
//    • 'eixo' — analógico, sem ordem e sem retransmissão (só a última posição importa);
//    • 'btn'  — botões, confiável.
// 4. Se o P2P não abrir em FALLBACK_MS (4G com CGNAT), o input passa pela sala.

const FALLBACK_MS = 4000
const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }]

/** Endereço da sala: o Worker na Cloudflare (workers/ldi-controller). Pra
 *  testar com `wrangler dev` local: VITE_LDI_CONTROLLER_WS=ws://<ip-do-pc>:8787 */
export function urlSala(codigo, papel) {
  const base = import.meta.env.VITE_LDI_CONTROLLER_WS || 'wss://ldi-controller.lutasdeilusao.workers.dev'
  return `${base}/sala/${codigo}?papel=${papel}`
}

// Sem letras/números que confundem (0/O, 1/I/L).
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function novoCodigo(n = 5) {
  const v = crypto.getRandomValues(new Uint8Array(n))
  return Array.from(v, b => ALFABETO[b % ALFABETO.length]).join('')
}

/**
 * Abre a conexão de um lado.
 * @param {{codigo:string, papel:'host'|'controle', onMsg:(m:object)=>void, onEstado:(e:string)=>void}} o
 * Estados: 'sala' (esperando o outro), 'p2p' (WebRTC direto), 'relay' (pela sala), 'caiu'.
 * @returns {{enviar:(m:object, rapido?:boolean)=>void, fechar:()=>void}}
 */
export function conectar({ codigo, papel, onMsg, onEstado }) {
  let ws, pc, canais = {}, fechado = false, estado = '', timerFallback, timerReconexao
  const definir = e => { if (e !== estado) { estado = e; onEstado?.(e) } }
  const sinal = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)) }

  function prepararCanal(ch) {
    canais[ch.label] = ch
    ch.onopen = () => { if (canais.eixo?.readyState === 'open' && canais.btn?.readyState === 'open') { clearTimeout(timerFallback); definir('p2p') } }
    ch.onclose = () => { if (estado === 'p2p') definir(ws?.readyState === 1 ? 'relay' : 'caiu') }
    ch.onmessage = e => { try { onMsg(JSON.parse(e.data)) } catch {} }
  }

  function fecharPeer() {
    try { pc?.close() } catch {}
    pc = null; canais = {}
  }

  function novoPeer() {
    fecharPeer()
    pc = new RTCPeerConnection({ iceServers: ICE })
    pc.onicecandidate = e => { if (e.candidate) sinal({ t: 'ice', c: e.candidate }) }
    pc.ondatachannel = e => prepararCanal(e.channel)
    clearTimeout(timerFallback)
    timerFallback = setTimeout(() => { if (estado !== 'p2p') definir('relay') }, FALLBACK_MS)
    return pc
  }

  async function iniciarComoHost() {
    const p = novoPeer()
    prepararCanal(p.createDataChannel('eixo', { ordered: false, maxRetransmits: 0 }))
    prepararCanal(p.createDataChannel('btn', { ordered: true }))
    await p.setLocalDescription(await p.createOffer())
    sinal({ t: 'offer', sdp: p.localDescription })
  }

  async function aoSinal(m) {
    if (m.t === 'sala') { definir('sala'); if (papel === 'host' && m.outro) iniciarComoHost(); return }
    if (m.t === 'entrou') { if (papel === 'host') iniciarComoHost(); return }
    if (m.t === 'saiu') { fecharPeer(); clearTimeout(timerFallback); definir('sala'); onMsg({ t: 'saiu' }); return }
    if (m.t === 'offer' && papel === 'controle') {
      const p = novoPeer()
      await p.setRemoteDescription(m.sdp)
      await p.setLocalDescription(await p.createAnswer())
      sinal({ t: 'answer', sdp: p.localDescription })
      return
    }
    if (m.t === 'answer' && papel === 'host' && pc) { await pc.setRemoteDescription(m.sdp); return }
    if (m.t === 'ice' && pc) { try { await pc.addIceCandidate(m.c) } catch {} return }
    // qualquer outra coisa é input/recado que veio pelo relay
    onMsg(m)
  }

  function abrirWs() {
    ws = new WebSocket(urlSala(codigo, papel))
    ws.onmessage = e => { try { aoSinal(JSON.parse(e.data)) } catch {} }
    ws.onclose = () => {
      if (fechado) return
      if (estado !== 'p2p') { definir('caiu'); onMsg({ t: 'saiu' }) }
      clearTimeout(timerReconexao)
      timerReconexao = setTimeout(abrirWs, 1500)
    }
  }
  abrirWs()

  return {
    /** rapido=true → canal do analógico (pode perder pacote). */
    enviar(m, rapido = false) {
      const ch = canais[rapido ? 'eixo' : 'btn']
      const s = JSON.stringify(m)
      if (ch?.readyState === 'open') ch.send(s)
      else if (ws?.readyState === 1) ws.send(s)
    },
    fechar() {
      fechado = true
      clearTimeout(timerFallback); clearTimeout(timerReconexao)
      fecharPeer()
      try { ws?.close() } catch {}
    },
  }
}
