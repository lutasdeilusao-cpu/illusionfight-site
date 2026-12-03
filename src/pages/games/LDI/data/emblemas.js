// Emblemas das Veias (arte em assets/ui/emblema-<id>.webp), no lugar dos
// ícones de texto: decisão, diário, escolhas de Veia, aviso de habilidade e fim.
const ARTE = import.meta.glob('../assets/ui/emblema-*.webp', { eager: true, import: 'default' })
export const emblemaDe = id => ARTE[`../assets/ui/emblema-${id}.webp`] || null
