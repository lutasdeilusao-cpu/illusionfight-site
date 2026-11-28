import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', headless: !!process.env.H, args: ['--window-size=432,768', '--force-device-scale-factor=2.5'] })
const ctx = await b.newContext({ viewport: null })
const p = await ctx.newPage(); await p.goto('http://localhost:5173/games/ldi-gangues'); await p.waitForTimeout(5000)
const c = await ctx.newCDPSession(p); await c.send('Emulation.setDeviceMetricsOverride', { width: 432, height: 768, deviceScaleFactor: 0, mobile: false }); await p.waitForTimeout(500); let n = 0, w = 0, ult
c.on('Page.screencastFrame', async f => { n++; ult = f.data; c.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(()=>{}) })
await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 })
await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:40px;height:40px;background:red;z-index:99999'; document.body.appendChild(d); let a = 0; const f = () => { d.style.transform = 'translateX(' + (a++ % 300) + 'px)'; requestAnimationFrame(f) }; f() }); const t = Date.now(); while (Date.now() - t < 3000) { await p.mouse.move(Math.random()*1000, Math.random()*1900); await p.waitForTimeout(16) }
await c.send('Page.stopScreencast')
const buf = Buffer.from(ult, 'base64'); const i = buf.indexOf(Buffer.from([0xff, 0xc0])); fs.writeFileSync('/tmp/claude-1000/rec/z.jpg', buf)
console.log('zoom screencast', buf.readUInt16BE(i + 7) + 'x' + buf.readUInt16BE(i + 5), (n / 3).toFixed(1), 'fps', await p.evaluate(() => innerWidth + 'x' + innerHeight))
await b.close()
