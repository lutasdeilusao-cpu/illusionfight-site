// Guarda/restaura o save do Gangues da CONTA DO BOT (só ela).
// Uso: node bot-gangues/snapshot-save.cjs salvar <nome> | restaurar <nome>
const fs = require('fs'); const path = require('path')
const { Client } = require(path.resolve(__dirname, '../node_modules/pg'))
const env = fs.readFileSync(path.resolve(__dirname, '../.env.local'), 'utf8')
const url = env.match(/^SUPABASE_DB_URL\s*=\s*(.*)$/m)[1].trim()
const BOT = '38d10bc8-1a71-44c3-8f27-f6b5c85bdbf9'
const TABELAS = ['gangues_saves', 'gangues_fichas', 'gangues_tutoriais_vistos']
const [acao, nome] = process.argv.slice(2)
const arq = path.resolve(__dirname, 'saves', nome + '.json')
;(async () => {
  const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } }); await c.connect()
  if (acao === 'salvar') {
    const dump = {}
    for (const t of TABELAS) dump[t] = (await c.query(`select * from ${t} where user_id = $1`, [BOT])).rows
    fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, JSON.stringify(dump))
    console.log('salvo', arq, Object.entries(dump).map(([t, r]) => t + ':' + r.length).join(' '))
  } else if (acao === 'restaurar') {
    const dump = JSON.parse(fs.readFileSync(arq, 'utf8'))
    await c.query('begin')
    for (const t of [...TABELAS].reverse()) await c.query(`delete from ${t} where user_id = $1`, [BOT])
    for (const t of TABELAS) for (const row of dump[t]) {
      const tipos = Object.fromEntries((await c.query('select column_name, data_type from information_schema.columns where table_name = $1', [t])).rows.map(r => [r.column_name, r.data_type]))
      const cols = Object.keys(row); const vals = cols.map(k => /json/.test(tipos[k]) && row[k] !== null ? JSON.stringify(row[k]) : row[k])
      await c.query(`insert into ${t} (${cols.map(k => '"' + k + '"').join(',')}) values (${cols.map((_, i) => '$' + (i + 1)).join(',')})`, vals)
    }
    await c.query('commit'); console.log('restaurado', nome)
  } else console.log('uso: salvar|restaurar <nome>')
  await c.end()
})().catch(e => { console.error(e.message); process.exit(1) })
