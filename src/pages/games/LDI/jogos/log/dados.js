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
}
