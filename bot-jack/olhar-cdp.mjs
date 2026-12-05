import { chromium } from 'playwright'
const OUT='/tmp/claude-1000/s/170355706514/scratchpad/jdb/'
const b=await chromium.connectOverCDP('http://localhost:9222')
const ctx=b.contexts()[0]; const p=await ctx.newPage()
await p.setViewportSize({width:390,height:844})
await p.goto((process.env.BASE||'https://illusionfight.com')+'/games/jackdreambeer/preview'); await p.waitForTimeout(7000)
console.log(p.url()); await p.screenshot({path:OUT+'c0.png'})
console.log((await p.innerText('body')).slice(0,800))
if(!process.env.MANTER) await p.close()
