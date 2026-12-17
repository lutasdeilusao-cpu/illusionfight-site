// Textos do passeio guiado. Base = árvore tama.passeio da Unity (conteudo/i18n/<idioma>.json,
// carregada sob demanda) + chaves que só existem no web (retrato/toque), em pt/en/es.
import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'

const CARREGADORES = {
  pt: () => import('../conteudo/i18n/pt.json'),
  en: () => import('../conteudo/i18n/en.json'),
  es: () => import('../conteudo/i18n/es.json'),
}

const EXTRAS = {
  pt: {
    escolhaTitulo: 'Como passear?',
    cancelar: 'Cancelar',
    toqueAndar: 'Toque no mapa para andar',
    teclas: 'WASD ou setas andam · Espaço interage · F foto · C carinho · Esc sai',
    carinho: 'Carinho',
    foto: 'Foto',
    sair: 'Sair',
    continuar: 'Continuar',
    sim: 'Voltar agora',
    xp: 'XP',
    nivel: 'Nível {nivel}!',
    nivelCurto: 'Nv {nivel}',
    nivelMoedas: 'Nível {nivel}!  +{n} moedas',
    cavando: 'Cavando {n}/3',
    aproveitouWeb: 'Seu bichinho aproveitou bastante! Pode continuar ou voltar quando quiser.',
    cotaCheia: 'Limite de presentes do dia atingido: este passeio ainda deu Diversão e XP.',
    fotosGuardadas: 'Suas fotos viram figurinhas no Álbum.',
    tutTitulo: 'Passeio guiado',
    tutToque: 'Toque no mapa e seu bichinho vai até lá. Chegue perto de flores, montinhos de terra, poças e da placa de foto para interagir.',
    tutTeclado: 'No teclado, use WASD ou as setas para andar e Espaço para interagir.',
    tutDicas: 'Os botões embaixo tiram foto, fazem carinho ou saem do passeio.',
    entendi: 'Entendi',
    pular: 'Pular',
    energiaBaixa: 'Energia',
    fomeBaixa: 'Fome',
  },
  en: {
    escolhaTitulo: 'How to walk?',
    cancelar: 'Cancel',
    toqueAndar: 'Tap the map to walk',
    teclas: 'WASD or arrows move · Space interacts · F photo · C pet · Esc exits',
    carinho: 'Pet',
    foto: 'Photo',
    sair: 'Exit',
    continuar: 'Keep going',
    sim: 'Go back now',
    xp: 'XP',
    nivel: 'Level {nivel}!',
    nivelCurto: 'Lv {nivel}',
    nivelMoedas: 'Level {nivel}!  +{n} coins',
    cavando: 'Digging {n}/3',
    aproveitouWeb: 'Your pet enjoyed this a lot! Keep going or head back whenever you like.',
    cotaCheia: "Today's gift limit reached: this walk still gave Fun and XP.",
    fotosGuardadas: 'Your photos become stickers in the Album.',
    tutTitulo: 'Guided walk',
    tutToque: 'Tap the map and your pet walks there. Get close to flowers, dirt mounds, puddles and the photo sign to interact.',
    tutTeclado: 'On a keyboard, use WASD or arrows to move and Space to interact.',
    tutDicas: 'The buttons below take a photo, pet your buddy or leave the walk.',
    entendi: 'Got it',
    pular: 'Skip',
    energiaBaixa: 'Energy',
    fomeBaixa: 'Hunger',
  },
  es: {
    escolhaTitulo: '¿Cómo pasear?',
    cancelar: 'Cancelar',
    toqueAndar: 'Toca el mapa para caminar',
    teclas: 'WASD o flechas se mueven · Espacio interactúa · F foto · C caricia · Esc sale',
    carinho: 'Caricia',
    foto: 'Foto',
    sair: 'Salir',
    continuar: 'Seguir',
    sim: 'Volver ahora',
    xp: 'XP',
    nivel: '¡Nivel {nivel}!',
    nivelCurto: 'Nv {nivel}',
    nivelMoedas: '¡Nivel {nivel}!  +{n} monedas',
    cavando: 'Cavando {n}/3',
    aproveitouWeb: '¡Tu mascota lo disfrutó mucho! Sigue o vuelve cuando quieras.',
    cotaCheia: 'Límite de regalos de hoy alcanzado: este paseo aún dio Diversión y XP.',
    fotosGuardadas: 'Tus fotos se vuelven cromos en el Álbum.',
    tutTitulo: 'Paseo guiado',
    tutToque: 'Toca el mapa y tu mascota va hasta allí. Acércate a flores, montones de tierra, charcos y al cartel de foto para interactuar.',
    tutTeclado: 'Con teclado, usa WASD o las flechas para caminar y Espacio para interactuar.',
    tutDicas: 'Los botones de abajo toman una foto, hacen caricias o salen del paseo.',
    entendi: 'Entendido',
    pular: 'Omitir',
    energiaBaixa: 'Energía',
    fomeBaixa: 'Hambre',
  },
}

/** Retorna { t, pronto }: t('passeio.x', vars) -> string (Unity + extras); pronto=false enquanto carrega. */
export function usePasseioTextos() {
  const { locale, registerLocaleData, t: tSite } = useLanguage()
  const idioma = CARREGADORES[locale] ? locale : 'pt'
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    let ativo = true
    CARREGADORES[idioma]().then((m) => {
      if (!ativo) return
      const dados = m.default?.tama || {}
      registerLocaleData(locale, {
        tama: {
          passeio: { ...(dados.passeio || {}), ...(EXTRAS[idioma] || EXTRAS.pt) },
          stats: dados.stats || {},
          economia: dados.economia || {},
        },
      })
      setPronto(true)
    })
    return () => { ativo = false }
  }, [idioma, locale, registerLocaleData])
  const t = useCallback((chave, vars) => tSite(`tama.passeio.${chave}`, vars), [tSite])
  return { t, tSite, pronto }
}
