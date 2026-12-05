// joga do zero no slot de teste e fotografa cada etapa
export default async (p, foto) => {
  p.on('dialog', d => d.accept())
  p.on('response', async r => { if (r.url().includes('jack_dream_beer_saves') && r.request().method()!=='GET') { const b=(await r.text().catch(()=>'')); console.log(r.request().method(), r.status(), (r.url().match(/revision=eq.(\d+)/)||[])[1], '→', (b.match(/"revision":(\d+)/)||[])[1]??b.slice(0,60), (b.match(/"tela": "(\w+)/)||[])[1]) } })
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}).catch(()=>console.log('falhou',re)); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  await clica(/acelerad/i, 3000)
  if (await p.locator('.jdb-ausencia').count()) await clica(/continuar/i)
  if (await p.locator('.jdb-doca').count()) {
    await p.locator('.jdb-doca button').last().click(); await p.waitForTimeout(600)
    await clica(/reiniciar/i, 3000)
  }
  console.log('status', await p.locator('[role=status]').allInnerTexts()); await foto('c1-intro')
  for (let i=0;i<4 && await p.locator('.jdb-intro').count();i++) await clica(/acordar|avançar/i,700)
  await p.waitForTimeout(1200); await foto('c2-producao')
  await p.waitForTimeout(3000); await clica(/rua/i, 1500); await foto('c3-rua')
  await clica(/^Entrar/i, 1500); await foto('c4-paje')
  await p.locator('.jdb-loja-objeto').first().click(); await p.waitForTimeout(1500); await foto('c5-bengala')
  await clica(/voltar à rua/i, 1200); await foto('c6-rua2')
  await p.locator('.jdb-lugar[aria-label*="Ônibus"]').click(); await p.waitForTimeout(3500); await foto('c7-andou')
  await clica(/^Entrar/i, 1200); await foto('c8-onibus')
  await clica(/travessia/i, 3000); await foto('c9-batalha')
  await p.waitForTimeout(5000); await foto('c10-batalha')
}
