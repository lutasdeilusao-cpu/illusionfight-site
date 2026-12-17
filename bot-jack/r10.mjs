export default async (p, foto) => {
  p.on('dialog', d => d.accept())
  await p.getByRole('button', { name: /acelerad/i }).waitFor({ timeout: 30000 }); await p.getByRole('button', { name: /acelerad/i }).click(); await p.waitForTimeout(3000)
  await foto('a0')
  console.log(await p.evaluate(() => JSON.stringify({ tela: window.__jdbQA?.estado?.tela, c: window.__jdbQA?.estado && Object.keys(window.__jdbQA.estado.concluidas), party: window.__jdbQA?.estado?.bando?.party })))
  console.log((await p.locator('button:visible').allInnerTexts()).slice(0, 30).join(' | '))
}
