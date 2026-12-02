import { useLanguage } from '../../../../../context/LanguageContext'
import { useTutorialProgress } from '../../../../../context/TutorialProgressContext'
import { useGanguesStore } from '../../store/useGanguesStore'
import GangTip from '../GangTip'

// O farol dos pontos (vermelho obrigatório, amarelo opcional, verde feito)
// num aviso só, visto uma vez por conta. Só depois da 1ª luta: antes dela a
// rua tem um ponto só e nada verde, e a primeira coisa é brigar, não ler.
const TUTORIAL_FAROL = 'alvo_farol_v3'

/** `alvos`: os alvos atuais da cena. Quem monta decide quando a rua está
 *  livre (sem intro/fade/encontro); aqui só se decide se o aviso aparece. */
export default function GanguesAlvoTutorial({ alvos }) {
  const { t } = useLanguage()
  const { jaViu, marcarVisto, carregado } = useTutorialProgress()
  const jaBrigou = useGanguesStore(s => Boolean(s.storyProgress?.__primeiraLutaFeita))

  if (!carregado || !jaBrigou || !alvos?.length || jaViu(TUTORIAL_FAROL)) return null
  const fechar = () => marcarVisto(TUTORIAL_FAROL)
  return <GangTip text={t('games.gangues.alvo_tutorial.farol')} side="right" isLast onNext={fechar} onSkip={fechar} />
}
