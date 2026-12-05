import { t } from './campanha.mjs'
import { verificarSave, verificarSlotApagado } from './oraculos.mjs'

export const SLOT_JOGADOR_NOVO = 3
export const SLOTS_NORMAIS = [1, 2, 3]
const nome = texto => ({ name: texto, exact: true })
const botao = (escopo, chave) => escopo.getByRole('button', nome(t(chave)))

export function cartaoSlot(aba, id) {
  return aba.page.locator('.jdb-slot').filter({
    has: aba.page.getByText(t('slotNumero').replace('{n}', id), { exact: true }),
  })
}

async function tocar(aba, alvo) {
  const opcoes = { timeout: 10_000 }
  if (aba.movel) await alvo.tap(opcoes)
  else await alvo.click(opcoes)
}

export async function mostrarSlots(aba) {
  const { page } = aba
  const lista = page.locator('.jdb-slots')
  if (!await lista.isVisible()) {
    await tocar(aba, page.locator('.jdb-titulo-acoes .jdb-preview-principal'))
  }
  await lista.locator('.jdb-slot .jdb-preview-principal:enabled').first().waitFor({ timeout: 10_000 })
  aba.tela = 'slots'
}

export const slotVazio = (aba, id) => cartaoSlot(aba, id).getByText(t('slotVazio'), { exact: true }).isVisible()

export async function apagarSlot(aba, id) {
  const cartao = cartaoSlot(aba, id)
  if (await slotVazio(aba, id)) return false
  await tocar(aba, botao(cartao, 'slotApagar'))
  await tocar(aba, botao(cartao, 'slotConfirmarApagar'))
  await botao(cartao, 'slotNovo').and(aba.page.locator(':enabled')).waitFor({ timeout: 10_000 })
  return true
}

export async function abrirSlot(aba, id) {
  const cartao = cartaoSlot(aba, id)
  const novo = await slotVazio(aba, id)
  await tocar(aba, botao(cartao, novo ? 'slotNovo' : 'continuar'))
  if (novo) {
    const escolha = botao(cartao, 'slotJogarNormal')
    const intro = aba.page.locator('.jdb-intro')
    await escolha.or(intro).first().waitFor({ timeout: 12_000 })
    if (await escolha.isVisible()) await tocar(aba, escolha)
  }
  await aba.page.locator('.jdb-preview:not([data-tela=titulo])').waitFor({ timeout: 12_000 })
}

export async function testarApagarComOutraAba({ navegador, aba, esperar, registrar, denunciar, recarregar, classificarAbortos }) {
  const primeira = await navegador.abrir(aba.movel, aba.context, true)
  let segunda, descartavel
  try {
    await mostrarSlots(primeira)
    for (const id of SLOTS_NORMAIS) {
      if (id === SLOT_JOGADOR_NOVO || !await slotVazio(primeira, id)) continue
      descartavel = id
      break
    }
    if (!descartavel) {
      registrar('Apagar com outra aba · sem slot descartável vazio')
      return
    }
    await abrirSlot(primeira, descartavel)
    // A segunda aba precisa carregar um save já gravado, pelo botão Continuar.
    await primeira.page.waitForFunction(() => !document.querySelector('.jdb-preview-erro'), null, { timeout: 10_000 })
    await esperar(5500)
    const confirmado = primeira.confirmado?.estado
    await recarregar(primeira)
    await mostrarSlots(primeira)
    segunda = await navegador.abrir(aba.movel, aba.context, true)
    await mostrarSlots(segunda)
    if (await slotVazio(segunda, descartavel)) {
      await denunciar(segunda, 'save-nao-criado', 'alta', 'A segunda aba não encontrou o slot recém-criado')
      return
    }
    await abrirSlot(segunda, descartavel)
    const retomado = segunda.confirmado?.estado
    const falhar = (...args) => denunciar(segunda, ...args)
    await classificarAbortos(primeira, verificarSave(confirmado, retomado, falhar), retomado, falhar)
    await primeira.page.bringToFront()
    registrar(`Apagar com outra aba · Apagar → Apagar mesmo no slot ${descartavel}`, primeira)
    if (!await apagarSlot(primeira, descartavel)) {
      await denunciar(primeira, 'save-nao-criado', 'alta', 'O slot sumiu antes de ser apagado pela primeira aba')
      return
    }
    await segunda.page.bringToFront()
    await esperar(11_000)
    try {
      await recarregar(segunda)
      await mostrarSlots(segunda)
      let anotacao
      const vazio = verificarSlotApagado(await slotVazio(segunda, descartavel), descartavel, (...args) => { anotacao = falhar(...args) })
      await anotacao
      // O cartão vazio comprova a exclusão intencional, que substitui a comparação de progresso aqui.
      if (vazio) await classificarAbortos(segunda, true)
    } catch (erro) {
      await falhar('slot-travado-apos-apagar', 'alta', `A segunda aba não conseguiu exibir os slots após a exclusão · ${erro.message.split('\n')[0]}`)
    }
  } finally {
    await navegador.fechar(segunda, true)
    try {
      if (descartavel) {
        await navegador.navegar(primeira)
        await mostrarSlots(primeira)
        await apagarSlot(primeira, descartavel)
      }
    } catch (erro) {
      await denunciar(primeira, 'limpeza-slot', 'média', `Não foi possível limpar o slot ${descartavel} · ${erro.message.split('\n')[0]}`)
    } finally {
      await navegador.fechar(primeira, true)
      if (!aba.page.isClosed()) await aba.page.bringToFront().catch(() => {})
    }
  }
}
