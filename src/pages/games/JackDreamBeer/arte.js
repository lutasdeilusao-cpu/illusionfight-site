import { ALBUM, ROTAS_ALBUM } from './album.js'
import { ITENS } from './world.js'

const arquivos = import.meta.glob('./arte/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const CENARIO_DO_BAIRRO = { pista: 'onibus', feira: 'feira', baixada: 'porto', vila: 'conjunto',
  morro: 'escadaria', alto: 'portaAco', laje: 'festa' }
const SPRITE_DO_CARGO = { vigia: 'vigia', vapor: 'malandro', gerente: 'agiota', cobrador: 'capanga', general: 'sentinela' }
const imagem = nome => arquivos[`./arte/${nome}.webp`]

export function arteJack(nome) {
  const original = imagem(nome)
  if (original || !nome) return original
  const rival = nome.match(/^rival-g(\d+)$/)
  if (rival && ALBUM[rival[1]]) return imagem(`rival-${SPRITE_DO_CARGO[ALBUM[rival[1]].cargo]}`)
  const trecho = nome.match(/^via-(\w+)-(\d+)$/)
  if (trecho && ROTAS_ALBUM[trecho[1]]) {
    const cenario = CENARIO_DO_BAIRRO[ROTAS_ALBUM[trecho[1]].bairro]
    return imagem(`via-${cenario}-${trecho[2]}`) ?? imagem(`luta-${cenario}`)
  }
  const icone = nome.startsWith('icone-') && ITENS[nome.slice(6)]?.icone
  return icone ? imagem(`icone-${icone}`) : undefined
}
