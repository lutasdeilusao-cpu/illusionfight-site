import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import pg from 'pg'
test('traduções da loja',()=>{
 const labels=['pt','en','es'].map(l=>Object.keys(JSON.parse(fs.readFileSync('src/i18n/store/'+l+'.json')).store.segura))
 assert.deepEqual(labels[0],labels[1])
 assert.deepEqual(labels[1],labels[2])
})
test('checkout, divisão, reembolso, idempotência, limites e RLS',async()=>{
 assert.ok(process.env.SUPABASE_DB_URL)
 const db=new pg.Client({connectionString:process.env.SUPABASE_DB_URL})
 await db.connect()
 try{
  await db.query("begin;set local lock_timeout='3s';set local plpgsql.check_asserts=on")
  if(!(await db.query("select to_regprocedure('public.store_processar(jsonb)') as fn")).rows[0].fn)
   await db.query(fs.readFileSync('supabase/migrations/075_store_segura.sql','utf8'))
  await db.query(fs.readFileSync('tests/store.sql','utf8'))
 }finally{await db.query('rollback');await db.end()}
})

test('creators: comissão sai das duas partes, sem autoindicação e sem reembolso',async()=>{
 assert.ok(process.env.SUPABASE_DB_URL)
 const db=new pg.Client({connectionString:process.env.SUPABASE_DB_URL})
 await db.connect()
 try{
  await db.query("begin;set local lock_timeout='3s';set local plpgsql.check_asserts=on")
  if(!(await db.query("select to_regclass('public.store_afiliados') as t")).rows[0].t)
   await db.query(fs.readFileSync('supabase/migrations/077_store_creators.sql','utf8'))
  if(!(await db.query("select to_regprocedure('public.store_creator_vendas(integer)') as fn")).rows[0].fn)
   await db.query(fs.readFileSync('supabase/migrations/079_store_extrato.sql','utf8'))
  await db.query(fs.readFileSync('tests/store-creators.sql','utf8'))
 }finally{await db.query('rollback');await db.end()}
})

test('divisão do creator no painel bate com a do banco',async()=>{
 const {dividirComCreator}=await import('../src/pages/store/afiliados.js')
 const d=dividirComCreator(1000,90,20)
 assert.deepEqual(d,{estudio:720,ldi:80,creator:200,doEstudio:180,daLdi:20})
 const z=dividirComCreator(431,0,10)
 assert.equal(z.estudio+z.ldi+z.creator,431)
})

test('extrato: cada venda fecha centavo a centavo e bate com a divisão do banco',async()=>{
 const {dividir,simular,somar}=await import('../src/pages/store/financeiro.js')
 const {dividirComCreator}=await import('../src/pages/store/afiliados.js')
 for(const preco of [99,499,999,1999,5670]) for(const pais of ['BR','DE','FI','US']) for(const pct of [0,10,20,50]) for(const provedor of ['creem','stripe']){
  const d=dividir({provedor,meio:'pix',preco,pais,parceiro:true,comissao:10,creatorPct:pct})
  assert.equal(d.imposto+d.taxa+d.ldi+d.parceiro+d.creator,d.bruto)
  const c=dividirComCreator(d.liquido,90,pct)
  assert.deepEqual([d.parceiro,d.ldi,d.creator],[c.estudio,c.ldi,c.creator])
 }
 // Creem, como no banco: 3,9% para cima + 40 centavos + 2% de split, imposto por cima do preço.
 const de=dividir({provedor:'creem',preco:999,pais:'DE',parceiro:true,comissao:10})
 assert.deepEqual([de.bruto,de.imposto,de.taxa,de.liquido],[1189,190,99,900])
 const v=simular([{slug:'a',nome:'A',parceiro_id:'p',usd:999,brl:5670}],90,'teste')
 assert.ok(v.length>0 && v.every(x=>x.modo==='simulacao'))
 assert.deepEqual(v,simular([{slug:'a',nome:'A',parceiro_id:'p',usd:999,brl:5670}],90,'teste'))
 const s=somar(v.filter(x=>x.moeda==='USD'))
 assert.equal(s.imposto+s.taxa+s.ldi+s.parceiro+s.creator,s.bruto)
})

test('links antigos da loja preservam idioma, busca, compra e fragmento',async()=>{
 const {enderecoLoja}=await import('../src/lib/storeHost.js')
 for(const [antes,depois] of [
  ['/ldi-store','/'], ['/pt/ldi-store/criador','/pt/criador'],
  ['/es/store/conta?compra=ldi-tama','/es/conta?compra=ldi-tama'],
  ['/ldi-store/buscar?q=LDI%20Tama#lista','/buscar?q=LDI%20Tama#lista'],
  ['/pt/ldi-store/machick-2/','/pt/machick-2/'],
 ]){
  assert.equal(enderecoLoja(new URL(antes,'https://illusionfight.com')), 'https://store.illusionfight.com'+depois)
 }
 assert.equal(new URL(enderecoLoja(new URL('https://illusionfight.com/ldi-store//outro.example'))).hostname,'store.illusionfight.com')
})

test('no portal o login é sempre o do portal (a loja só existe no subdomínio)', async () => {
  const { acessoLoja, BASE_LOJA } = await import('../src/lib/storeHost.js')
  assert.equal(BASE_LOJA, '')
  assert.equal(acessoLoja('/games'), '/login')
  assert.equal(acessoLoja('/ldi-store/criador'), '/login')
  assert.equal(acessoLoja('/', 'cadastro'), '/cadastro')
  assert.equal(acessoLoja('/creators'), '/login')
  assert.equal(acessoLoja('/creators', 'cadastro'), '/cadastro')
})

test('acesso no subdomínio preserva área e retorno sem o prefixo do portal', async () => {
  const anterior = globalThis.window
  try {
    globalThis.window = { location: { hostname: 'store.illusionfight.com', hash: '' } }
    const { acessoLoja, BASE_LOJA } = await import('../src/lib/storeHost.js?subdominio')
    assert.equal(BASE_LOJA, '')
    assert.equal(acessoLoja('/'), '/login')
    assert.equal(acessoLoja('/criador/'), '/login?area=dev')
    assert.equal(acessoLoja('/creator/'), '/login?area=creator')
    assert.equal(acessoLoja('/creator', 'cadastro'), '/cadastro?area=creator')
    assert.equal(acessoLoja('/desejos'), '/login?voltar=desejos')
    assert.equal(acessoLoja('/carrinho', 'cadastro'), '/cadastro?voltar=carrinho')
  } finally {
    if (anterior === undefined) delete globalThis.window
    else globalThis.window = anterior
  }
})

test('lista de desejos tem singular e plural nos três idiomas', () => {
  for (const idioma of ['pt', 'en', 'es']) {
    const { desejos } = JSON.parse(fs.readFileSync('src/i18n/store/' + idioma + '.json')).store
    assert.match(desejos.um_item, /^1 /)
    assert.match(desejos.total, /\{n\}/)
    assert.notEqual(desejos.um_item, desejos.total.replace('{n}', '1'))
  }
})
