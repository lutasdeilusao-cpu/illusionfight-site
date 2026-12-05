export default async (p, foto) => {
  const clica = async (re, esp=900) => { const b=p.getByRole('button',{name:re}).first(); if(await b.count() && await b.isEnabled()){await b.click({timeout:4000}).catch(()=>console.log('falhou',re)); await p.waitForTimeout(esp); return true} console.log('sem',re); return false }
  await clica(/acelerad/i, 3000)
  if (await p.locator('.jdb-ausencia').count()) await clica(/continuar/i)
  for (let i=0;i<6 && await p.locator('.jdb-intro').count();i++) await clica(/acordar|avançar|pular/i,600)
  if (await p.locator('.jdb-producao').count()) { await p.waitForTimeout(1500); await clica(/rua/i) }
  await p.waitForTimeout(2500); await foto('b1-mapa')
  await clica(/QA \+/); await clica(/^Entrar/i, 1500); await foto('b2-dentro')
  await p.keyboard.press('3'); await p.waitForTimeout(800); await foto('b3-tab3')
  await p.keyboard.press('4'); await p.waitForTimeout(800); await foto('b4-tab4')
}
