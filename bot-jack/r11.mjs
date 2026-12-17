const est = p => p.evaluate(() => window.__jdbQA?.estado ? { tela: window.__jdbQA.estado.tela, local: window.__jdbQA.estado.local, cerveja: window.__jdbQA.estado.saldo.cerveja } : null)
export default async (p, foto) => {
  p.on('dialog', d => d.accept())
  await p.getByRole('button', { name: /acelerad/i }).click(); await p.waitForTimeout(2500)
  await p.locator('.jdb-doca button[aria-label="Menu"]').click(); await p.waitForTimeout(800)
  await p.getByRole('button', { name: /reiniciar/i }).click(); await p.waitForTimeout(2500)
  for (let i = 0; i < 6; i++) {
    console.log(i, JSON.stringify(await est(p)), (await p.locator('button:visible').allInnerTexts()).join(' | ').slice(0, 300))
    await foto('b' + i)
    const b = p.locator('button:visible:not(:disabled)').filter({ hasText: /começar|novo|continuar|pular|sair|rua|abrir|acordar|preparar/i }).first()
    if (await b.count()) await b.click(); else break
    await p.waitForTimeout(2500)
  }
}
