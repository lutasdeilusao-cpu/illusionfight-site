#!/usr/bin/env node
/**
 * Dispara ping IndexNow (Bing, DuckDuckGo, Yandex, Seznam) após deploy.
 * Uso: node scripts/indexnow-ping.cjs [limite_urls]
 */
const fs = require('node:fs')
const path = require('node:path')

const HOST = 'illusionfight.com'
const KEY = 'ldi9f4e2a7c8b1d6053e8a4f2c9d7b1e604'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const SITEMAP = path.join(__dirname, '..', 'public', 'sitemap.xml')
const LIMITE = Number(process.argv[2] || 100)

async function main() {
  if (!fs.existsSync(SITEMAP)) {
    console.error('[indexnow] sitemap.xml não encontrado em', SITEMAP)
    process.exit(1)
  }
  const xml = fs.readFileSync(SITEMAP, 'utf8')
  const urls = [...xml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)].map(m => m[1])
  const lote = [...new Set(urls)].slice(0, LIMITE)
  if (!lote.length) {
    console.log('[indexnow] nenhuma URL encontrada no sitemap.')
    return
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: lote }),
  })
  console.log(`[indexnow] HTTP ${res.status} · ${lote.length} URL(s) enviadas para IndexNow`)
  if (!res.ok) {
    console.error(await res.text())
    process.exit(1)
  }
}

main().catch(err => { console.error('[indexnow] erro:', err.message); process.exit(1) })
