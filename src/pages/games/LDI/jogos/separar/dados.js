// Casos do Separar as vozes: cada etapa é um ruído (freq e fase de 0 a 100)
// que a onda de cancelamento tem que achar; `tolerancia` = quão perto precisa
// chegar; `tempo` = segundos até o sinal sumir.
export const SEPARACOES = {
  // Ato I da Estática: a Voz da Madrugada por baixo de um chiado só
  voz: { tempo: 45, tolerancia: 10, flags: ['EST_VOZ'], etapas: [{ freq: 72, fase: 24 }] },
  // Ato II: a fita cassete com duas camadas de ruído em cima de quem gravou
  fita: { tempo: 55, tolerancia: 9, flags: ['EST_FITA'], etapas: [{ freq: 28, fase: 70 }, { freq: 81, fase: 12 }] },
  // Ato IV: as vozes presas dentro do NULL_ENTITY, três camadas e menos folga
  // Ato III: as vozes da ronda do depósito, duas camadas por cima do zumbido dos servidores
  ronda: { tempo: 50, tolerancia: 9, flags: ['EST_RONDA'], etapas: [{ freq: 44, fase: 55 }, { freq: 9, fase: 92 }] },
  presos: { tempo: 70, tolerancia: 8, flags: ['EST_PRESOS'], etapas: [{ freq: 15, fase: 40 }, { freq: 63, fase: 88 }, { freq: 90, fase: 5 }] },
}
