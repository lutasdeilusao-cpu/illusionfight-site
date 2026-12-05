export default async (p, foto) => {
  const clica = async t => { const b=p.getByRole('button',{name:t}).first(); if(await b.count()){await b.click(); await p.waitForTimeout(900); return true} console.log('sem',t); return false }
  await clica(/acelerad|Jogar|Continuar|Começar/i)
  await p.waitForTimeout(2500); await foto('a1-intro')
  for (let i=0;i<8;i++){ const b=p.locator('.jdb-preview button').first(); if(!(await b.count()))break; const txt=await b.innerText(); if(/rua/i.test(txt))break; await b.click(); await p.waitForTimeout(500)}
  await foto('a2-producao'); await p.waitForTimeout(4000)
  await clica(/rua/i); await foto('a3-mapa')
  await clica(/visitar/i); await foto('a4-paje')
  await clica(/bengala|emprest/i); await foto('a5-paje2')
  await clica(/voltar/i)
  await p.locator('.jdb-marcador-cidade').nth(1).click(); await p.waitForTimeout(3000); await foto('a6-rua-onibus')
  await clica(/visitar/i); await foto('a7-onibus')
  await clica(/batalha|iniciar/i); await p.waitForTimeout(3000); await foto('a8-batalha')
  await p.waitForTimeout(6000); await foto('a9-batalha2')
  console.log((await p.innerText('main')).slice(0,600))
}
