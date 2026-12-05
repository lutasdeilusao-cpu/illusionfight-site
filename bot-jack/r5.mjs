export default async (p, foto) => {
  p.on('dialog', d => d.accept())
  p.on('response', async r => { if (r.url().includes('jack_dream_beer_saves')) { let b=''; try { b=(await r.text()).slice(0,140) } catch {} ; console.log(r.request().method(), r.status(), decodeURIComponent(r.url().split('?')[1]||'').slice(0,90), '→', b.replace(/"state":\{.*?\}\}?/, '"state":…')) } })
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  await clica(/acelerad/i, 3000)
  if (await p.locator('.jdb-ausencia').count()) await clica(/continuar/i)
  console.log('--- menu/reiniciar')
  await p.locator('.jdb-doca button').last().click(); await p.waitForTimeout(600)
  await clica(/reiniciar/i, 4000)
  console.log('status', await p.locator('[role=status]').allInnerTexts())
}
