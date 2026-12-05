export default async (p, foto) => {
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}).catch(()=>console.log('falhou',re)); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  const doca = async nome => { await p.locator(`.jdb-doca button[aria-label="${nome}"]`).click(); await p.waitForTimeout(900) }
  await clica(/acelerad/i, 3000)
  for (let k=0;k<3;k++) if (await p.locator('.jdb-ausencia, .jdb-luta-resultado').count()) await clica(/continuar/i)
  await clica(/QA \+/, 500); await clica(/QA \+/, 500)
  await doca('Cidade')
  await p.locator('.jdb-lugar[aria-label*="Pajé"]').click(); await p.waitForTimeout(3500)
  await clica(/^Entrar/i, 1500)
  await p.locator('.jdb-loja-objeto').nth(3).click(); await p.waitForTimeout(1500); await foto('e1-loja')
  await clica(/Comprar/i, 1000)
  await p.locator('.jdb-loja-objeto').nth(2).click(); await p.waitForTimeout(500); await clica(/Comprar/i, 1000)
  await doca('Bolsa'); await foto('e2-bolsa')
  await doca('Diário'); await p.waitForTimeout(1500); await foto('e3-diario')
  await doca('Cidade'); await foto('e4-cidade')
  await p.locator('.jdb-lugar[aria-label*="Ônibus"]').click(); await p.waitForTimeout(3500)
  await clica(/^Entrar/i, 1200); await foto('e5-onibus')
  await clica(/travessia/i, 2500)
  for (let k=0;k<4;k++){ await p.waitForTimeout(2600); await foto('e6-luta'+k) }
}
