// Apaga o save do Gangues da CONTA DO BOT (só ela) no Supabase. Uso: node bot-gangues/resetar-save.cjs
const fs = require('fs'); const path = require('path')
const { Client } = require(path.resolve(__dirname, '../node_modules/pg'))
const env = fs.readFileSync(path.resolve(__dirname, '../.env.local'), 'utf8')
const url = env.match(/^SUPABASE_DB_URL\s*=\s*(.*)$/m)[1].trim()
const BOT = '38d10bc8-1a71-44c3-8f27-f6b5c85bdbf9'
;(async () => {
  const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } }); await c.connect()
  const r = await c.query('delete from gangues_saves where user_id = $1', [BOT])
  for (const t of ['gangues_fichas', 'gangues_tutoriais_vistos']) await c.query(`delete from ${t} where user_id = $1`, [BOT])
  console.log('save do bot apagado (' + r.rowCount + ' gangue)'); await c.end()
})().catch(e => { console.error(e.message); process.exit(1) })
