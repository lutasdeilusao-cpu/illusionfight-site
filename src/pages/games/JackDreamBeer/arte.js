const arquivos = import.meta.glob('./arte/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function arteJack(nome) {
  return arquivos[`./arte/${nome}.webp`]
}
