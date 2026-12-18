import personagens from './personagens-pt.json'
import livro from './historias/lutas-de-ilusao.json'
import episodios from './episodios.json'
import musicas from './musicas.json'
import mundo from './mundo-pt.json'

const index = []

// Texto seguro: alguns itens dos JSONs usam `texto` em vez de `descricao`
// (ex.: Aurélia em mundo-pt.json). Antes um campo faltando quebrava o import
// deste arquivo e a busca deixava a página inteira preta (QA-01, 10/12/2026).
const txt = (...v) => { const s = v.find(x => typeof x === 'string'); return s || '' }

personagens.forEach(p => {
  index.push({
    tipo: 'Personagem',
    titulo: txt(p.nome),
    descricao: txt(p.descricaoBreve),
    url: `/personagens/${p.id}`,
    premium: false,
  })
})

livro.forEach(ch => {
  index.push({
    tipo: 'Capítulo',
    titulo: `Capítulo ${String(ch.numero).padStart(2, '0')} — ${ch.titulo}`,
    descricao: txt(ch.resumo_pt),
    url: `/historias/lutas-de-ilusao/${ch.id}`,
    premium: !ch.publicado,
  })
})

episodios.filter(ep => ep.publicado).forEach(ep => {
  index.push({
    tipo: 'Webtoon',
    titulo: `Episódio ${String(ep.numero).padStart(2, '0')} — ${ep.titulo_pt}`,
    descricao: txt(ep.descricao_pt),
    url: `/webtoon/${ep.id}`,
    premium: false,
  })
})

musicas.filter(m => Array.isArray(m.plataformas) && m.plataformas.length > 0).forEach(m => {
  index.push({
    tipo: 'Música',
    titulo: txt(m.titulo),
    descricao: `${m.artista} — Disponível nas plataformas`,
    url: '/musicas',
    premium: false,
  })
})

if (mundo.glossario) {
  mundo.glossario.forEach(g => {
    index.push({
      tipo: 'Lore',
      titulo: txt(g.sigla, g.nome),
      descricao: txt(g.descricao, g.texto).slice(0, 120),
      url: '/universos/lutas-de-ilusao',
      premium: g.premium || false,
    })
  })
}

if (mundo.localizacoes) {
  mundo.localizacoes.forEach(l => {
    index.push({
      tipo: 'Lore',
      titulo: txt(l.nome),
      descricao: txt(l.descricao, l.texto).slice(0, 120),
      url: '/universos/lutas-de-ilusao',
      premium: false,
    })
  })
}

if (mundo.timeline) {
  mundo.timeline.forEach(t => {
    index.push({
      tipo: 'Lore',
      titulo: `${t.ano} — ${t.titulo}`,
      descricao: txt(t.texto, t.descricao).slice(0, 120),
      url: '/universos/lutas-de-ilusao#timeline',
      premium: false,
    })
  })
}

index.push({
  tipo: 'Games',
  titulo: 'Games — Quiz SDR e Leaderboard',
  descricao: 'Jogos, quiz interativo e ranking global do universo LDI.',
  url: '/games',
  premium: false,
})

index.push({
  tipo: 'Games',
  titulo: 'LDI Tama — jogo de console',
  descricao: 'Bichinho virtual para Switch, PS5, Xbox, PC e celular: você rala nos bicos e o seu pet vive como rei.',
  url: '/games/consoles/ldi-tama',
  premium: false,
})

index.push({
  tipo: 'Página',
  titulo: 'Como esse projeto existe',
  descricao: 'Transparência financeira: infraestrutura, custos e como o projeto se mantém.',
  url: '/custos',
  premium: false,
})

export default index
