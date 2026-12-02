// Roda um arquivo .sql (ou -e "consulta") no Postgres do Supabase usando SUPABASE_DB_URL do .env.local.
// Uso: node scripts/sql.cjs supabase/migrations/064_x.sql   |   node scripts/sql.cjs -e "select 1"
const fs = require('fs'), path = require('path'), pg = require('pg')
const env = Object.fromEntries(fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8').split('\n')
  .map(l => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^["']|["']$/g, '')]))
const sql = process.argv[2] === '-e' ? process.argv[3] : fs.readFileSync(process.argv[2], 'utf8')
const c = new pg.Client({ connectionString: env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
c.connect().then(() => c.query(sql))
  .then(r => { const rs = [].concat(r); const ult = rs[rs.length - 1]; console.log(ult.rows?.length ? JSON.stringify(ult.rows, null, 1) : 'ok') })
  .catch(e => { console.error('ERRO:', e.message); process.exitCode = 1 })
  .finally(() => c.end())
