// LDI Controller — uma sala (Durable Object) por código.
// GET /sala/:codigo?papel=host|controle  (WebSocket)
// A sala só repassa recados entre o host (jogo) e o controle (celular):
// offer/answer/ICE do WebRTC e, se o P2P falhar, o próprio input.
// Hibernation: sala parada não custa nada.
import { DurableObject } from 'cloudflare:workers'

const CORS = { 'Access-Control-Allow-Origin': '*' }

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const m = url.pathname.match(/^\/sala\/([A-Z0-9]{4,8})$/)
    if (!m) return new Response('LDI Controller', { headers: CORS })
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket', { status: 426, headers: CORS })
    const stub = env.SALA.get(env.SALA.idFromName(m[1]))
    return stub.fetch(req)
  },
}

export class Sala extends DurableObject {
  async fetch(req) {
    const papel = new URL(req.url).searchParams.get('papel') === 'host' ? 'host' : 'controle'
    // Um de cada papel: quem chega novo derruba o antigo (reconexão).
    for (const ws of this.ctx.getWebSockets(papel)) { try { ws.close(4000, 'substituido') } catch {} }
    const [cli, srv] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(srv, [papel])
    const outro = papel === 'host' ? 'controle' : 'host'
    const presentes = this.ctx.getWebSockets(outro).length > 0
    srv.send(JSON.stringify({ t: 'sala', papel, outro: presentes }))
    for (const ws of this.ctx.getWebSockets(outro)) { try { ws.send(JSON.stringify({ t: 'entrou', papel })) } catch {} }
    return new Response(null, { status: 101, webSocket: cli })
  }
  webSocketMessage(ws, msg) {
    const papel = this.ctx.getTags(ws)[0]
    const outro = papel === 'host' ? 'controle' : 'host'
    for (const o of this.ctx.getWebSockets(outro)) { try { o.send(msg) } catch {} }
  }
  webSocketClose(ws) {
    const papel = this.ctx.getTags(ws)[0]
    const outro = papel === 'host' ? 'controle' : 'host'
    for (const o of this.ctx.getWebSockets(outro)) { try { o.send(JSON.stringify({ t: 'saiu', papel })) } catch {} }
  }
}
