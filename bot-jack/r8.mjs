export default async (p, foto) => {
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}).catch(()=>console.log('falhou',re)); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  await p.getByRole('button',{name:/acelerad/i}).waitFor({timeout:30000}).catch(()=>{}); await clica(/acelerad/i, 3000)
  for (let k=0;k<3;k++) if (await p.locator('.jdb-ausencia, .jdb-luta-resultado').count()) await clica(/continuar/i)
  await clica(/QA \+/i, 800)
  const aba = async n => { await p.locator(`.jdb-doca button[aria-label="${n}"]`).click().catch(()=>console.log('sem aba',n)); await p.waitForTimeout(900) }
  await aba('Expedições'); await foto('h1-exped')
  await p.mouse.wheel(0, 600); await p.waitForTimeout(500); await foto('h2-exped')
  await aba('Bolsa'); await foto('h3-bolsa')
  await p.locator('.jdb-maleta-itens button').first().click().catch(()=>console.log('sem item')); await p.waitForTimeout(700); await foto('h4-item')
  await clica(/Melhorar/i, 900); await foto('h5-melhorou')
  await aba('Expedições')
  const becos = p.locator('.jdb-ticket', { hasText: 'Becos' })
  if (await becos.count()) { await becos.getByRole('button', { name: /travessia/i }).click().catch(()=>console.log('becos bloqueado')); await p.waitForTimeout(1500)
    for (let k=0;k<12;k++){ await p.waitForTimeout(450); await foto('h6-luta'+k) } } else console.log('sem becos')
}
