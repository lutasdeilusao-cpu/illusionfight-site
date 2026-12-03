// Logs do jogo Ler o log. Cada linha: hora, credencial, ação (texto em
// games.ldi.jogos.log.acao.<acao>) e se é "torta" (o que o Faro tem que achar).
export const LOGS = {
  cubo47: {
    flags: ['FARO_LEU_LOGS'],
    linhas: [
      { hora: '22:10', id: 'U-4471', acao: 'saiu', lugar: 'CUBO 47' },
      { hora: '22:14', id: 'U-4471', acao: 'catraca', lugar: 'ARENA LESTE' },
      { hora: '23:02', id: 'U-1190', acao: 'porta', lugar: 'CUBO 46' },
      { hora: '23:40', id: 'U-4471', acao: 'desconectou' },
      { hora: '01:12', id: 'U-0233', acao: 'porta', lugar: 'CUBO 49' },
      { hora: '03:47', id: 'K-0000', acao: 'entrou', lugar: 'CUBO 47', torta: true },
      { hora: '03:51', id: 'K-0000', acao: 'copiou', lugar: 'CUBO 47', torta: true },
      { hora: '03:58', id: 'U-1190', acao: 'saiu', lugar: 'CUBO 46' },
      { hora: '03:55', id: 'U-4471', acao: 'aviso', torta: true },
      { hora: '04:20', id: 'U-0233', acao: 'saiu', lugar: 'CUBO 49' },
      { hora: '06:00', id: 'SIS-01', acao: 'marcada', lugar: 'U-4471' },
    ],
  },
  // Ato II: a porta do abrigo. Quem entrou com a credencial da Vera às 03:47
  abrigo: {
    flags: ['FARO_LEU_PORTA'],
    linhas: [
      { hora: '20:05', id: 'KAEDA', acao: 'saiu', lugar: 'ABRIGO' },
      { hora: '20:40', id: 'DENTINHO', acao: 'entrou', lugar: 'DEPOSITO' },
      { hora: '22:15', id: 'DENTINHO', acao: 'saiu', lugar: 'DEPOSITO' },
      { hora: '23:30', id: 'VERA', acao: 'desconectou' },
      { hora: '03:47', id: 'VERA', acao: 'entrou', lugar: 'ABRIGO', torta: true },
      { hora: '03:52', id: 'VERA', acao: 'copiou', lugar: 'SERVIDOR', torta: true },
      { hora: '04:10', id: 'VERA', acao: 'saiu', lugar: 'SAIDA FUNDOS', torta: true },
      { hora: '05:30', id: 'KAEDA', acao: 'entrou', lugar: 'ABRIGO' },
    ],
  },
  // Ato III: as lutas da Arena Leste. As reprogramadas mandam tudo pro depósito
  leste: {
    flags: ['FARO_LEU_LESTE'],
    linhas: [
      { hora: '19:00', id: 'ARENA-L', acao: 'luta', lugar: 'STORMBYTE_91' },
      { hora: '19:30', id: 'ARENA-L', acao: 'luta', lugar: 'GHOSTPULSE' },
      { hora: '20:14', id: 'GERENTE', acao: 'porta', lugar: 'COFRE' },
      { hora: '21:00', id: 'U-4471', acao: 'remarcada', lugar: 'LUTA 3', torta: true },
      { hora: '21:00', id: 'ARENA-L', acao: 'luta', lugar: 'IRONVEIL' },
      { hora: '22:45', id: 'U-4471', acao: 'remarcada', lugar: 'LUTA 7', torta: true },
      { hora: '23:10', id: 'GERENTE', acao: 'saiu', lugar: 'ESCRITORIO' },
      { hora: '03:47', id: 'K-0000', acao: 'enviou', lugar: 'DEPOSITO COLETA', torta: true },
      { hora: '06:00', id: 'SIS-01', acao: 'marcada', lugar: 'U-4471' },
    ],
  },
}
