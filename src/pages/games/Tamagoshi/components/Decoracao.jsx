import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { arquivoMovel, LAYOUT_SALA, maiorVinculo, SLOTS_DECORACAO } from '../engine/tamaDecoracao'
import { tamaAsset } from '../engine/tamaAssets'
import { ArtImg } from '../screens/album/albumBase'
import { sfx } from '../sfx'
import { useTama2Store } from '../store/useTama2Store'
import '../Tama2Decoracao.css'

const imagemMovel = (arquivo) => `Cenarios/Moveis/${arquivo}`
const proporcao = (valor) => `${valor * 100}%`

function CamadasSala({ casa, periodo, className = '' }) {
  return (
    <div className={`t2-decor-camadas ${className}`} aria-hidden="true">
      <ArtImg
        key={periodo}
        nome={`Cenarios/Fundos/sala-vazia-${periodo}`}
        className="t2-decor-fundo"
      />
      {LAYOUT_SALA.map(({ id, posicao, ancora, escala, camada }) => {
        const arquivo = arquivoMovel(id, casa[id])
        return (
          <ArtImg
            key={arquivo}
            nome={imagemMovel(arquivo)}
            className={`t2-decor-movel is-${camada}`}
            style={{
              '--movel-x': proporcao(posicao.x - escala.x * ancora.x),
              '--movel-y': proporcao(posicao.y - escala.y * ancora.y),
              '--movel-largura': proporcao(escala.x),
              '--movel-altura': proporcao(escala.y),
            }}
          />
        )
      })}
    </div>
  )
}

export function MoveisSala({ periodo = 'dia' }) {
  const casa = useTama2Store((s) => s.casaEquipada)
  return <CamadasSala casa={casa} periodo={periodo} />
}

export default function Decoracao({ onClose, periodo = 'dia' }) {
  const { t } = useLanguage()
  const dialogo = useRef(null)
  const moedas = useTama2Store((s) => s.moedas)
  const nivel = useTama2Store((s) => maiorVinculo(s.pets))
  const casa = useTama2Store((s) => s.casaEquipada)
  const compradas = useTama2Store((s) => s.decoracoesDesbloqueadas)
  const aplicar = useTama2Store((s) => s.aplicarDecoracao)
  const [grupo, setGrupo] = useState(SLOTS_DECORACAO[0])
  const [aviso, setAviso] = useState('')
  const painel = tamaAsset('UI/painel')
  const faixa = tamaAsset('UI/faixa-aviso')

  useEffect(() => {
    const dialog = dialogo.current
    dialog.showModal()
    sfx.abrirPainel()
    return () => dialog.close()
  }, [])

  const fechar = () => {
    sfx.fecharPainel()
    onClose()
  }

  const agir = (item) => {
    const resultado = aplicar(grupo.id, item.id)
    if (!resultado.ok) {
      sfx.erro()
      const chave = resultado.motivo === 'sem_moedas' ? 'tama.mercado.semMoedas' : 'tama.decorar.indisponivel'
      setAviso(t(chave))
      return
    }
    if (resultado.comprou) sfx.compra()
    else sfx.confirmar()
    setAviso(`${nome(item)} · ${t('tama.decorar.equipado')}`)
  }

  const nome = (item) => t(item.premium ? `tama.trabalho.nome.${item.id}` : `tama.decorar.${item.id}`)
  const itens = grupo.itens.filter((item) => !item.premium || compradas.includes(item.id))

  return (
    <dialog
      ref={dialogo}
      className="t2-decor-dialog"
      style={{ '--decor-painel': painel ? `url("${painel}")` : 'none', '--decor-faixa': faixa ? `url("${faixa}")` : 'none' }}
      aria-label={t('tama.decorar.titulo')}
      onCancel={(event) => { event.preventDefault(); fechar() }}
    >
      <div className="t2-decor-folha">
        <header className="t2-decor-topo">
          <img src={tamaAsset('Icones/st-moeda')} alt="" />
          <span aria-label={t('tama.trabalho.saldo', { moeda: t('tama.trabalho.mesada'), valor: moedas })}>{moedas}</span>
          <h2>{t('tama.decorar.titulo')}</h2>
          <button type="button" onClick={fechar} aria-label={t('tama.opcoes.fecharAria')}>×</button>
        </header>
        <div className="t2-decor-previa">
          <CamadasSala casa={casa} periodo={periodo} />
        </div>
        <div className="t2-decor-grupos" role="group" aria-label={t('tama.trabalho.moveis')}>
          {SLOTS_DECORACAO.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={grupo.id === g.id}
              onClick={() => { setGrupo(g); setAviso(''); sfx.navegar() }}
            >
              {t(`tama.decorar.${g.id}`)}
            </button>
          ))}
        </div>
        <ul className="t2-decor-itens">
          {itens.map((item) => {
            const equipado = (casa[grupo.id] || grupo.itens[0].id) === item.id
            const possui = item.preco === 0 || compradas.includes(item.id)
            const bloqueado = !possui && nivel < item.nivel
            return (
              <li key={item.id}>
                <ArtImg nome={imagemMovel(item.arquivo)} />
                <div>
                  <strong>{nome(item)}</strong>
                  {bloqueado && <small>{t('tama.santuario.nivelCurto', { nivel: item.nivel })}</small>}
                </div>
                <button
                  type="button"
                  className="t2-decor-aplicar"
                  disabled={equipado || bloqueado || (!possui && moedas < item.preco)}
                  onClick={() => agir(item)}
                >
                  {equipado
                    ? t('tama.decorar.equipado')
                    : possui
                      ? t('tama.trabalho.equipar')
                      : `${t('tama.trabalho.comprar')} · ${item.preco}`}
                </button>
              </li>
            )
          })}
        </ul>
        <p className="t2-decor-aviso" role="status">{aviso}</p>
      </div>
    </dialog>
  )
}
