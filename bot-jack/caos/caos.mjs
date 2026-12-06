import { fileURLToPath } from 'node:url'
import { setTimeout as dormir } from 'node:timers/promises'
import { writeFile } from 'node:fs/promises'
import { lerConfig, sortearJornada } from './config.mjs'
import { criarRegistro, criarSorteio } from './registro.mjs'
import { criarNavegador, seletorJogo, trocarDocumento } from './navegador.mjs'
import { acionar, ATALHOS, cliqueVazio, PAD, pontoDoAlvo, rolar, teclaOuControle } from './entradas.mjs'
import { criarCampanha, t } from './campanha.mjs'
import {
  abaNoFundo, alterarTela, celularLento, deslocarRelogio, redeLenta,
  testarCervejas, testarCura, testarMultitoque, testarSaidaDaLuta,
} from './perturbacoes.mjs'
import { apagarSlot, abrirSlot, mostrarSlots, SLOT_JOGADOR_NOVO, SLOTS_NORMAIS, slotVazio, testarApagarComOutraAba } from './slots.mjs'
import {
  alvoTransacao, efeito, observar, resumir, testarEsc, testarTab,
  verificarEstado, verificarJogadorNovo, verificarLuta, verificarSave, verificarSpam, verificarVisual, vigiarProgresso,
} from './oraculos.mjs'

const CONTROLE = ['D-baixo', 'D-direita', 'A', 'B', 'Start']
const TECLAS = ['Tab', 'Shift+Tab', 'Enter', 'Space', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ...ATALHOS]
const CENARIOS_EM_1X = new Set(['relogio', 'ausencia', 'fundo', 'offline', 'lento', 'falhas-supabase'])
const TRANSACOES = [
  ['comprar', 'comprar'], ['equipar', 'equipar'], ['melhorar', 'melhorar'], ['travessia', 'iniciarBatalha'],
  ['travessia', 'iniciarRota'], ['receber', 'receberMissao'], ['viajar', 'ir'],
]
const DIALOGO = '.jdb-ausencia:visible, [role="dialog"]:visible, dialog[open]:visible'
const HORA = 3600_000
const normal = valor => valor?.trim().replace(/\s+/g, ' ') || ''
const regex = texto => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

async function executar(config) {
  const pasta = fileURLToPath(new URL(`./saida/${config.sessao}/`, import.meta.url))
  const registro = criarRegistro(pasta, config)
  const sorteio = criarSorteio(config.semente)
  const jornadaNova = sortearJornada(sorteio, config.caos) === 'jogador-novo'
  const pesosDeRodada = Object.fromEntries(Object.entries(config.caos).filter(([id]) => id !== 'jogador-novo'))
  const marcos = {}
  const abortos = new Map()
  const casosDeCura = new Set(), multitoques = new Set()
  const inicio = Date.now()
  const limite = inicio + config.duracao * 60_000
  const progresso = vigiarProgresso()
  const visitas = new Map()
  const spamTestado = new Map()
  const controle = { tentativas: 0, respondeu: false, registrado: false }
  let aba, navegador, checkpoint
  let slotNormal, limparJornada = false, cenarioDeLuta, prazoDoCenario
  let entrada = 'sessão', pendencia, proximaTentativa = 0, velocidade = config.modo === 'acelerado' ? 600 : 1
  let rodada = 0, interrompida = false, concluiu = false, abriuJogo = false
  const terminou = () => interrompida || Date.now() >= limite
  const cancelar = new AbortController()
  const espera = ms => dormir(Math.min(ms, Math.max(0, limite - Date.now())), undefined, { signal: cancelar.signal })
    .catch(erro => { if (erro.name !== 'AbortError') throw erro })
  const parar = () => { interrompida = true; cancelar.abort() }
  process.once('SIGINT', parar)
  process.once('SIGTERM', parar)

  function acao(mensagem, tab = aba, dispositivo = entrada) {
    registro.log(`#${rodada} [${dispositivo}] [${tab?.tela ?? 'abrindo'}] ${mensagem}`, true)
  }

  async function denunciar(tab, categoria, gravidade, mensagem, detalhes, triagem) {
    const estado = resumir(tab?.estado ?? tab?.ultimoEstado ?? tab?.confirmado?.estado)
    const dados = {
      categoria, gravidade, mensagem, tela: categoria === 'controle-sem-suporte' ? 'jogo' : tab?.tela ?? 'abrindo',
      entrada: tab?.entrada ?? entrada, estado: detalhes ? { ...estado, detalhes } : estado,
      ...(triagem ? { triagem } : {}),
    }
    return registro.anotar(dados, tab ? async caminho => {
      try { await tab.page.screenshot({ path: caminho, timeout: 1700 }) } catch (erro) {
        if (!tab.ultimoPrint) throw erro
        await writeFile(caminho, tab.ultimoPrint)
      }
    } : null)
      .catch(() => {})
  }

  const bug = (categoria, gravidade, mensagem, detalhes) => denunciar(aba, categoria, gravidade, mensagem, detalhes)
  const desativado = alvo => alvo.evaluate(el => el.matches(':disabled,[aria-disabled=true]'))
  const pelaTela = tab => tab.movel ? 'toque' : 'mouse'

  function guardarAborto(tab, mensagem) {
    if (!abortos.has(tab)) abortos.set(tab, [])
    abortos.get(tab).push({ mensagem })
  }

  async function classificarAbortos(tab, saveIntegro, retomado) {
    const escritas = abortos.get(tab)
    abortos.delete(tab)
    for (const { mensagem } of escritas ?? []) {
      // Um PATCH cancelado não confirmou progresso. Compare o estado
      // retomado com o último save aceito, nunca com um escritor perdedor.
      const integro = saveIntegro && Boolean(retomado)
      await denunciar(tab, 'requisicao-falhou', 'média', mensagem, undefined, integro ? 'ruido-provavel' : undefined)
    }
  }

  async function clicar(alvo, tipo, opcoes = {}) {
    const tab = opcoes.tab ?? aba
    const primeira = alvo.first()
    if (!await primeira.count() || !await primeira.isVisible() || await desativado(primeira)) return false
    const nome = await primeira.evaluate(el => el.getAttribute('aria-label') || el.textContent || el.tagName).then(normal)
    if (/^(reiniciar|qa \+|\+100)|próximo horário|simular 1 h/i.test(nome)) return false
    const meio = opcoes.entrada ?? entrada
    const ponteiro = ['toque', 'mouse'].includes(meio)
    const dialogo = tab.page.locator(`${seletorJogo} ${DIALOGO.split(', ').join(', ' + seletorJogo + ' ')}`)
    if (await dialogo.count() && !await primeira.evaluate(el => Boolean(el.closest('[role="dialog"], dialog[open], .jdb-ausencia')))) return false
    let ponto
    if (ponteiro) {
      ponto = await pontoDoAlvo(primeira)
      if (ponto.fora || ponto.bloqueado) {
        await espera(170)
        if (!await primeira.isVisible()) return false
        ponto = await pontoDoAlvo(primeira)
        if (ponto.fora || ponto.bloqueado) {
          acao(`Tentativa de acionar ${nome}`, tab, meio)
          await denunciar(tab, ponto.fora ? 'alvo-fora-da-tela' : 'clique-obstruido', 'média',
            ponto.fora ? `Alvo fora da tela depois de rolar · ${nome}` : `Alvo coberto por ${ponto.sobre} · ${nome}`)
          return false
        }
      }
    }
    const executarClique = async (gesto = opcoes.gesto) => {
      acao(`${gesto ?? 'acionar'} · ${nome}`, tab, meio)
      tab.entrada = meio
      const ok = await acionar(tab, primeira, meio, { ponto, tipo: gesto })
      if (ok) await espera(tipo === 'viajar' ? 400 : 180)
      return ok
    }
    if (opcoes.gesto === 'spam') return spam(primeira, tipo, () => executarClique('spam'))
    if (tipo && pendencia && tab === aba && !opcoes.semGancho &&
      (pendencia !== 'offline' || config.modo !== 'misto' || aba.estado?.velocidade === 1) &&
      (pendencia !== 'spam' || (ponteiro && tipo !== 'viajar'))) {
      const escolhida = pendencia
      pendencia = null
      if (escolhida === 'spam') return spam(primeira, tipo, () => executarClique('spam'))
      if (escolhida === 'offline') return offline(() => executarClique())
      if (escolhida === 'recarga') {
        const ok = await executarClique()
        if (ok) await recarregar()
        return ok
      }
    }
    // Duplo toque em algo que abre e fecha (summary, aria-expanded, aria-pressed) volta ao estado inicial de propósito
    const alterna = await primeira.evaluate((el, duplo) =>
      // Reescolher o lugar já escolhido no mapa não muda nada de propósito
      el.matches('[data-escolhido="true"], [aria-current="location"]') ||
      (duplo && el.matches('summary, [aria-expanded], [aria-pressed]')), opcoes.gesto === 'duplo').catch(() => false)
    const inerte = alterna || opcoes.testar === false || ['hover', 'longo'].includes(opcoes.gesto) ||
      await primeira.evaluate(el => el.getAttribute('aria-pressed') === 'true' && !el.closest('.jdb-ticket'))
    const antes = inerte ? null : await efeito(tab)
    const ok = await executarClique()
    if (!ok || inerte || tab.page.isClosed()) return ok
    if ((await efeito(tab)).efeito === antes.efeito) {
      await espera(850)
      if ((await efeito(tab)).efeito === antes.efeito) {
        await denunciar(tab, 'botao-sem-resposta', 'média', `Botão acionado sem mudança de estado ou feedback · ${nome}`)
      }
    }
    return ok
  }

  async function entrar(tab, deslocamento = 0) {
    const { page } = tab
    tab.entrada = pelaTela(tab)
    await page.locator(seletorJogo).waitFor({ state: 'visible', timeout: 12500 })
    if (deslocamento) await deslocarRelogio(tab, deslocamento)
    await observar(tab)
    if (tab.tela !== 'titulo') return
    if (tab.normal) {
      await clicar(page.locator('.jdb-preview-erro button').first(), null, { tab, entrada: pelaTela(tab), testar: false })
      await mostrarSlots(tab)
      if (jornadaNova && !limparJornada) {
        slotNormal = SLOT_JOGADOR_NOVO
        acao(`Jogador novo · preparar o slot normal ${slotNormal}`, tab)
        await apagarSlot(tab, slotNormal)
        limparJornada = true
      }
      if (!slotNormal) {
        for (const id of SLOTS_NORMAIS) {
          if (!await slotVazio(tab, id)) { slotNormal = id; break }
        }
        slotNormal ??= SLOTS_NORMAIS[0]
      }
      await abrirSlot(tab, slotNormal)
      await observar(tab)
      if (jornadaNova && !marcos.inicio) {
        for (let i = 0; i < 40 && !salvo(tab) && !terminou(); i++) await espera(250)
        const estado = salvo(tab)
        if (estado) marcos.inicio = verificarJogadorNovo(estado, bug) ? 'confirmado' : 'inválido'
        else if (!terminou()) await bug('save-nao-criado', 'alta', 'O novo jogo abriu, mas o slot normal não teve um save confirmado')
      }
      return
    }
    const titulo = page.locator('.jdb-titulo-acoes')
    const botao = titulo.getByRole('button', { name: t('modoAcelerado'), exact: true })
    for (let i = 0; i < 3 && !terminou(); i++) {
      const repeticao = page.locator('.jdb-preview-erro button:visible')
      if (await repeticao.isVisible()) await clicar(repeticao, null, { tab, entrada: pelaTela(tab), testar: false })
      await botao.and(page.locator('button:enabled')).waitFor({ state: 'visible', timeout: 6500 })
      acao('Abrir slot acelerado', tab, pelaTela(tab))
      if (tab.movel) await botao.tap()
      else await botao.click()
      try {
        await page.locator(`${seletorJogo}:not([data-tela=titulo])`).waitFor({ state: 'visible', timeout: 8000 })
        await observar(tab)
        return
      } catch (erro) { if (i === 2) throw erro }
    }
  }

  function salvo(tab = aba) {
    return tab?.confirmado?.estado ?? null
  }

  async function compararRetomada(antes, localAnterior, tab = aba, origem = tab) {
    let vivo = await observar(tab)
    if (!vivo && !salvo(tab)) {
      for (let i = 0; i < 12 && !vivo && !salvo(tab) && !terminou(); i++) {
        await espera(220)
        vivo = await observar(tab)
      }
    }
    const depois = vivo ?? salvo(tab)
    const falhar = (categoria, gravidade, mensagem, detalhes) => denunciar(tab, categoria, gravidade, mensagem, detalhes)
    await classificarAbortos(origem, verificarSave(antes, depois, falhar), depois)
    if (localAnterior && depois && localAnterior.segundos > depois.segundos + 1 && (!antes || localAnterior.segundos > antes.segundos)) {
      registro.log(`Retomada · estado em memória ${localAnterior.segundos}s, retomado ${depois.segundos}s, último save confirmado ${antes?.segundos ?? '?'}s`)
    }
  }

  async function reabrir(movel = aba.movel, milissegundos = 0, deslocamento = 0, referencia = salvo() ?? checkpoint) {
    const local = aba.estado
    const anterior = aba
    acao(milissegundos ? `Fechar a aba por ${milissegundos / 1000}s no mesmo slot` :
      `Abrir o mesmo slot em outra aba (${movel ? 'toque 390×844' : 'desktop 1366×768'})`)
    if (milissegundos || movel === anterior.movel) {
      await navegador.fechar(anterior, true)
      await espera(milissegundos)
      if (terminou()) return
      aba = await navegador.abrir(movel, anterior.context, anterior.normal)
    } else {
      await navegador.fechar(anterior)
      aba = await navegador.abrir(movel, undefined, anterior.normal)
    }
    await entrar(aba, deslocamento)
    await compararRetomada(referencia, local, aba, anterior)
  }

  async function recarregar() {
    const antes = salvo() ?? checkpoint
    const local = aba.estado
    acao('Recarregar a página (F5)')
    await trocarDocumento(aba, () => aba.page.reload({ waitUntil: 'domcontentloaded' }))
    await entrar(aba)
    await compararRetomada(antes, local)
  }

  async function ajustarVelocidade(alvo) {
    if (aba.normal) return true
    const page = aba.page
    for (let i = 0; i < 8 && !terminou(); i++) {
      const e = await observar(aba)
      if (!e || e.velocidade === alvo) return true
      const direto = page.locator('.jdb-preview-velocidades').getByRole('button', { name: `${alvo}×`, exact: true })
      const botao = await direto.isVisible() ? direto : page.locator('.jdb-qa button').first()
      if (!await clicar(botao, null, { entrada: pelaTela(aba), testar: false })) break
    }
    return (await observar(aba))?.velocidade === alvo
  }

  function candidatos() {
    const permitidos = aba.page.locator(`${seletorJogo} :is(button, [role="button"], summary, input[type=checkbox]):visible`)
      .filter({ hasNotText: /^(Reiniciar|QA \+|\+100|Avançar para o próximo horário|Jornada acelerada|English|Español)/i })
    return permitidos.and(aba.page.locator(':not(:disabled):not([aria-disabled=true]):not(.jdb-qa button):not(.jdb-preview-velocidades button)'))
  }

  async function escolherAlvo(lista) {
    const total = await lista.count()
    return total ? lista.nth(sorteio.inteiro(0, total - 1)) : null
  }

  async function transacao() {
    const misturados = TRANSACOES.map(([tipo, chave]) => ({ tipo, chave, ordem: sorteio.numero() }))
      .sort((a, b) => (spamTestado.get(a.tipo) ?? 0) - (spamTestado.get(b.tipo) ?? 0) || a.ordem - b.ordem)
    for (const { tipo, chave } of misturados) {
      const botao = aba.page.getByRole('button', { name: new RegExp('^' + regex(t(chave)) + '(?:$|[ ·+])', 'i') })
      const opcoes = tipo === 'comprar' ? botao.or(aba.page.locator('.jdb-preview-linha button')) : botao
      const alvo = await escolherAlvo(candidatos().and(opcoes))
      if (alvo) return { tipo, alvo }
    }
    return null
  }

  async function spam(alvo, tipo, efetuar) {
    const antes = await observar(aba)
    const dados = await alvoTransacao(alvo)
    acao(`Spam de 10 ativações rápidas no mesmo ponto · ${dados.nome}`)
    const ok = await efetuar()
    if (!ok) return false
    spamTestado.set(tipo, (spamTestado.get(tipo) ?? 0) + 1)
    await espera(350)
    const depois = await observar(aba)
    verificarEstado(depois, bug)
    verificarSpam(antes, depois, dados, t, bug, tipo)
    return true
  }

  async function offline(agir) {
    if (limite - Date.now() < 6000) return agir?.()
    const antes = salvo() ?? checkpoint
    const memoria = await observar(aba)
    const duracao = sorteio.inteiro(5, 60) * 1000
    acao(`Rede offline por ${duracao / 1000}s · ação e autosave durante a queda`)
    await navegador.offline(aba, true)
    const ate = Date.now() + duracao
    let ok
    try {
      ok = await agir?.()
      await espera(Math.max(0, ate - Date.now()))
    } finally {
      await navegador.offline(aba, false)
    }
    if (terminou()) return ok
    acao('Rede voltou · observar a retomada')
    await espera(900)
    await clicar(aba.page.locator('.jdb-preview-erro button').first(), null, { entrada: pelaTela(aba), testar: false })
    await compararRetomada(antes, memoria)
    verificarSave(memoria, aba.estado, bug)
    await espera(5500)
    await recarregar()
    return ok
  }

  async function navegacao() {
    const { page } = aba
    const escolha = sorteio.escolher(['doca', 'doca', 'direta', 'historico', 'opcoes'])
    if (escolha === 'doca') {
      const botoes = page.locator('.jdb-doca button:not([aria-pressed=true]):visible')
      const nomes = await botoes.evaluateAll(lista => lista.map(el => el.getAttribute('aria-label')))
      const ordem = nomes.map((nome, i) => ({ i, peso: (visitas.get(nome) ?? 0) + sorteio.numero() })).sort((a, b) => a.peso - b.peso)
      if (ordem.length) await clicar(botoes.nth(ordem[0].i))
      return
    }
    if (escolha === 'opcoes') {
      await clicar(page.getByRole('button', { name: t('opcoes'), exact: true }))
      return
    }
    const antes = salvo() ?? checkpoint
    const local = aba.estado
    if (escolha === 'historico') {
      acao('Abrir o catálogo e usar Voltar e Avançar do navegador')
      const esperaDoDocumento = { waitUntil: 'domcontentloaded' }
      await trocarDocumento(aba, () => page.goto(config.base + '/pt/games', esperaDoDocumento))
      await trocarDocumento(aba, () => page.goBack(esperaDoDocumento))
      await entrar(aba)
      await trocarDocumento(aba, () => page.goForward(esperaDoDocumento))
      await trocarDocumento(aba, () => page.goBack(esperaDoDocumento))
    } else {
      const alias = sorteio.numero() < 0.5
      acao(`Abrir pela URL ${navegador.urlJogo(alias, aba.normal)}`)
      await navegador.navegar(aba, alias)
    }
    await entrar(aba)
    await compararRetomada(antes, local)
  }

  async function comandos() {
    const { page } = aba
    if (entrada === 'controle' || entrada === 'teclado') {
      const opcoes = entrada === 'controle' ? Object.keys(PAD) : TECLAS
      if (entrada === 'teclado' && await page.locator(DIALOGO).count()) {
        acao('Escape no diálogo')
        await testarEsc(aba, bug)
        return
      }
      if (entrada === 'controle' && !controle.respondeu && !controle.registrado &&
        !await page.locator(DIALOGO).count() && await page.locator('.jdb-doca button:visible').count() >= 2) {
        acao('Sondar controle · D-pad, A, B e Start na doca')
        for (const comando of CONTROLE) {
          const antes = await efeito(aba)
          await teclaOuControle(aba, entrada, comando)
          const depois = await efeito(aba)
          if (antes.tela !== depois.tela || antes.foco !== depois.foco) controle.respondeu = true
        }
        if (!controle.respondeu && ++controle.tentativas >= 2) {
          controle.registrado = true
          await bug('controle-sem-suporte', 'média', 'Jogo sem resposta ao controle')
        }
      }
      const comando = sorteio.escolher(opcoes)
      if (['Enter', 'Space'].includes(comando) || (comando === 'A' && controle.respondeu)) {
        const foco = page.locator(`${seletorJogo} :is(button, [role="button"], summary):focus`)
        if (await foco.count()) {
          await clicar(foco, null, { gesto: comando === 'Space' ? 'espaco' : 'normal' })
          return
        }
      }
      acao(`Pressionar ${comando}`)
      await teclaOuControle(aba, entrada, comando)
      return
    }
    const gestos = entrada === 'toque' ? ['normal', 'normal', 'duplo', 'longo', 'rolar'] : ['normal', 'duplo', 'hover', 'rolar']
    const gesto = sorteio.escolher(gestos)
    if (gesto === 'rolar') {
      const direcao = sorteio.escolher([-1, 1])
      acao(direcao > 0 ? 'Rolar para baixo' : 'Rolar para cima')
      return rolar(aba, entrada, direcao)
    }
    const alvo = await escolherAlvo(candidatos())
    if (alvo) await clicar(alvo, null, { gesto })
  }

  async function duasAbas() {
    const primeira = aba
    const antes = salvo() ?? checkpoint
    acao('Duas abas no mesmo slot · observar dois ciclos de autosave')
    const segunda = await navegador.abrir(aba.movel, aba.context, aba.normal)
    try {
      await entrar(segunda)
      await espera(10_500)
      const a = primeira.confirmado
      const b = segunda.confirmado
      if (a?.escrita && b?.escrita && a.slot === b.slot && a.revision === b.revision &&
        (!antes || a.estado.segundos >= antes.segundos)) {
        await bug('save-concorrente', 'alta', 'Duas abas gravaram a mesma revisão do save')
      }
      const maisRecente = !a || (b && b.revision > a.revision) ? b : a
      checkpoint = maisRecente?.estado ?? antes
    } finally {
      await navegador.fechar(segunda, true)
      await primeira.page.bringToFront().catch(() => {})
    }
    if (!terminou()) await reabrir(aba.movel, 0, 0, checkpoint)
  }

  async function perturbar(tipo) {
    const { page } = aba
    const clique = (alvo, tipo, opcoes) => clicar(alvo, tipo, { entrada: pelaTela(aba), semGancho: true, ...opcoes })
    const campanha = criarCampanha(aba, clique)
    const cenario = { aba, clicar: clique, esperar: espera, falhar: bug, registrar: acao, campanha }
    if (tipo === 'apagar-com-outra-aba') {
      return testarApagarComOutraAba({
        ...cenario, navegador, denunciar, classificarAbortos,
        recarregar: tab => trocarDocumento(tab, () => tab.page.reload({ waitUntil: 'domcontentloaded' })),
      })
    }
    if (tipo === 'multitoque') return testarMultitoque(cenario, multitoques)
    if (tipo === 'sair-no-meio-da-luta') return testarSaidaDaLuta(cenario)
    if (tipo === 'cura') return testarCura(cenario, casosDeCura)
    if (tipo === 'cervejas') return testarCervejas(cenario, sorteio.numero() < .5)
    const agir = async () => {
      const alvo = await transacao()
      if (alvo) await clicar(alvo.alvo, alvo.tipo, { semGancho: true })
      else await comandos()
    }
    if (tipo === 'explorar') return comandos()
    if (tipo === 'navegacao') return navegacao()
    if (tipo === 'spam') {
      if (!['toque', 'mouse'].includes(entrada)) {
        pendencia = 'spam'
        return comandos()
      }
      const alvo = await transacao()
      if (!alvo || alvo.tipo === 'viajar') {
        pendencia = 'spam'
        return comandos()
      }
      return clicar(alvo.alvo, alvo.tipo, { semGancho: true, gesto: 'spam' })
    }
    if (tipo === 'recarga' || tipo === 'offline') {
      if (tipo === 'offline' && config.modo === 'misto' && !await ajustarVelocidade(1)) return
      const alvo = await transacao()
      if (alvo) {
        pendencia = tipo
        return clicar(alvo.alvo, alvo.tipo)
      }
      if (tipo === 'recarga' && (aba.tela === 'batalha' || aba.estado?.batalha || Object.values(aba.estado?.rotas ?? {}).some(r => r.proximo))) {
        return recarregar()
      }
      if (tipo === 'offline') return offline(agir)
      pendencia = 'recarga'
      return navegacao()
    }
    if (tipo === 'lento') {
      acao('Rede lenta via CDP · 950ms e 45/20 kB/s')
      return redeLenta(aba, async () => { await agir(); await espera(6500) })
    }
    if (tipo === 'celular-lento') {
      acao('Celular fraco · CPU 6x mais lenta + rede 3G')
      return celularLento(aba, async () => { await agir(); await espera(6500); await verificarLuta(aba, bug) })
    }
    if (tipo === 'idioma') {
      // Jogador troca o idioma do site no meio do jogo: nada pode quebrar nem ficar sem tradução
      const lingua = sorteio.escolher(['en', 'es', 'pt'])
      acao(`Trocar idioma para ${lingua} no meio do jogo`)
      const antes = salvo()
      await aba.page.evaluate(l => { localStorage.setItem('ldi-locale', l); localStorage.setItem('locale', l) }, lingua)
      await trocarDocumento(aba, () => aba.page.goto(aba.page.url().replace(/\/(pt|en|es)\//, `/${lingua}/`))).catch(() => {})
      await espera(3500)
      const cru = await aba.page.evaluate(() => [...document.querySelectorAll('.jdb-preview *')]
        .map(el => el.childNodes.length === 1 && el.firstChild.nodeType === 3 ? el.textContent.trim() : '')
        .filter(t => /^[a-z]+[A-Z][A-Za-z]+$/.test(t)).slice(0, 8)).catch(() => [])
      for (const chave of cru) await bug('texto-sem-traducao', 'média', `Chave de texto crua na tela em ${lingua} · ${chave}`)
      return compararRetomada(antes, aba.estado)
    }
    if (tipo === 'falhas-supabase') {
      acao('Supabase · abortar aleatoriamente 40% das chamadas REST')
      const restaurar = await navegador.interromperSupabase(aba, criarSorteio(`${config.semente}:rede:${rodada}`))
      try { await agir(); await espera(11_000) } finally { await restaurar() }
      return
    }
    if (tipo === 'fundo') {
      const antes = salvo()
      const duracao = sorteio.inteiro(6, 24)
      acao(`Aba no fundo e congelada por ${duracao}s`)
      await abaNoFundo(aba, () => espera(duracao * 1000))
      return compararRetomada(antes, aba.estado)
    }
    if (tipo === 'reabrir') return reabrir()
    if (tipo === 'duas-abas') return duasAbas()
    if (tipo === 'relogio') {
      const antes = await observar(aba)
      try {
        for (const sinal of sorteio.numero() < .5 ? [-1, 1] : [1, -1]) {
          const horas = sinal * sorteio.inteiro(2, 24)
          const inicioDoSalto = Date.now()
          const segundosAntes = aba.estado?.segundos
          acao(`Deslocar Date em ${horas}h e simular retorno à aba`)
          await deslocarRelogio(aba, horas * HORA)
          await espera(1800)
          await compararRetomada(antes, null)
          const toleravel = Math.ceil((Date.now() - inicioDoSalto) / 1000) * (aba.estado?.velocidade ?? 1) + 2
          if (segundosAntes !== undefined && aba.estado?.segundos > segundosAntes + toleravel) {
            await bug('relogio-do-jogo', 'alta', 'Alterar o relógio local acelerou indevidamente o relógio do jogo',
              { horas, segundosAntes, segundosDepois: aba.estado.segundos })
          }
        }
      } finally { await deslocarRelogio(aba, 0) }
      return
    }
    if (tipo === 'ausencia') {
      const horas = sorteio.inteiro(2, 12)
      const segundos = sorteio.inteiro(65, 140)
      acao(`Ausência com a aba fechada por até ${segundos}s e retorno com o relógio local ${horas}h à frente`)
      await reabrir(aba.movel, segundos * 1000, horas * HORA)
      if (!terminou()) await deslocarRelogio(aba, 0)
      return
    }
    if (tipo === 'tela') {
      const ajuste = sorteio.escolher(['girar', 'redimensionar', 'zoom'])
      acao(`Tela · ${ajuste}`)
      return alterarTela(aba, ajuste, async () => {
        await espera(250)
        await verificarVisual(aba, bug)
        await verificarLuta(aba, bug)
      })
    }
    if (tipo === 'acessibilidade') {
      acao('Verificar foco visível, navegação por Tab e Escape', aba, 'teclado')
      aba.entrada = 'teclado'
      await testarTab(aba, bug, texto => acao(texto, aba, 'teclado'))
      await testarEsc(aba, bug)
      return
    }
    if (!['mouse', 'toque'].includes(entrada)) return comandos()
    const desabilitado = seletorJogo + ' :is(button:disabled,[aria-disabled=true]):visible'
    const alvo = await escolherAlvo(page.locator(desabilitado))
    const escolha = sorteio.escolher(['vazio', 'segurar', 'desabilitado'])
    if (escolha === 'segurar') {
      const botao = await escolherAlvo(candidatos())
      if (botao) await clicar(botao, null, { gesto: 'longo' })
    } else if (alvo && escolha === 'desabilitado') {
      const antes = await efeito(aba)
      const ponto = await pontoDoAlvo(alvo)
      if (ponto.fora || ponto.bloqueado) return
      acao('Pressionar um controle desabilitado')
      await acionar(aba, alvo, entrada, { ponto })
      if ((await efeito(aba)).efeito !== antes.efeito) {
        await bug('controle-desabilitado', 'média', 'Um controle desabilitado alterou o jogo')
      }
    } else {
      const longo = sorteio.numero() < .5
      acao(longo ? 'Segurar em área vazia' : 'Tocar em área vazia')
      await cliqueVazio(aba, entrada, longo)
    }
  }

  async function tabelaDeVelocidade() {
    if (config.modo !== 'misto') return
    const agora = Date.now()
    if (proximaTentativa && agora < proximaTentativa) return
    velocidade = !proximaTentativa || velocidade === 600 ? 1 : 600
    proximaTentativa = agora + (velocidade === 1 ? 65_000 : 130_000)
    acao(`Bloco de jogo em ${velocidade}×`)
  }

  try {
    registro.log(`Início · semente=${config.semente} · modo=${config.modo} · duração=${config.duracao} min`)
    if (jornadaNova) registro.log(`Jogador novo · slot normal ${SLOT_JOGADOR_NOVO}`)
    registro.log(`Pesos · ${JSON.stringify({ entradas: config.entradas, caos: config.caos })}`)
    navegador = criarNavegador(config, registro, denunciar, guardarAborto)
    let falhasSeguidas = 0
    while (!terminou()) {
      try {
        entrada = sorteio.peso(config.entradas)
        if (!aba || aba.falha || aba.page.isClosed()) {
          // Recupera a autenticação do contexto guardado em memória e reabre o mesmo slot.
          const antigo = aba
          checkpoint = salvo(antigo) ?? checkpoint
          await navegador.fechar(antigo)
          aba = await navegador.abrir(antigo?.movel ?? entrada !== 'mouse', undefined, jornadaNova || config.modo === 'real')
          await entrar(aba)
          abriuJogo = true
          await compararRetomada(checkpoint, antigo?.estado, aba, antigo ?? aba)
        }
        rodada++
        aba.entrada = entrada
        const emIntroducao = jornadaNova && !(marcos.carvao && marcos.desfecho && marcos.compraConfirmada)
        let tipo = cenarioDeLuta ?? (!emIntroducao && sorteio.numero() < 0.43 ? sorteio.peso(pesosDeRodada) : null) ?? 'campanha'
        if (config.modo === 'misto' && velocidade === 600 && CENARIOS_EM_1X.has(tipo)) {
          tipo = 'campanha'
        }
        const fazerCaos = tipo !== 'campanha'
        const precisaToque = entrada === 'toque' || tipo === 'multitoque'
        const testarDesktop = entrada === 'mouse' && aba.movel && fazerCaos && !['offline', 'multitoque'].includes(tipo) && sorteio.numero() < 0.17
        if (!cenarioDeLuta && !emIntroducao && ((precisaToque && !aba.movel) || testarDesktop)) {
          await reabrir(precisaToque)
        }
        if (terminou()) break
        aba.entrada = entrada
        await observar(aba)
        if (!aba.normal) await tabelaDeVelocidade()
        const emLuta = ['cura', 'sair-no-meio-da-luta', 'multitoque'].includes(tipo)
        const acertouVelocidade = await ajustarVelocidade(emLuta ? 1 : velocidade)
        const antesDaRodada = await observar(aba) ?? salvo()
        if (acertouVelocidade || config.modo !== 'misto' || !CENARIOS_EM_1X.has(tipo)) {
          acao(tipo)
          if (emLuta && acertouVelocidade) {
            if (!cenarioDeLuta) {
              prazoDoCenario = Date.now() + 150_000
              if (tipo === 'cura' && casosDeCura.size === 3) casosDeCura.clear()
            }
            cenarioDeLuta = tipo
            if (await perturbar(tipo) || Date.now() >= prazoDoCenario) {
              if (Date.now() >= prazoDoCenario) acao(`Janela de ${tipo} encerrada · condições disponíveis já exercitadas`)
              cenarioDeLuta = null
            }
          } else if (fazerCaos && !emLuta) await perturbar(tipo)
          else {
            const campanha = criarCampanha(aba, emIntroducao ?
              (alvo, tipo, opcoes) => clicar(alvo, tipo, { entrada: pelaTela(aba), semGancho: true, ...opcoes }) : clicar)
            if (emIntroducao) await campanha.inicioDeJornada(rodada, marcos)
            else await campanha.passo(rodada)
          }
        }
        if (terminou()) break
        if (aba.falha || aba.page.isClosed()) throw new Error('A aba foi encerrada durante a ação')
        if (!await aba.page.locator(seletorJogo).isVisible()) {
          await verificarVisual(aba, bug)
          await verificarLuta(aba, bug)
          acao('Retornar ao jogo após sair da rota')
          await navegador.navegar(aba)
        }
        await entrar(aba)
        const atual = await observar(aba)
        if (salvo()) checkpoint = salvo()
        const estado = atual ?? salvo()
        if (marcos.compra && !marcos.compraConfirmada) {
          const confirmou = salvo()?.ultimaTransacao > marcos.compra.transacao
          marcos.compraConfirmada = confirmou && salvo().estoqueCura.cafe === marcos.compra.antes + 1
          if (confirmou && !marcos.compraConfirmada) {
            await bug('primeira-compra-cura', 'alta', 'A primeira compra de café não acrescentou exatamente uma unidade ao estoque')
            delete marcos.compra
          } else if (!confirmou && Date.now() >= marcos.compra.prazo) {
            await bug('primeira-compra-cura', 'alta', 'A primeira compra de café não apareceu no save confirmado')
            delete marcos.compra
          }
        }
        concluiu ||= Boolean(estado?.concluidas.festa)
        verificarEstado(estado, bug, antesDaRodada)
        progresso(estado, bug)
        if (aba.tela) visitas.set(t(aba.tela), (visitas.get(t(aba.tela)) ?? 0) + 1)
        await verificarVisual(aba, bug)
        await verificarLuta(aba, bug)
        if (!aba.ultimoPrint || rodada % 5 === 0) {
          aba.ultimoPrint = await aba.page.screenshot({ timeout: 1000 }).catch(() => aba.ultimoPrint)
        }
        falhasSeguidas = 0
        await espera(450)
      } catch (erro) {
        const mensagem = String(erro.message).split('\n')[0]
        registro.log(`Interrupção na rodada ${rodada} · ${mensagem}`)
        if (terminou()) break
        const caiu = !aba || aba.falha || aba.page.isClosed() || /Target page, context or browser has been closed|crashed|Session closed/i.test(mensagem)
        if (caiu || ++falhasSeguidas >= 3) {
          if (aba) {
            if (caiu) await denunciar(aba, 'navegador-caiu', 'alta', 'A aba do jogo caiu')
            checkpoint = salvo(aba) ?? checkpoint
            await navegador.fechar(aba)
            aba = null
          }
          acao('Recuperação · tentar abrir a jornada novamente')
          await espera(2500)
        }
      }
    }
  } catch (erro) {
    process.exitCode = 1
    registro.log(`Falha de execução · ${String(erro.message).split('\n')[0]}`)
  } finally {
    if (!abriuJogo && !interrompida) process.exitCode = 1
    if (limparJornada) {
      let limpeza
      try {
        await navegador.fechar(aba)
        limpeza = await navegador.abrir(true, undefined, true)
        await mostrarSlots(limpeza)
        await apagarSlot(limpeza, SLOT_JOGADOR_NOVO)
        acao(`Jogador novo · slot ${SLOT_JOGADOR_NOVO} vazio após a limpeza`, limpeza)
      } catch (erro) {
        process.exitCode = 1
        await denunciar(limpeza ?? aba, 'limpeza-slot', 'alta', `Falha ao limpar o slot normal ${SLOT_JOGADOR_NOVO} · ${erro.message.split('\n')[0]}`)
      }
      registro.log(`Jogador novo · início ${marcos.inicio ?? 'pendente'} · tutorial ${marcos.tutorial ? 'visto' : 'pendente'} · Carvão ${marcos.carvao ? 'encontrado' : 'pendente'} · primeira cura ${marcos.compraConfirmada ? 'comprada' : 'pendente'}`)
    }
    process.removeListener('SIGINT', parar)
    process.removeListener('SIGTERM', parar)
    await navegador?.parar()?.catch(() => {})
    for (const tab of abortos.keys()) await classificarAbortos(tab, false)
    await registro.descarregar()
    await registro.terminar(`FIM · ${interrompida ? 'interrompida' : process.exitCode ? 'falhou' : 'duração atingida'} · ${rodada} rodada(s) · festa ${concluiu ? 'alcançada' : 'pendente'}`)
  }
}

try {
  await executar(lerConfig())
} catch (erro) {
  console.error(erro.message)
  process.exitCode = 1
}
