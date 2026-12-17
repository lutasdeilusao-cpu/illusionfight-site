// servidor de teste sem vigiar arquivos (o PC bate no limite de inotify); não commitar
import base from './vite.config.js'
const cfg = typeof base === 'function' ? await base({ command: 'serve', mode: 'development' }) : base
cfg.server = { ...(cfg.server || {}), watch: null, port: 5180, strictPort: true }
export default cfg
