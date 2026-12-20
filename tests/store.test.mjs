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
