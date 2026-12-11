// Textos da Carteira/Loja Premium. As chaves tama.trabalho.* e tama.empregos.titulo vêm da Unity
// (conteudo/i18n/<idioma>.json); as de tutorial/UI web (tama.trabalho.web.*) ficam aqui em PT/EN/ES.
import { useEffect } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'

const ARQUIVOS = import.meta.glob('../conteudo/i18n/{pt,en,es}.json', { import: 'default' })

const WEB = {
  pt: {
    fechar: 'Fechar', proxima: 'Próxima', anterior: 'Anterior', irLoja: 'Loja Premium', irCarteira: 'Carteira',
    contasVazias: 'Sem contas', petSem: 'Adote um pet para comprar', pagina: 'Página {n} de {total}',
    tutCarteiraTitulo: 'Sua Carteira',
    tutCarteiraCorpo: 'A Mesada (+30 por dia) paga as contas do mês e o Mercado. O Dinheiro de Trabalho vem dos empregos e compra itens da Loja Premium.',
    tutLojaTitulo: 'Loja Premium',
    tutLojaCorpo: 'Aqui só vale Dinheiro de Trabalho. Comidas e banhos duram 48 h, acessórios e móveis ficam para sempre.',
    pular: 'Pular', entendi: 'Entendi',
  },
  en: {
    fechar: 'Close', proxima: 'Next', anterior: 'Previous', irLoja: 'Premium Shop', irCarteira: 'Wallet',
    contasVazias: 'No bills', petSem: 'Adopt a pet to buy', pagina: 'Page {n} of {total}',
    tutCarteiraTitulo: 'Your Wallet',
    tutCarteiraCorpo: 'Allowance (+30 a day) pays the monthly bills and the Market. Work Money comes from jobs and buys Premium Shop items.',
    tutLojaTitulo: 'Premium Shop',
    tutLojaCorpo: 'Only Work Money works here. Meals and baths last 48 h; accessories and furniture are yours for good.',
    pular: 'Skip', entendi: 'Got it',
  },
  es: {
    fechar: 'Cerrar', proxima: 'Siguiente', anterior: 'Anterior', irLoja: 'Tienda Premium', irCarteira: 'Cartera',
    contasVazias: 'Sin cuentas', petSem: 'Adopta una mascota para comprar', pagina: 'Página {n} de {total}',
    tutCarteiraTitulo: 'Tu Cartera',
    tutCarteiraCorpo: 'La Mesada (+30 al día) paga las cuentas del mes y el Mercado. El Dinero de Trabajo viene de los empleos y compra en la Tienda Premium.',
    tutLojaTitulo: 'Tienda Premium',
    tutLojaCorpo: 'Aquí solo vale Dinero de Trabajo. Comidas y baños duran 48 h; accesorios y muebles son tuyos para siempre.',
    pular: 'Omitir', entendi: 'Entendido',
  },
}

/** Registra as chaves da Unity no dicionário e devolve tw(chave, vars) para os textos web. */
export function useTamaEconomiaI18n() {
  const { locale, registerLocaleData, t } = useLanguage()
  useEffect(() => {
    const carregar = ARQUIVOS[`../conteudo/i18n/${locale}.json`] || ARQUIVOS['../conteudo/i18n/pt.json']
    let ativo = true
    carregar().then((d) => {
      if (!ativo) return
      registerLocaleData(locale, { tama: { trabalho: d.tama.trabalho, empregos: { titulo: d.tama.empregos?.titulo } } })
    })
    return () => { ativo = false }
  }, [locale, registerLocaleData])
  const dic = WEB[locale] || WEB.en
  const tw = (k, vars) => {
    let s = dic[k] ?? WEB.pt[k] ?? k
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b)
    return s
  }
  return { t, tw, locale }
}
