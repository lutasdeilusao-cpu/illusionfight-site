// Prints das tarefas: bucket privado "tarefas" do Supabase (só admin, migration 064).
// Antes de subir, a imagem é reduzida pra no máximo 1800 px e vira WebP, pra subir rápido do celular.
import { supabase } from '../../../lib/supabase'

const BUCKET = 'tarefas'
const MAX = 1800
const cache = new Map()

function reduzir(arquivo) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, MAX / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      c.toBlob(b => resolve(b || arquivo), 'image/webp', 0.86)
    }
    img.onerror = () => { URL.revokeObjectURL(url); resolve(arquivo) }
    img.src = url
  })
}

/** Sobe um print e devolve o caminho no bucket. */
export async function subirPrint(arquivo) {
  const blob = await reduzir(arquivo)
  const ext = blob.type === 'image/webp' ? 'webp' : (arquivo.name.split('.').pop() || 'png')
  const caminho = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: blob.type || arquivo.type })
  if (error) throw error
  return caminho
}

/** Endereços assinados (1 h) dos prints; guarda em memória pra não pedir de novo. */
export async function urlsDosPrints(caminhos) {
  const faltam = [...new Set(caminhos)].filter(c => c && !cache.has(c))
  if (faltam.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(faltam, 3600)
    ;(data || []).forEach(d => d.signedUrl && cache.set(d.path, d.signedUrl))
  }
  return Object.fromEntries(caminhos.filter(c => cache.has(c)).map(c => [c, cache.get(c)]))
}

export const apagarPrints = caminhos => (caminhos.length ? supabase.storage.from(BUCKET).remove(caminhos) : Promise.resolve())
