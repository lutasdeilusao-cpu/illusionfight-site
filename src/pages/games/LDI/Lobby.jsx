// Tela de título do Lendas (no lugar do lobby com cara de site): tela cheia,
// sem o menu do site, Marelia à noite com o LDI aceso no céu, "aperte qualquer
// botão" e o menu de jogo — Continuar / Nova jornada / Jornadas / Voltar.
// Tudo navegável por toque, teclado e controle (controle/lendasControle.js).
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../../../context/AuthContext'
import { useLanguage } from '../../../context/LanguageContext'
import { useReader } from '../../../context/ReaderContext'
import { useEventos } from '../../../context/EventosContext'
import { useLendasStore, listarSaves, apagarSave, marcarInicio, limparInicio } from './store/useLendasStore'
import { veiaPorId, romano } from './data/veias'
import { useModoControle, useNavegacaoLendas, focarPrimeiro } from './controle/lendasControle'
import PainelCelular, { noComputador } from '../../../lib/ldiController/PainelCelular'
import { useController } from '../../../lib/ldiController/host'
import fundo from './assets/ui/titulo-fundo.webp'
import Opcoes from './components/Opcoes'
import { arteDe } from './components/Narrativa'
import './Lendas.css'
import './styles/kit.css'
import './styles/titulo.css'
import { logoDoJogo } from './logo'

export default function Lobby() {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { setReaderMode } = useReader()
  const { registrarEvento } = useEventos()
  const { novoJogo, carregar } = useLendasStore()
  const modo = useModoControle()
  const [saves, setSaves] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [nome, setNome] = useState('')
  // 'aperte' (a capa) → 'menu' (o sumário) → 'nome' | 'jornadas'
  // Voltando do jogo sem jornada carregada, abre direto no sumário (não na capa).
  const [tela, setTela] = useState(location.state?.menu ? 'menu' : 'aperte')
  const [opcoes, setOpcoes] = useState(false)
  useNavegacaoLendas()

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])
  useEffect(() => {
    if (!user) return
    setCarregando(true)
    listarSaves(user.id).then(d => { setSaves(d); setCarregando(false) })
  }, [user])

  // Primeiro toque/clique/tecla/botão em qualquer lugar abre o menu.
  useEffect(() => {
    if (tela !== 'aperte') return
    const abrir = () => setTela('menu')
    const tecla = e => { if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return; e.preventDefault(); setTela('menu') }
    window.addEventListener('pointerup', abrir)
    window.addEventListener('keydown', tecla)
    return () => { window.removeEventListener('pointerup', abrir); window.removeEventListener('keydown', tecla) }
  }, [tela])
  // Cada menu nasce com o seletor no primeiro botão; Esc/B volta um nível.
  useEffect(() => {
    if (tela === 'aperte' || tela === 'nome') return
    const tm = setTimeout(() => focarPrimeiro(), 420)
    return () => clearTimeout(tm)
  }, [tela, carregando])
  useEffect(() => {
    const h = e => {
      if (e.key !== 'Escape' || tela === 'aperte' || tela === 'menu' || opcoes) return
      e.preventDefault(); setTela('menu')
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [tela, opcoes])

  const ultima = saves.find(s => s.status === 'ativo')
  const comecar = e => {
    e.preventDefault()
    const nomeFinal = nome.trim() || t('games.ldi.lobby.nome_padrao')
    marcarInicio(nomeFinal)
    novoJogo(nomeFinal, user?.id || null)
    registrarEvento('lendas_personagem', 'Criou personagem em Lendas', 1)
    navigate('/games/ldi/game')
  }
  const continuar = s => { limparInicio(); carregar(s, user.id); navigate('/games/ldi/game') }
  const apagar = async s => {
    if (!window.confirm(t('games.ldi.lobby.apagar_confirmar'))) return
    if (await apagarSave(s.id)) setSaves(l => l.filter(x => x.id !== s.id))
  }

  const celular = useController()
  const [painelCelular, setPainelCelular] = useState(false)

  const quadro = (qa, arte, rotulo, onClick, extra = '') => (
    <button type="button" className={`ld-sq${extra}`} data-qa={qa} onClick={onClick}>
      {arte && <img src={arte} alt="" draggable="false" />}
      <span className="ld-sq__legenda">{rotulo}</span>
    </button>
  )

  return (
    <div className="ld-titulo" style={{ '--titulo-fundo': `url(${fundo})` }}>
      {painelCelular && <PainelCelular onFechar={() => setPainelCelular(false)} />}
      <AnimatePresence mode="wait">
        {tela === 'aperte' ? (
          // A CAPA da revista: cabeçalho, número, selo e o balão "aperte"
          <motion.div key="capa" className="ld-capa" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ rotateY: -100, opacity: 0, transition: { duration: 0.55, ease: [0.55, 0, 0.75, 0.3] } }}>
            <header className="ld-capa__cabeca">
              <span className="ld-capa__num">Nº 1</span>
              <h1><img className="ld-capa__logo" src={logoDoJogo(locale)} alt={t('games.ldi.titulo')} /></h1>
              <span className="ld-capa__selo">{t('games.ldi.sub')}</span>
            </header>
            <span className="ld-capa__preco">{t('games.ldi.titulo_tela.gratis')}</span>
            <motion.p className="ld-capa__balao" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6, type: 'spring', stiffness: 260, damping: 12 }}>
              {t(modo === 'toque' ? 'games.ldi.titulo_tela.toque' : 'games.ldi.titulo_tela.aperte')}
            </motion.p>
          </motion.div>
        ) : (
          // O SUMÁRIO: a página que abre depois da capa, cada opção é um quadro
          <motion.section key="sumario" className="ld-sumario" initial={{ rotateY: 80, opacity: 0 }} animate={{ rotateY: 0, opacity: 1, transition: { duration: 0.45 } }}>
            <p className="ld-sumario__legenda">{t('games.ldi.titulo')} · {t('games.ldi.titulo_tela.sumario')}</p>
            {tela === 'menu' && (
              <div className="ld-sumario__grade">
                {ultima && quadro('continuar', arteDe(`${ultima.cena}-1`) || arteDe('1.1-1'), `${t('games.ldi.lobby.continuar')} · ${ultima.nome}`, () => continuar(ultima), ' ld-sq--grande')}
                {quadro('nova-jornada', arteDe('1.veia-1'), t('games.ldi.lobby.novo'), () => setTela('nome'), ultima ? '' : ' ld-sq--grande')}
                {user && quadro('jornadas', arteDe('1.1b-1'), t('games.ldi.lobby.suas'), () => setTela('jornadas'))}
                {quadro('opcoes', null, t('games.ldi.opcoes.titulo'), () => setOpcoes(true), ' ld-sq--legenda')}
                {noComputador() && quadro('celular', null, t(celular.ligado ? 'ldiController.conectado_botao' : 'ldiController.botao'), () => setPainelCelular(true), ' ld-sq--legenda')}
                {quadro('sair', null, t('games.ldi.titulo_tela.sair'), () => navigate('/games'), ' ld-sq--legenda')}
              </div>
            )}
            {tela === 'menu' && !user && (
              <p className="ld-sumario__nota">{t('games.ldi.titulo_tela.guest')} <Link to="/cadastro" tabIndex={-1}>{t('games.ldi.lobby.guest_criar_conta')}</Link></p>
            )}

            {tela === 'nome' && (
              <form className="lk-painel ld-titulo__painel" onSubmit={comecar}>
                <label htmlFor="ld-nome" className="ld-balao">{t('games.ldi.lobby.nome_label')}</label>
                <input id="ld-nome" className="ld-titulo__campo" value={nome} maxLength={24} autoFocus autoComplete="off"
                  placeholder={t('games.ldi.lobby.nome_placeholder') + ' · ' + t('games.ldi.lobby.nome_padrao')} onChange={e => setNome(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); setTela('menu') } }} />
                <button type="submit" className="lk-botao lk-botao--principal" >{t('games.ldi.lobby.comecar')}</button>
                <button type="button" className="lk-botao lk-botao--papel" onClick={() => setTela('menu')}>{t('games.ldi.lobby.cancelar')}</button>
              </form>
            )}

            {tela === 'jornadas' && (
              <section className="lk-painel ld-titulo__painel ld-titulo__jornadas">
                <h2 className="ld-balao">{t('games.ldi.lobby.suas')}</h2>
                {carregando && <p className="ld-titulo__vazio">{t('games.ldi.lobby.carregando')}</p>}
                {!carregando && !saves.length && <p className="ld-titulo__vazio">{t('games.ldi.lobby.vazio')}</p>}
                <div className="ld-titulo__lista">
                  {saves.map(s => {
                    const v = veiaPorId(s.veia)
                    return (
                      <div key={s.id} className="ld-jornada" style={v ? { '--veia-cor': v.cor } : undefined}>
                        <button type="button" className="lk-botao lk-botao--papel ld-jornada__abrir" disabled={s.status !== 'ativo'} onClick={() => continuar(s)}>
                          <span className="ld-jornada__nome">{s.nome}</span>
                          <small>
                            {v ? `${t(`games.ldi.veias.${v.id}.nome`)} · ${(s.habilidades || []).length}/3` : t('games.ldi.lobby.sem_veia')} · {t('games.ldi.jogo.ato', { n: romano(s.ato) })}
                            {s.status !== 'ativo' && ` · ${t(`games.ldi.lobby.status_${s.status}`)}`}
                          </small>
                        </button>
                        <button type="button" className="ld-jornada__apagar" onClick={() => apagar(s)} aria-label={t('games.ldi.lobby.apagar')}>✕</button>
                      </div>
                    )
                  })}
                </div>
                <button type="button" className="lk-botao lk-botao--papel" onClick={() => setTela('menu')}>{t('games.ldi.lobby.cancelar')}</button>
              </section>
            )}
          </motion.section>
        )}
      </AnimatePresence>
      <AnimatePresence>{opcoes && <Opcoes key="opcoes" t={t} onFechar={() => setOpcoes(false)} />}</AnimatePresence>
    </div>
  )
}
