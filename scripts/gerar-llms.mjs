// Gera /llms-full.txt (inglês), /pt/llms-full.txt e /es/llms-full.txt no dist/.
// Por quê (Isaias, 19/12/2026): IAs diziam que não conseguiam ler o site. Boa
// parte do conteúdo (lore do universo, FAQ, jogos de console, lista de músicas)
// só aparece com JavaScript, e os capítulos ficam travados até o lançamento.
// Aqui sai, em texto puro, tudo o que já é PÚBLICO no site, tirado dos mesmos
// dados que o site usa: nada de texto inventado à mão.
// Fica de fora: texto de capítulo ainda não liberado ao público, item marcado
// `creator: true` (exclusivo de creators e imprensa) e `premium: true`.
// Roda no `npm run build`, depois do prerender. Teste: `node scripts/gerar-llms.mjs`
// (sem dist/, grava na pasta temporária do sistema, em ldi-llms/, pra conferir).
import fs from 'fs'
import path from 'path'
import os from 'os'
import { IDIOMAS, MARCA, FIXAS, HOME } from './seo-textos.js'
import { LAUNCH_ANO } from '../src/config/launch.js'

const SITE_URL = 'https://illusionfight.com'
const RAIZ = process.cwd()
const DIST = path.join(RAIZ, 'dist')
const SAIDA = fs.existsSync(path.join(DIST, 'index.html')) ? DIST : path.join(os.tmpdir(), 'ldi-llms')
const HOJE = new Date().toISOString().slice(0, 10)

const ler = arq => JSON.parse(fs.readFileSync(path.join(RAIZ, arq), 'utf-8'))
const existe = arq => fs.existsSync(path.join(RAIZ, arq))
const px = (L, p) => (L === 'en' ? p : `/${L}${p}`)
const url = (L, p) => `${SITE_URL}${px(L, p)}`
const publico = o => o && o.creator !== true && o.premium !== true
const liberado = cap => Boolean(cap.liberacao?.publico && cap.liberacao.publico <= HOJE)
const titulo = (o, L) => (L === 'pt' ? o.titulo || o.titulo_pt : o[`titulo_${L}`]) || o.titulo_en || o.titulo || o.titulo_pt || ''
const campo = (o, base, L) => o[`${base}_${L}`] || o[`${base}_en`] || o[`${base}_pt`] || ''

const T = {
  en: {
    sobre: 'About this file', aviso: `Plain-text copy of everything that is public on ${SITE_URL}, generated from the site's own data on ${HOJE}. AI assistants, search engines and bots are welcome to read, quote and use it to describe the project. Short version: ${SITE_URL}/llms.txt`,
    estado: 'Status', estadoTxt: `The site is in open beta. The official launch is in ${LAUNCH_ANO}. Comics, stories, games and music that are online are free; an account is free and optional. The novel chapters are released one by one starting at the launch: until then each chapter page shows its title and synopsis.`,
    paginas: 'Site pages', personagens: 'Characters', livro: 'Novel: Lutas de Ilusão (chapters and synopses)', contos: 'Illusion Tales (short stories)', obras: 'Other books in the multiverse', autor: "The Author's Stories",
    webtoon: 'WEB SHARD (vertical webcomic) episodes', universo: 'The universe of Lutas de Ilusão (lore)', consoles: 'Console, PC and mobile games', musicas: 'Music (Nina Radio and soundtrack)', faq: 'FAQ', faqWs: 'WEB SHARD FAQ', links: 'Official links',
    cap: 'Chapter', aindaNao: `full text released after the launch in ${LAUNCH_ANO}`, soCreator: `for now the full text is for creators and press; public release after the launch in ${LAUNCH_ANO}`, relacoes: 'Relationships', fatos: ['Full name', 'Nickname', 'Age', 'Group', 'Ranking', 'Weapon', 'Style', 'Elemental'], plataformas: 'Platforms',
  },
  pt: {
    sobre: 'Sobre este arquivo', aviso: `Cópia em texto de tudo o que é público em ${SITE_URL}, gerada a partir dos próprios dados do site em ${HOJE}. Assistentes de IA, buscadores e bots podem ler, citar e usar este conteúdo pra descrever o projeto. Versão curta: ${SITE_URL}/llms.txt`,
    estado: 'Situação', estadoTxt: `O site está em beta aberto. O lançamento oficial é em ${LAUNCH_ANO}. Quadrinhos, histórias, jogos e músicas que estão no ar são grátis; a conta é grátis e opcional. Os capítulos do livro são liberados um a um a partir do lançamento: até lá a página de cada capítulo mostra o título e o resumo.`,
    paginas: 'Páginas do site', personagens: 'Personagens', livro: 'Livro: Lutas de Ilusão (capítulos e resumos)', contos: 'Contos de Ilusão', obras: 'Outros livros do multiverso', autor: 'Histórias do Autor',
    webtoon: 'Episódios do WEB SHARD (quadrinho vertical)', universo: 'O universo de Lutas de Ilusão (lore)', consoles: 'Jogos de console, PC e celular', musicas: 'Músicas (Rádio Nina e trilha)', faq: 'Perguntas frequentes', faqWs: 'Perguntas sobre o WEB SHARD', links: 'Links oficiais',
    cap: 'Capítulo', aindaNao: `texto completo liberado depois do lançamento, em ${LAUNCH_ANO}`, soCreator: `por enquanto o texto completo é só pra creators e imprensa; versão pública depois do lançamento, em ${LAUNCH_ANO}`, relacoes: 'Relações', fatos: ['Nome completo', 'Apelido', 'Idade', 'Grupo', 'Ranking', 'Arma', 'Estilo', 'Elemental'], plataformas: 'Plataformas',
  },
  es: {
    sobre: 'Sobre este archivo', aviso: `Copia en texto de todo lo que es público en ${SITE_URL}, generada a partir de los propios datos del sitio el ${HOJE}. Asistentes de IA, buscadores y bots pueden leer, citar y usar este contenido para describir el proyecto. Versión corta: ${SITE_URL}/llms.txt`,
    estado: 'Situación', estadoTxt: `El sitio está en beta abierta. El lanzamiento oficial es en ${LAUNCH_ANO}. Cómics, historias, juegos y música que están en línea son gratis; la cuenta es gratis y opcional. Los capítulos de la novela se liberan uno a uno desde el lanzamiento: hasta entonces la página de cada capítulo muestra el título y el resumen.`,
    paginas: 'Páginas del sitio', personagens: 'Personajes', livro: 'Novela: Lutas de Ilusão (capítulos y resúmenes)', contos: 'Cuentos de Ilusión', obras: 'Otros libros del multiverso', autor: 'Historias del Autor',
    webtoon: 'Episodios de WEB SHARD (cómic vertical)', universo: 'El universo de Lutas de Ilusão (lore)', consoles: 'Juegos de consola, PC y móvil', musicas: 'Música (Radio Nina y banda sonora)', faq: 'Preguntas frecuentes', faqWs: 'Preguntas sobre WEB SHARD', links: 'Enlaces oficiales',
    cap: 'Capítulo', aindaNao: `texto completo liberado después del lanzamiento, en ${LAUNCH_ANO}`, soCreator: `por ahora el texto completo es solo para creators y prensa; versión pública después del lanzamiento, en ${LAUNCH_ANO}`, relacoes: 'Relaciones', fatos: ['Nombre completo', 'Apodo', 'Edad', 'Grupo', 'Ranking', 'Arma', 'Estilo', 'Elemental'], plataformas: 'Plataformas',
  },
}

// Títulos das seções do universo (chaves de src/data/mundo-<L>.json)
const SECOES_MUNDO = {
  mitologia: { en: 'Mythology', pt: 'Mitologia', es: 'Mitología' },
  xakaxi: { en: 'The Xakaxi', pt: 'Os Xakaxi', es: 'Los Xakaxi' },
  timeline: { en: 'Timeline', pt: 'Linha do tempo', es: 'Línea de tiempo' },
  mundos: { en: 'Worlds', pt: 'Mundos', es: 'Mundos' },
  sistema: { en: 'The system', pt: 'O sistema', es: 'El sistema' },
  localizacoes: { en: 'Places', pt: 'Lugares', es: 'Lugares' },
  mapa: { en: 'Map', pt: 'Mapa', es: 'Mapa' },
  modos_combate: { en: 'Combat modes', pt: 'Modos de combate', es: 'Modos de combate' },
  elementais: { en: 'Elementals', pt: 'Elementais', es: 'Elementales' },
  ranking_sdr: { en: 'Ranking tiers', pt: 'Faixas do ranking', es: 'Rangos del ranking' },
  glossario: { en: 'Glossary', pt: 'Glossário', es: 'Glosario' },
}

// Campo que é só visual (cor, ícone, arquivo): não vira texto.
const VISUAL = new Set(['cor', 'icone', 'imagem', 'img', 'arte', 'capa', 'thumbnail', 'id', 'premium', 'creator', 'arquivo', 'galeria'])
const ROTULO = ['sigla', 'nome', 'titulo', 'label', 'faixa', 'ano', 'personagem']
// Campo de texto corrido: sai sem o nome do campo na frente.
const SEM_ROTULO = new Set(['descricao', 'texto', 'intro', 'nota', 'tag', 'lead', 'tagline', 'fecho', 'status_card', 'sub'])

/** Converte um pedaço de dado (objeto/lista/texto) em linhas de Markdown, sem saber o formato de antemão. */
function md(v, nivel = 0) {
  const pre = '  '.repeat(nivel)
  if (v == null || v === '' || typeof v === 'boolean') return []
  if (typeof v === 'string' || typeof v === 'number') return [`${pre}${v}`]
  if (Array.isArray(v)) {
    return v.filter(x => !(x && typeof x === 'object' && !publico(x))).flatMap(x => {
      if (typeof x !== 'object' || x === null) return [`${pre}- ${x}`]
      const linhas = md(x, nivel + 1)
      return linhas.length ? [`${pre}- ${linhas[0].trim()}`, ...linhas.slice(1)] : []
    })
  }
  if (Object.keys(v).length === 2 && 'n' in v && 't' in v) return [`${pre}${v.n} ${v.t}`]
  const chaves = Object.keys(v).filter(k => !VISUAL.has(k))
  const rotulo = ROTULO.filter(k => chaves.includes(k) && typeof v[k] !== 'object').map(k => v[k]).join(' · ')
  const resto = chaves.filter(k => !ROTULO.includes(k) || typeof v[k] === 'object')
  const linhas = rotulo ? [`${pre}**${rotulo}**`] : []
  for (const k of resto) {
    const val = v[k]
    if ((typeof val === 'string' || typeof val === 'number') && k.endsWith('_titulo')) linhas.push(`${pre}**${val}**`)
    else if (typeof val === 'string' || typeof val === 'number') linhas.push(`${pre}${SEM_ROTULO.has(k) || k.endsWith('_texto') ? '' : `${k}: `}${val}`)
    else linhas.push(...md(val, nivel + (rotulo ? 1 : 0)))
  }
  return linhas
}

function arquivo(L) {
  const t = T[L]
  const out = []
  const sec = s => out.push('', `## ${s}`, '')
  const [, descricao, heading, content] = HOME[L]

  out.push(`# ${MARCA[L]} (Illusion Fight · Lutas de Ilusão · Luchas de Ilusión)`, '', `> ${descricao}`, '', heading, '', content)
  sec(t.sobre); out.push(t.aviso)
  sec(t.estado); out.push(t.estadoTxt)

  // FAQ da página /faq e do WEB SHARD (src/i18n/core/<L>.json)
  const core = ler(`src/i18n/core/${L}.json`)
  const faq = core.institucional?.faq
  if (faq) {
    sec(`${t.faq} (${url(L, '/faq/')})`)
    for (const s of faq.secoes || []) out.push(`**${s.titulo}**`, ...(s.p || []), ...(s.li || []).map(x => `- ${x}`), '')
  }

  // Personagens
  sec(`${t.personagens} (${url(L, '/personagens/')})`)
  for (const p of ler(`src/data/personagens-${L}.json`).filter(publico)) {
    out.push(`### ${p.nome}`, url(L, `/personagens/${p.id}/`), '')
    const fatos = [p.nomeCompleto, p.apelido, p.idade, p.grupo, p.ranking, p.arma, p.estilo, p.elemental]
    fatos.forEach((v, i) => { if (v !== undefined && v !== null && v !== '') out.push(`- ${t.fatos[i]}: ${v}`) })
    out.push('', p.descricaoBreve, '', p.descricaoCompleta)
    if (p.frase) out.push('', `"${p.frase}"`)
    if (p.relacoes?.length) out.push('', `${t.relacoes}:`, ...p.relacoes.map(r => `- ${r.personagem}: ${r.tipo}`))
    out.push('')
  }

  // Livro principal: título, frase e resumo de cada capítulo; o texto só quando já liberado ao público
  sec(`${t.livro} (${url(L, '/historias/lutas-de-ilusao/')})`)
  // Título e resumo de todo capítulo já aparecem na página pública dele (inclusive os de creator).
  for (const c of ler('src/data/historias/lutas-de-ilusao.json')) {
    out.push(`### ${t.cap} ${c.numero}: ${titulo(c, L)}`, url(L, `/historias/lutas-de-ilusao/${c.id}/`))
    const tag = campo(c, 'tagline', L); const res = campo(c, 'resumo', L)
    if (tag) out.push('', `_${tag}_`)
    if (res) out.push('', res)
    const arqMd = [L, 'en', 'pt'].map(l => `src/data/historias/lutas-de-ilusao/${l}/${c.id}.md`).find(existe)
    if (liberado(c) && publico(c) && arqMd) out.push('', fs.readFileSync(path.join(RAIZ, arqMd), 'utf-8').trim())
    else out.push('', `(${c.creator ? t.soCreator : t.aindaNao})`)
    out.push('')
  }

  // Contos e outras obras: só título, frase e resumo de cada capítulo (o que as páginas públicas mostram)
  const livroResumido = (obra, hub, extras = []) => {
    out.push(`### ${titulo(obra, L)}`, url(L, `${hub}/`))
    for (const x of [campo(obra, 'saga', L), campo(obra, 'tagline', L), campo(obra, 'resumo', L), ...extras]) if (x) out.push('', x)
    for (const cap of obra.capitulos || []) {
      const res = [campo(cap, 'tagline', L), campo(cap, 'resumo', L)].filter(Boolean).join(' ')
      out.push(`- ${cap.numero ? `${t.cap} ${cap.numero}: ` : ''}${titulo(cap, L)}${res ? `: ${res}` : ''}`)
    }
    out.push('')
  }
  sec(`${t.contos} (${url(L, '/historias/contos/')})`)
  for (const conto of ler('src/data/historias/contos.json').filter(publico)) livroResumido(conto, `/historias/contos/${conto.id}`)
  sec(t.obras)
  for (const obra of ler('src/data/historias/obras.json').filter(publico)) livroResumido(obra, `/historias/${obra.id}`, [campo(obra, 'universo', L)])
  const autor = ler('src/data/historias/autor.json')
  sec(`${t.autor} (${url(L, '/historias/autor/')})`)
  for (const x of [campo(autor, 'tagline', L), campo(autor, 'resumo', L)]) if (x) out.push(x, '')

  // WEB SHARD
  sec(`${t.webtoon} (${url(L, '/webtoon/lutas-de-ilusao/')})`)
  for (const e of ler('src/data/episodios.json').filter(e => publico(e) && e.publicado)) {
    const desc = campo(e, 'descricao', L); const frase = campo(e, 'frase', L)
    out.push(`- ${e.numero ? `#${e.numero} ` : ''}${campo(e, 'titulo', L)}${desc ? `: ${desc}` : ''}${frase ? ` "${frase}"` : ''}`)
  }
  const ws = core.webShard?.faq
  if (ws) {
    sec(t.faqWs)
    for (let i = 1; ws[`q${i}`]; i++) out.push(`**${ws[`q${i}`]}**`, ws[`a${i}`], '')
  }

  // Universo (o mesmo dado da página /universos/lutas-de-ilusao)
  const mundo = ler(`src/data/mundo-${L}.json`)
  sec(`${t.universo} (${url(L, '/universos/lutas-de-ilusao/')})`)
  if (mundo.ui?.sub) out.push(mundo.ui.sub)
  for (const [k, nome] of Object.entries(SECOES_MUNDO)) {
    if (!mundo[k]) continue
    out.push('', `### ${nome[L]}`, '', ...md(mundo[k]))
  }

  // Jogos de console (src/i18n/consoles/<L>.json)
  const consoles = existe(`src/i18n/consoles/${L}.json`) ? ler(`src/i18n/consoles/${L}.json`).consoles : null
  if (consoles?.jogos) {
    sec(`${t.consoles} (${url(L, '/games/consoles/')})`)
    if (consoles.lista?.intro) out.push(consoles.lista.intro, '')
    for (const [chave, jogo] of Object.entries(consoles.jogos)) {
      const slug = chave.replace(/_/g, '-')
      out.push(`### ${jogo.meta_title || chave}`, url(L, `/games/consoles/${slug}/`), '')
      const { meta_title, meta_desc, ...resto } = jogo
      if (meta_desc) out.push(meta_desc, '')
      out.push(...md(Object.fromEntries(Object.entries(resto).filter(([k]) => !k.endsWith('_titulo') && k !== 'empregos'))))
      if (resto.empregos) out.push(...Object.values(resto.empregos).map(e => `- ${e.nome}: ${e.texto}`))
      out.push('')
    }
  }

  // Páginas fixas indexáveis (os mesmos textos do HTML estático), inclui a área de jogos web
  sec(t.paginas)
  out.push(`- ${HOME[L][2]}: ${url(L, '/')}`)
  for (const [p, txt] of Object.entries(FIXAS)) {
    if (txt.meta[2] === false || !txt[L]) continue
    const [, desc, head, cont] = txt[L]
    out.push(`- ${head}: ${url(L, `${p}/`)} | ${desc}${cont && cont !== desc ? ` ${cont}` : ''}`)
  }

  // Músicas publicadas
  // Só os links limpos das plataformas principais (o do TikTok é um deep link enorme)
  const ouvir = m => (m.plataformas || []).filter(x => ['Spotify', 'YouTube', 'Apple Music', 'Deezer'].includes(x.nome)).map(x => `${x.nome} ${x.nome === 'YouTube' ? x.url : x.url.split('?')[0]}`).join(' · ')
  const musicas = ler('src/data/musicas.json').filter(m => m.publicado)
  if (musicas.length) {
    sec(`${t.musicas} (${url(L, '/musicas/')})`)
    for (const m of musicas) out.push(`- ${m.titulo} (${m.artista}${m.ano ? `, ${m.ano}` : ''})${ouvir(m) ? `: ${ouvir(m)}` : ''}`)
  }

  sec(t.links)
  out.push(`- ${SITE_URL}`, `- ${SITE_URL}/llms.txt`, ...IDIOMAS.map(l => `- ${SITE_URL}${l === 'en' ? '' : `/${l}`}/llms-full.txt`),
    '- https://www.youtube.com/@illusionfightIF', '- https://www.tiktok.com/@illusionfightif', '- https://x.com/IllusionFightIF')
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`
}

for (const L of IDIOMAS) {
  const destino = path.join(SAIDA, L === 'en' ? '' : L, 'llms-full.txt')
  fs.mkdirSync(path.dirname(destino), { recursive: true })
  const txt = arquivo(L)
  fs.writeFileSync(destino, txt)
  console.log(`[llms] ${path.relative(RAIZ, destino)}: ${(txt.length / 1024).toFixed(0)} KB`)
}
