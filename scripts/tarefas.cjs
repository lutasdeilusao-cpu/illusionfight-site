// Tarefas do /admin pelo terminal (lado do Claude no fluxo a fazer → em progresso → em teste).
// Usa SUPABASE_SECRET_KEY do .env.local (nunca vai pro site).
//   node scripts/tarefas.cjs                 lista o que está a fazer / em progresso e baixa os prints
//   node scripts/tarefas.cjs ver 42          mostra a LDI-42 com histórico e prints
//   node scripts/tarefas.cjs mover 42 teste "o que foi feito"   (fazer | progresso | teste | feito)
// Prints baixados em /tmp/ldi-tarefas/LDI-<id>/ pra abrir e olhar.
const fs = require('fs'), path = require('path')
const { createClient } = require('@supabase/supabase-js')

const env = Object.fromEntries(fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8').split('\n')
  .map(l => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^["']|["']$/g, '')]))
const db = createClient('https://dvxfrzixtetdzmdrzkpx.supabase.co', env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const PASTA = '/tmp/ldi-tarefas'
const STATUS = ['fazer', 'progresso', 'teste', 'feito']

async function baixar(id, prints) {
  const dir = path.join(PASTA, `LDI-${id}`)
  fs.mkdirSync(dir, { recursive: true })
  const feitos = []
  for (const p of prints || []) {
    const destino = path.join(dir, path.basename(p))
    if (!fs.existsSync(destino)) {
      const { data, error } = await db.storage.from('tarefas').download(p)
      if (error) { console.log(`   ! print ${p}: ${error.message}`); continue }
      fs.writeFileSync(destino, Buffer.from(await data.arrayBuffer()))
    }
    feitos.push(destino)
  }
  return feitos
}

const texto = x => { const d = (x.descricao || '').trim(); return !d ? x.titulo : d.startsWith(x.titulo) ? d : `${x.titulo}\n${d}` }

async function listar() {
  const { data, error } = await db.from('admin_tarefas').select('*').in('status', ['fazer', 'progresso', 'teste']).eq('arquivada', false).order('atualizado_em')
  if (error) throw error
  for (const st of ['fazer', 'progresso', 'teste']) {
    const ts = data.filter(x => x.status === st)
    console.log(`\n== ${st.toUpperCase()} (${ts.length}) ==`)
    for (const x of ts) {
      const ps = await baixar(x.id, x.prints)
      console.log(`\nLDI-${x.id} · ${x.atualizado_em.slice(0, 16)}\n${texto(x)}`)
      ps.forEach(p => console.log(`   print: ${p}`))
    }
  }
}

async function ver(id) {
  const { data: x, error } = await db.from('admin_tarefas').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  if (!x) throw new Error(`LDI-${id} não existe`)
  console.log(`LDI-${x.id} [${x.status}]\n${texto(x)}`)
  ;(await baixar(id, x.prints)).forEach(p => console.log(`   print: ${p}`))
  const { data: evs } = await db.from('admin_tarefa_eventos').select('*').eq('tarefa_id', id).order('criado_em')
  for (const e of evs || []) {
    console.log(`\n- ${e.criado_em.slice(0, 16)} ${e.de ? `${e.de} → ${e.para}` : e.tipo}${e.texto ? `\n  ${e.texto}` : ''}`)
    ;(await baixar(id, e.prints)).forEach(p => console.log(`   print: ${p}`))
  }
}

async function mover(id, para, nota) {
  if (!STATUS.includes(para)) throw new Error(`status inválido: ${para}`)
  const { data: x, error } = await db.from('admin_tarefas').select('status').eq('id', id).maybeSingle()
  if (error) throw error
  if (!x) throw new Error(`LDI-${id} não existe`)
  const { error: e2 } = await db.from('admin_tarefas').update({ status: para, arquivada: false, atualizado_em: new Date().toISOString(), feito_em: para === 'feito' ? new Date().toISOString() : null }).eq('id', id)
  if (e2) throw e2
  await db.from('admin_tarefa_eventos').insert({ tarefa_id: id, tipo: 'status', de: x.status, para, texto: nota || null })
  console.log(`LDI-${id}: ${x.status} → ${para}`)
}

const [cmd, a, b, ...resto] = process.argv.slice(2)
;(cmd === 'ver' ? ver(Number(a)) : cmd === 'mover' ? mover(Number(a), b, resto.join(' ')) : listar())
  .catch(e => { console.error('ERRO:', e.message); process.exitCode = 1 })
