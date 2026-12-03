import catalogo from '../../../data/watch.json'

const capas = import.meta.glob('../../../assets/images/watch/*.webp', {
  eager: true, query: '?url', import: 'default',
})

export const videos = catalogo.map(video => ({
  ...video,
  capa: capas[`../../../assets/images/watch/${video.id}.webp`],
  youtube: `https://www.youtube.com/shorts/${video.id}`,
}))

export const canal = 'https://www.youtube.com/@illusionfightIF/shorts'

// A RPC de reações aceita identificadores minúsculos. Hex preserva maiúsculas e "_" do YouTube.
export const chaveReacaoWatch = id => 'watch-' + Array.from(id, c => c.charCodeAt(0).toString(16)).join('')
