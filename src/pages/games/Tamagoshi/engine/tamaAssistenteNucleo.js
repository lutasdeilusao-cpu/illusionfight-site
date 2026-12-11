// Assistente "O que fazer agora?": regras = TamaJogo.Assistente.cs da Unity. Módulo PURO (fábrica com dependências
// injetadas para o `node --test`; o app usa `tamaAssistente.js`).
// s = estado do store (pets, activeIndex, trabalho, progressoTrabalho, album, missaoRetorno, upgrades, ...).
// ctx = { agora (ms), hoje ('aaaa-mm-dd'), dia (dias da economia), mes (1..12 do álbum) }.
const fora = (p) => Boolean(p && Number(p.voltaEm) > 0)

export function criarAssistente({ regras, C, A, contas, premium, mesDe, dataDe, empregoDoDia, primeiroTurnoPendente, minigames, podeGuiado, limitePasseios, passeiosHoje, possuiAcessorio, destinoConquista }) {
  const tarefa = (tipo, prioridade, destino, { param = null, petUid = null, args = {}, chaves = {} } = {}) => ({
    id: `${tipo}:${param}:${petUid}`, tipo, prioridade, destino, param, petUid, args, chaves,
    urgente: prioridade < regras.urgenteSePrioridadeMenorQue,
  })
  const ativo = (s) => s.pets[s.activeIndex] || null
  const recorte = (s) => s // PodeSair só lê pets/album/trabalho/missaoRetorno/retornosSaida

  function contasVencendo(s, ctx) {
    const d = dataDe(ctx.dia)
    const pagas = s.trabalho.mesContas === mesDe(ctx.dia) ? s.trabalho.contasPagas : 0
    return contas.filter((c, i) => c.dia <= d.dia && (pagas & (1 << i)) === 0)
  }

  function premiumMaisPerto(s) {
    const pet = ativo(s)
    const saldo = s.trabalho.saldo
    return premium.filter((i) => i.preco > saldo && (
      i.tipo === 'acessorio' ? Boolean(pet) && !possuiAcessorio(s.trabalho, pet.criaturaId, i.id)
        : i.tipo === 'movel' ? !(s.decoracoesDesbloqueadas || []).includes(i.id)
          : Boolean(pet) && !fora(pet)
    )).sort((a, b) => a.preco - b.preco)[0] || null
  }

  function urgencias(s, ctx) {
    const lista = []
    const cuidar = s.pets.filter((p) => !fora(p)).map((p) => ({
      pet: p,
      barra: regras.barrasCuidado.map((b) => ({ id: b.id, valor: p[b.campo], limite: b.limite }))
        .filter((b) => b.valor < b.limite).sort((a, b) => a.valor - b.valor)[0],
    })).filter((x) => x.barra).sort((a, b) => a.barra.valor - b.barra.valor)
    for (const x of cuidar) {
      lista.push(tarefa(`cuidar.${x.barra.id}`, regras.prioridades.cuidar, 'Cuidar', { param: x.barra.id, petUid: x.pet.uid, args: { pet: x.pet.apelido || '' } }))
    }
    if (contasVencendo(s, ctx).length) lista.push(tarefa('conta', regras.prioridades.conta, 'Carteira'))
    const emprego = empregoDoDia(s.trabalho, ctx.dia)
    if (!emprego || !s.trabalho.primeiraSessaoPaga || primeiroTurnoPendente(s.trabalho, ctx.dia)) {
      lista.push(tarefa(emprego ? 'emprego' : 'empregoEscolher', regras.prioridades.emprego, 'Empregos', { param: emprego || null }))
    }
    const retorno = s.pets.find((p) => p.retornoPasseioPendente)
    if (s.missaoRetorno?.id || retorno) {
      lista.push(tarefa('missaoRetorno', regras.prioridades.missaoRetorno, 'MissaoRetorno', { petUid: retorno?.uid || s.missaoRetorno?.petUid || null }))
    }
    const entradas = A.CALENDARIO.filter((e) => e.mes === ctx.mes).sort((a, b) => a.preco - b.preco)
    for (const e of entradas) {
      const pet = s.pets.find((p) => A.podeSair(recorte(s), p.uid, e, ctx.mes) === 'ok')
      if (pet) lista.push(tarefa('figurinha', regras.prioridades.figurinha, e.tipo === 'role' ? 'Roles' : 'Ferias', { param: e.id, petUid: pet.uid, chaves: { nome: e.nomeKey } }))
    }
    return lista
  }

  function* sugestoes(s, ctx) {
    const pet = ativo(s)
    const premiumPerto = premiumMaisPerto(s)
    if (premiumPerto && premiumPerto.preco - s.trabalho.saldo <= regras.premiumProximoSeFaltaAte) {
      yield tarefa('premium', regras.prioridades.premium, 'Empregos', { param: empregoDoDia(s.trabalho, ctx.dia) || null, chaves: { item: `tama.trabalho.nome.${premiumPerto.id}` } })
    }
    const parcial = C.defs.filter((d) => !C.desbloqueada(s, d.id)).map((d) => ({ d, p: C.progressoDe(s, d.id, ctx) }))
      .filter((x) => x.p < x.d.meta && x.p * 5 >= x.d.meta * 3).sort((a, b) => b.p / b.d.meta - a.p / a.d.meta)
    for (const { d, p } of parcial) {
      let destino = destinoConquista[d.id] || 'Conquistas'
      if ((d.id === 't_19' || d.id === 't_20') && pet && !fora(pet)) destino = 'Cuidar'
      const cuidar = destino === 'Cuidar'
      yield tarefa('conquista', regras.prioridades.conquista, destino, { param: cuidar ? 'banho' : d.id, petUid: cuidar ? pet.uid : null, args: { a: p, b: d.meta }, chaves: { nome: `tama.conq.${d.id}.nome` } })
    }
    const role = A.CALENDARIO.filter((e) => e.mes === ctx.mes && e.tipo === 'role' && !A.temFigurinha(s.album, e.id) && e.preco > s.trabalho.saldo)
      .sort((a, b) => a.preco - b.preco)[0]
    if (role) yield tarefa('figurinhaFalta', regras.prioridades.figurinhaFalta, 'Roles', { param: role.id, args: { faltam: role.preco - s.trabalho.saldo }, chaves: { nome: role.nomeKey } })
    if (pet && podeGuiado(pet) && passeiosHoje(s) < limitePasseios(s.upgrades) && s.ultimoPasseioGuiadoData !== ctx.hoje) {
      yield tarefa('passeio', regras.prioridades.passeio, 'Passeio', { petUid: pet.uid })
    }
    if (pet && !fora(pet)) {
      for (const g of minigames) {
        if (g.id !== s.ultimoMinigame && pet.energia >= g.custoEnergia) {
          yield tarefa('minigame', regras.prioridades.minigame, 'Minigame', { param: g.id, petUid: pet.uid, chaves: { nome: `tama.minigames.catalogo.${g.id}.nome` } })
        }
      }
    }
    yield tarefa('carinho', regras.prioridades.carinho, 'Carinho', { petUid: pet?.uid || null })
  }

  /** Lista (até `max`) do que fazer agora. Urgências primeiro; sem urgência, UMA sugestão que roda a cada 10 min. */
  function oQueFazerAgora(s, ctx, max = regras.maxTarefas, excluir = null) {
    const u = urgencias(s, ctx)
    if (u.length > 0 || max <= 0) return u.slice(0, max)
    const ult = s.progressoTrabalho
    const intervalo = ctx.agora - (ult.ultimaSugestaoMs || 0)
    for (const t of sugestoes(s, ctx)) {
      if (t.id !== excluir && (intervalo < 0 || intervalo >= regras.intervaloEntreSugestoesMs || t.id !== ult.ultimaSugestaoId)) return [t]
    }
    return [tarefa('carinho', regras.prioridades.carinho, 'Carinho', { petUid: ativo(s)?.uid || null })]
  }

  /** Guarda a sugestão vista (urgências não contam). Devolve o novo progressoTrabalho. */
  function registrarSugestaoVista(p, t, agora) {
    if (!t || t.urgente) return p
    return { ...p, ultimaSugestaoId: t.id, ultimaSugestaoMs: agora }
  }

  return { urgencias, oQueFazerAgora, registrarSugestaoVista, contasVencendo, premiumMaisPerto }
}
