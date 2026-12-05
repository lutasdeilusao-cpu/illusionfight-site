export default async (p, foto) => {
  const b=p.getByRole('button',{name:/acelerad/i}).first(); await b.click(); await p.waitForTimeout(3000)
  if (await p.locator('.jdb-ausencia').count()) await p.getByRole('button',{name:/continuar/i}).click()
  await p.waitForTimeout(1500)
  console.log(await p.evaluate(()=>{const j=document.querySelector('.jdb-cena-jack'); const im=j?.querySelector('img'); const r=j?.getBoundingClientRect(); return JSON.stringify({style:j?.getAttribute('style'), r, src:im?.src, nat:im?.naturalWidth, ir:im?.getBoundingClientRect()})}))
  await p.getByRole('button',{name:/^Entrar/}).click(); await p.waitForTimeout(1200)
  console.log(await p.evaluate(()=>[...document.querySelectorAll('.jdb-loja-objeto img')].map(i=>i.getBoundingClientRect().width+' '+getComputedStyle(i).width).join(' | ')))
}
