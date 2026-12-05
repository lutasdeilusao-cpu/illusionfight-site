// QA visual do Jack Dream Beer (dev :5173). Uso: node bot-jack/olhar.mjs [roteiro.json]
import { chromium } from 'playwright'
import fs from 'node:fs'
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split('\n').filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>[l.slice(0,l.indexOf('=')).trim(),l.slice(l.indexOf('=')+1).trim()]))
const BASE=process.env.BASE||'http://localhost:5173', OUT=process.env.OUT||'/tmp/claude-1000/s/170355706514/scratchpad/jdb/'
const W=+(process.env.W||390), H=+(process.env.H||844)
const b=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--headless=new']})
const p=await b.newPage({viewport:{width:W,height:H}})
p.on('pageerror',e=>console.log('ERRO',e.message))
await p.goto(BASE+'/login'); await p.evaluate(()=>localStorage.setItem('ldi-qa-admin','1'))
await p.fill('input[type="email"]',env.BOT_QA_EMAIL); await p.fill('input[type="password"]',env.BOT_QA_PASSWORD); await p.click('button[type="submit"]')
await p.waitForURL(u=>!u.pathname.startsWith('/login'),{timeout:20000})
await p.goto(BASE+'/games/jackdreambeer/preview'+(process.env.QS||'')); await p.waitForTimeout(5000)
let n=0; const foto=async nome=>{await p.screenshot({path:OUT+(nome||('s'+(n++)))+'.png'}); }
globalThis.p=p; globalThis.foto=foto
const roteiro = process.argv[2] ? (await import(process.argv[2])).default : async () => {
  const encontro = p.locator('.jdb-luta-palco .jdb-encontro')
  if (await encontro.isVisible()) {
    console.log(await encontro.innerText())
    await foto('batalha')
  } else {
    await foto('t0')
  }
}
await roteiro(p,foto)
await b.close()
