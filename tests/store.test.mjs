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

test('login da loja original separa os destinos sem mudar o login do portal', async () => {
  const { acessoLoja } = await import('../src/lib/storeHost.js')
  assert.equal(acessoLoja('/ldi-store/'), '/ldi-store/login')
  assert.equal(acessoLoja('/ldi-store/criador'), '/ldi-store/login?area=dev')
  assert.equal(acessoLoja('/ldi-store/carrinho/', 'cadastro'), '/ldi-store/cadastro?voltar=carrinho')
  assert.equal(acessoLoja('/ldi-store/desejos'), '/ldi-store/login?voltar=desejos')
  assert.equal(acessoLoja('/games'), '/login')
  assert.equal(acessoLoja('/ldi-store-fake'), '/login')
})

test('acesso no subdomínio preserva área e retorno sem o prefixo do portal', async () => {
  const anterior = globalThis.window
  try {
    globalThis.window = { location: { hostname: 'store.illusionfight.com', hash: '' } }
    const { acessoLoja, BASE_LOJA } = await import('../src/lib/storeHost.js?subdominio')
    assert.equal(BASE_LOJA, '')
    assert.equal(acessoLoja('/'), '/login')
    assert.equal(acessoLoja('/criador/'), '/login?area=dev')
    assert.equal(acessoLoja('/desejos'), '/login?voltar=desejos')
    assert.equal(acessoLoja('/carrinho', 'cadastro'), '/cadastro?voltar=carrinho')
  } finally {
    if (anterior === undefined) delete globalThis.window
    else globalThis.window = anterior
  }
})
