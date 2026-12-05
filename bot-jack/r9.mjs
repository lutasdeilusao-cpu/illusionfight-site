export default async (p) => {
  await p.getByRole('button',{name:/acelerad/i}).waitFor({timeout:30000}); await p.getByRole('button',{name:/acelerad/i}).click(); await p.waitForTimeout(3000)
  for (let k=0;k<3;k++) if (await p.locator('.jdb-ausencia, .jdb-luta-resultado').count()) { await p.getByRole('button',{name:/continuar/i}).first().click(); await p.waitForTimeout(800) }
  await p.locator('.jdb-doca button[aria-label="Bolsa"]').click(); await p.waitForTimeout(800)
  await p.locator('.jdb-maleta-itens button').first().click(); await p.waitForTimeout(600)
  console.log(await p.evaluate(() => { const i = document.querySelector('.jdb-maleta-detalhe .jdb-balao-retrato'); const c = getComputedStyle(i); const b = i.parentElement.getBoundingClientRect(), r = i.getBoundingClientRect()
    return JSON.stringify({ pos: c.position, top: c.top, left: c.left, tr: c.translate, gridArea: c.gridArea, par: getComputedStyle(i.parentElement).position, b: [b.x, b.y, b.width, b.height], r: [r.x, r.y, r.width, r.height], cls: i.parentElement.className }) }))
}
