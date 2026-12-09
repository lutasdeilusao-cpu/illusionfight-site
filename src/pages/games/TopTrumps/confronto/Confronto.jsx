// Super Trunfo LDI — Roteador de telas (Título → Menu → Slots → Mesa).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import dados from './cartas.json'
import { criarSaveVazio, salvarSlot } from './save'
import MesaPartida from './MesaPartida'
import TelaTitulo from './telas/TelaTitulo'
import TelaMenu from './telas/TelaMenu'
import TelaSlots from './telas/TelaSlots'
import { TelaColecao, TelaCreditos, TelaLoja, TelaOpcoes, TelaTutorial } from './telas/TelasSecundarias'
import './Confronto.css'
import './telas/Telas.css'

export default function Confronto() {
  const navegar = useNavigate()
  const { tt } = useLanguage()
  const [tela, setTela] = useState('titulo')
  const [slotAtivo, setSlotAtivo] = useState(null)
  const [dadosSave, setDadosSave] = useState(null)
  const [opcoes, setOpcoes] = useState(() => criarSaveVazio().opcoes)

  function onSelecionarMenu(id) {
    if (id === 'sair') { navegar('/games'); return }
    setTela(id)
  }

  function onEntrarSlot(slot, dados) {
    setSlotAtivo(slot)
    setDadosSave(dados)
    if (dados?.opcoes) setOpcoes(dados.opcoes)
    setTela('mesa')
  }

  function onAlterarOpcoes(novas) {
    setOpcoes(novas)
    if (slotAtivo != null && dadosSave) {
      const atualizado = salvarSlot(slotAtivo, { ...dadosSave, opcoes: novas })
      if (atualizado) setDadosSave(atualizado)
    }
  }

  if (tela === 'titulo') return <TelaTitulo onAvancar={() => setTela('menu')} tt={tt} />
  if (tela === 'menu') return <TelaMenu onSelecionar={onSelecionarMenu} onVoltarTitulo={() => setTela('titulo')} tt={tt} />
  if (tela === 'slots') return <TelaSlots onEntrarSlot={onEntrarSlot} onVoltar={() => setTela('menu')} tt={tt} />
  if (tela === 'colecao') {
    return (
      <TelaColecao
        totalCatalogo={dados.cartas.length}
        cartasSave={dadosSave?.cartasIds || []}
        onVoltar={() => setTela('menu')}
        tt={tt}
      />
    )
  }
  if (tela === 'loja') return <TelaLoja onVoltar={() => setTela('menu')} tt={tt} />
  if (tela === 'tutorial') return <TelaTutorial onFechar={() => setTela('menu')} tt={tt} />
  if (tela === 'opcoes') return <TelaOpcoes opcoes={opcoes} onAlterar={onAlterarOpcoes} onVoltar={() => setTela('menu')} tt={tt} />
  if (tela === 'creditos') return <TelaCreditos onVoltar={() => setTela('menu')} tt={tt} />

  return <MesaPartida onSairMesa={() => setTela('menu')} tt={tt} />
}
