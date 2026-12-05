// C1 — Intro "Marélia, ano 10" (docs/Games/Gangues/CUTSCENES_PLANO.md).
// Roteiro em dados pro motor GanguesCutscene: página → painéis → camadas → passos.
// rect/clip: geometria do painel na página (%). camada: arte transparente
// posicionada no painel (x/y/w em % do painel) com uma entrada de movimento.
// passos: o que entra a cada toque depois do painel (fala, camada, som).
// Textos: games.gangues.story.cutscene.intro.<chave> (gangues-<lang>.json).

const linha = (y, rot, n) => ({ tipo: 'camada', arte: 'linha', x: 4, y, w: 92, rot, entra: 'costura', som: 'linha', id: `l${n}` })

export const CUTSCENE_INTRO = {
  id: 'intro',
  pasta: 'intro',
  ambiente: 'vento',
  paginas: [
    // P1 — a cidade e a mão que costura
    { paineis: [
      { rect: [0, 0, 100, 58], clip: 'polygon(0 0, 100% 0, 100% 100%, 0 86%)',
        fundo: { arte: 'bg-cidade', pos: 'center 62%', zoom: true },
        passos: [{ tipo: 'fala', quem: 'legenda', chave: 'i01', estilo: { top: '6%', left: '5%', maxWidth: '62%' } }] },
      { rect: [0, 48, 100, 52], clip: 'polygon(0 6.5%, 100% 22%, 100% 100%, 0 100%)',
        fundo: { cor: 'radial-gradient(circle at 50% 60%, #2a0f45, #07020c 70%)' },
        camadas: [{ arte: 'maos', x: 14, y: 18, w: 72, entra: 'sobe' }],
        passos: [{ tipo: 'fala', quem: 'legenda', chave: 'i02', estilo: { bottom: '6%', right: '5%', maxWidth: '50%' } }] },
    ] },
    // P2 — splash: o mapa vira colcha e ele costura bairro por bairro
    { paineis: [
      { rect: [0, 0, 100, 100], clip: 'none',
        fundo: { arte: 'mapa-pano', pos: 'center', zoom: true },
        passos: [
          { tipo: 'fala', quem: 'legenda', chave: 'i03', estilo: { top: '2%', left: '4%', maxWidth: '70%' } },
          { tipo: 'som', arte: 'som-shhk', estilo: { top: '30%', right: '2%', width: '36%' }, sfx: 'linha' },
          linha(76, -3, 1), linha(62, 2, 2), linha(48, -2, 3), linha(35, 3, 4), linha(22, -1, 5),
          { tipo: 'camada', arte: 'retalho-silhueta', x: 76, y: 1, w: 18, entra: 'surge', som: 'trovao', clarao: true, id: 'sil' },
        ] },
    ] },
    // P3 — três bairros, todos com o pano roxo
    { paineis: [
      { rect: [0, 0, 100, 36], clip: 'polygon(0 0, 100% 0, 100% 88%, 0 100%)', fundo: { arte: 'bairro-salve', pos: 'center 40%' },
        passos: [{ tipo: 'fala', quem: 'legenda', chave: 'i04', estilo: { top: '6%', left: '4%', maxWidth: '52%' } }] },
      { rect: [0, 31, 100, 37], clip: 'polygon(0 12%, 100% 0, 100% 88%, 0 100%)', fundo: { arte: 'bairro-moleque', pos: 'center 35%' }, entra: 'esq', passos: [] },
      { rect: [0, 63, 100, 37], clip: 'polygon(0 12%, 100% 0, 100% 100%, 0 100%)', fundo: { arte: 'bairro-vigia', pos: 'center 40%' }, entra: 'dir',
        passos: [{ tipo: 'fala', quem: 'legenda', chave: 'i05', estilo: { bottom: '6%', right: '4%', maxWidth: '52%' } }] },
    ] },
    // P4 — a Pista: a gangue chega, o Nego Véio recebe
    { paineis: [
      { rect: [0, 0, 100, 46], clip: 'polygon(0 0, 100% 0, 100% 100%, 0 84%)',
        fundo: { arte: 'bg-pista', pos: 'center 70%' },
        camadas: [{ arte: 'gangue-silhuetas', x: 30, y: 30, w: 40, entra: 'sobe' }],
        passos: [{ tipo: 'fala', quem: 'legenda', chave: 'i06', estilo: { top: '6%', left: '4%', maxWidth: '50%' } }] },
      { rect: [0, 38, 100, 62], clip: 'polygon(0 10%, 100% 0, 100% 100%, 0 100%)',
        fundo: { arte: 'bg-pista', pos: 'center 30%', escurece: true },
        camadas: [{ arte: 'veio-sorriso', x: 22, y: 36, w: 86, entra: 'dir' }],
        passos: [{ tipo: 'fala', quem: 'veio', chave: 'i07', pos: 'alto-dir', estilo: { top: '10%', left: '6%', maxWidth: '64%' } }] },
    ] },
  ],
}
