import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { calcularCupons, horaLoja, useJogador } from './jogador'
import { compraSimulada, formatarPreco, ROTA_LOJA } from './loja'
import './Cupons.css'

const RELOGIO = 'ldi-store-hora-demo'
function lerDesvio() {
  try {
    const n = Number(sessionStorage.getItem(RELOGIO))
    return Math.abs(n) <= 2 * 86400000 ? n : 0
  } catch { return 0 }
}

// O desvio só existe na aba atual. A hora das ofertas do catálogo não muda.
export function useCupons(conta) {
  const jogador = useJogador()
  const [escolha, escolher] = useState('auto')
  const [desvio, alterar] = useState(lerDesvio)
  const [agora, atualizar] = useState(Date.now)
  const demo = compraSimulada()
  useEffect(() => {
    if (!demo) return
    const tick = () => atualizar(Date.now())
    const id = setInterval(tick, 5000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [demo])
  function simular(h) {
    const real = Date.now()
    const ajuste = h === null ? 0 : h === 24 ? 86400000
      : (h * 60 - horaLoja(real).minutos) * 60000 - real % 60000
    try { sessionStorage.setItem(RELOGIO, String(ajuste)) } catch { /* sessão privada */ }
    alterar(ajuste)
    atualizar(real)
  }
  const calcular = (instante, pedido = conta) => calcularCupons(jogador, pedido, instante + desvio, escolha)
  return demo ? { ...calcular(agora), calcular, escolha, escolher, simular, desvio, jogador, revalidar: () => atualizar(Date.now()) } : null
}

function Bilhete() {
  return <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 6h24v6a4 4 0 0 0 0 8v6H4v-6a4 4 0 0 0 0-8Z" strokeLinejoin="round" />
    <path d="m12 20 8-8" strokeLinecap="round" /><circle cx="12" cy="12" r="1" /><circle cx="20" cy="20" r="1" />
  </svg>
}

export function VitrineCupons({ jogo }) {
  const carteira = useCupons()
  if (!carteira) return null
  return <Carteira carteira={carteira} compacta={Boolean(jogo)} />
}

export function Carteira({ carteira, carrinho = false, compacta = false }) {
  const { t, locale } = useLanguage()
  const ref = useRef(null)
  const { ativo, melhor, escolha, escolher, disponiveis, cupons, hora, desvio, simular, agora, jogador } = carteira
  const dinheiro = n => formatarPreco(n, locale)
  const txt = (k, dados) => t('store.cupons.' + k, dados)
  const valor = c => c.pct ? c.pct + '%' : dinheiro(c.valor)
  const fechar = () => ref.current?.close()
  const aplicar = id => { escolher(id); fechar() }
  const abertos = carrinho ? disponiveis : cupons.filter(c => c.estado === 'livre')
  const outros = cupons.filter(c => c.estado !== 'livre')
  const aguardando = !ativo && escolha !== 'auto' && escolha !== 'nenhum'
  const destaque = carrinho
    ? ativo ? txt('aplicado', { nome: txt(ativo.id), valor: dinheiro(ativo.desconto) })
      : aguardando ? txt('indisponivel') : txt('sem')
    : txt('abertos', { n: disponiveis.length })
  return (
    <div className={`lc${compacta || carrinho ? ' lc--compacta' : ''}`}>
      <button className="lc-abrir" type="button" aria-haspopup="dialog" onClick={() => ref.current.showModal()}>
        <span className="lc-simbolo"><Bilhete /></span>
        <span className="lc-texto">
          <strong>{txt('titulo')}</strong>
          <span>{destaque}{desvio !== 0 && <> · {hora} ({txt('simulada')})</>}</span>
        </span>
        {!compacta && !carrinho && <span className="lc-faixa">{txt('chamada')}</span>}
        <span className="lc-ver">{txt(carrinho ? 'trocar' : 'abrir')} ›</span>
      </button>
      {carrinho && escolha !== 'auto' && melhor && (
        <button className="lc-reset" type="button" onClick={() => escolher('auto')}>{txt('melhor', { valor: dinheiro(melhor.desconto) })}</button>
      )}
      <dialog ref={ref} className="lc-dialog" aria-label={txt('titulo')} onClick={e => { if (e.target === ref.current) fechar() }}>
        <div className="lc-painel">
          <header className="lc-topo">
            <div><small>{txt('beta')}</small><h2>{txt('titulo')}</h2></div>
            <button type="button" aria-label={txt('fechar')} onClick={fechar}>×</button>
          </header>
          <div className="lc-corpo">
            <p>{txt('regra')}</p>
            <div className="lc-tempo">
              <span>{txt(desvio ? 'simulada' : 'brasilia')} <b>{hora}</b></span>
              <details>
                <summary>{txt('relogio')}</summary>
                <div className="lc-horas">
                  {[9, 12, 19, 23, 24, null].map(h => (
                    <button key={String(h)} type="button" onClick={() => simular(h)}>
                      {h === null ? txt('real') : h === 24 ? '+24 h' : String(h).padStart(2, '0') + ':00'}
                    </button>
                  ))}
                </div>
                <small>{txt('escopo')}</small>
              </details>
            </div>
            {carrinho && (
              <div className="lc-modos">
                {['auto', 'nenhum'].map(id => <button key={id} type="button" aria-pressed={escolha === id} onClick={() => aplicar(id)}>{txt(id)}</button>)}
              </div>
            )}
            {[...abertos, ...outros].map(c => {
              const livre = c.estado === 'livre'
              const bloqueado = c.estado === 'bloqueado'
              const aplicado = carrinho && ativo?.id === c.id
              const tempo = Math.max(0, Math.ceil((c.ate - agora) / 60000))
              const progresso = c.id === 'cinema' ? Math.min(3, jogador.cont.trailer || 0) : 0
              const destino = c.missao ? '/desejos' : c.id === 'cinema' ? '/machick-2' : '/buscar?ordem=menor_preco'
              return (
                <article key={c.id} data-cupom={c.id} className={`lc-ticket${livre ? ' livre' : ''}${aplicado ? ' escolhido' : ''}`}>
                  <div className="lc-valor">
                    <strong>{valor(c)}</strong>
                    <small>{txt('desconto')}</small>
                    {c.pct && <small>{txt('teto', { valor: dinheiro(c.teto) })}</small>}
                  </div>
                  <div className="lc-dados">
                    <h3>{txt(c.id)}</h3>
                    <p>{txt(c.id + '_regra', { minimo: dinheiro(c.minimo), inicio: c.inicio, fim: c.fim })}</p>
                    {bloqueado && <p className="lc-avanco">{txt(c.id + '_meta', { n: progresso })}</p>}
                    {livre && c.ate && <p>{txt('restante', { h: Math.floor(tempo / 60), m: tempo % 60 })}</p>}
                    <b>{aplicado ? txt('selecionado') : txt(c.estado, { valor: dinheiro(c.faltam) })}</b>
                    {carrinho && livre && (
                      <button type="button" className="lc-usar" onClick={() => aplicar(aplicado ? 'nenhum' : c.id)}>
                        {aplicado ? txt('retirar') : txt('usar', { valor: dinheiro(c.desconto) })}
                      </button>
                    )}
                    {(bloqueado || (!carrinho && livre) || ['minimo', 'itens'].includes(c.estado)) && (
                      <Link to={ROTA_LOJA + destino} onClick={fechar}>{txt(bloqueado ? 'missao' : 'explorar')} ›</Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
          <footer>
            {carrinho
              ? <button type="button" onClick={fechar}>{txt('voltar', { valor: dinheiro(carteira.total) })}</button>
              : <Link onClick={fechar} to={ROTA_LOJA + '/carrinho'}>{t('store.carrinho.ver')}</Link>}
          </footer>
        </div>
      </dialog>
    </div>
  )
}
