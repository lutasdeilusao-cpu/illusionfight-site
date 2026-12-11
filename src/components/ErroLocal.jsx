import { Component } from 'react'

// Segura o erro de um pedaço da tela (busca, modais) pra ele não desmontar o
// site inteiro. Antes um erro dentro da busca deixava a página toda preta
// (QA-01, 10/12/2026). Sem fallback, o pedaço some e o resto continua.
export default class ErroLocal extends Component {
  constructor(props) {
    super(props)
    this.state = { erro: null }
  }

  static getDerivedStateFromError(erro) {
    return { erro }
  }

  componentDidCatch(erro, info) {
    console.error(`[ErroLocal] ${this.props.nome || 'componente'} falhou:`, erro, info?.componentStack)
    this.props.onErro?.(erro)
  }

  render() {
    if (this.state.erro) return this.props.fallback ?? null
    return this.props.children
  }
}
