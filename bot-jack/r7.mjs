export default async (p, foto) => {
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}).catch(()=>console.log('falhou',re)); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  await clica(/acelerad/i, 3000)
  for (let k=0;k<3;k++) if (await p.locator('.jdb-ausencia, .jdb-luta-resultado').count()) await clica(/continuar/i)
  while (!(await p.getByRole('button',{name:/Velocidade 1×/}).count())) { await p.getByRole('button',{name:/^Velocidade/}).click(); await p.waitForTimeout(300) }
  await p.locator('.jdb-doca button[aria-label="Bolsa"]').click(); await p.waitForTimeout(800); await foto('g1-bolsa')
  await p.locator('.jdb-doca button[aria-label="Cidade"]').click(); await p.waitForTimeout(800)
  await clica(/^Entrar/i, 1200)
  await clica(/travessia/i, 1500)
  for (let k=0;k<6;k++){ await p.waitForTimeout(4000); await foto('g2-luta'+k) }
}
