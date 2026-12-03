// Conversas da Lábia. `gosta`: a cara dela → o tom que funciona; `paciencia`:
// erros até queimar o contato; `prazo`: segundos pra escolher cada frase.
// Rostos: desconfiado, calmo, irritado, rindo, convencido (arte/<quem>-<cara>.webp).
import porteiro_desconfiado from './arte/porteiro-desconfiado.webp'
import porteiro_calmo from './arte/porteiro-calmo.webp'
import porteiro_irritado from './arte/porteiro-irritado.webp'
import porteiro_rindo from './arte/porteiro-rindo.webp'
import porteiro_convencido from './arte/porteiro-convencido.webp'
import celeste_desconfiado from './arte/celeste-desconfiado.webp'
import celeste_calmo from './arte/celeste-calmo.webp'
import celeste_irritado from './arte/celeste-irritado.webp'
import celeste_rindo from './arte/celeste-rindo.webp'
import celeste_convencido from './arte/celeste-convencido.webp'
import mascate_desconfiado from './arte/mascate-desconfiado.webp'
import mascate_calmo from './arte/mascate-calmo.webp'
import mascate_irritado from './arte/mascate-irritado.webp'
import mascate_rindo from './arte/mascate-rindo.webp'
import mascate_convencido from './arte/mascate-convencido.webp'
import engenheiro_desconfiado from './arte/engenheiro-desconfiado.webp'
import engenheiro_calmo from './arte/engenheiro-calmo.webp'
import engenheiro_irritado from './arte/engenheiro-irritado.webp'
import engenheiro_rindo from './arte/engenheiro-rindo.webp'
import engenheiro_convencido from './arte/engenheiro-convencido.webp'

export const TONS = ['verdade', 'elogio', 'piada', 'ameaca', 'proposta']

export const LABIAS = {
  // Ato I: o leão de chácara do ranked. Desconfiado, só se solta com piada.
  porteiro: {
    rostos: { desconfiado: porteiro_desconfiado, calmo: porteiro_calmo, irritado: porteiro_irritado, rindo: porteiro_rindo, convencido: porteiro_convencido },
    gosta: { desconfiado: 'piada', calmo: 'elogio', rindo: 'proposta', irritado: 'verdade' }, paciencia: 3, prazo: 7, flags: ['CAO_PORTEIRO'],
  },
  // Ato II: a Dona Celeste. Mentira ela fareja; desconfiada, só a verdade.
  celeste: {
    rostos: { desconfiado: celeste_desconfiado, calmo: celeste_calmo, irritado: celeste_irritado, rindo: celeste_rindo, convencido: celeste_convencido },
    gosta: { desconfiado: 'verdade', calmo: 'piada', rindo: 'proposta', irritado: 'elogio' }, paciencia: 3, prazo: 6, flags: ['CAO_NOME'],
  },
  // Ato III: o Mascate na recepção. Só escuta quando tem medo de perder.
  mascate: {
    rostos: { desconfiado: mascate_desconfiado, calmo: mascate_calmo, irritado: mascate_irritado, rindo: mascate_rindo, convencido: mascate_convencido },
    gosta: { desconfiado: 'ameaca', calmo: 'piada', rindo: 'proposta', irritado: 'verdade' }, paciencia: 2, prazo: 5.5, flags: ['CAO_ENROLOU'],
  },
  // Ato IV: o Engenheiro no leilão. O mais difícil: pouca paciência e pouco tempo.
  engenheiro: {
    rostos: { desconfiado: engenheiro_desconfiado, calmo: engenheiro_calmo, irritado: engenheiro_irritado, rindo: engenheiro_rindo, convencido: engenheiro_convencido },
    gosta: { desconfiado: 'verdade', calmo: 'ameaca', rindo: 'elogio', irritado: 'piada' }, paciencia: 2, prazo: 5, flags: ['CAO_ENGENHEIRO'],
  },
}
