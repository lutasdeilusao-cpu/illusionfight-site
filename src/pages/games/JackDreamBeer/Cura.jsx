import { arteJack } from './arte'
import './Cura.css'

export function IconeCura({ id }) {
  const imagem = arteJack(`cura-${id}`)
  return <span className="jdb-cura-icone" aria-hidden="true">{imagem && <img src={imagem} alt="" />}</span>
}

export function AlternarCura({ ativa, t, agir }) {
  return (
    <button type="button" className="jdb-cura-auto" aria-pressed={ativa} onClick={() => agir('curaAuto', !ativa)}>
      {t('curaAuto')} <span aria-hidden="true">· {t(ativa ? 'curaLigada' : 'curaDesligada')}</span>
    </button>
  )
}

export function TutorialCura({ t, agir }) {
  const fechar = () => agir('tutorialCura')
  return (
    <section className="jdb-cura-tutorial" aria-label={t('curaDoBando')}>
      <p>{t('tutorialCura')}</p>
      <div className="jdb-preview-acoes">
        <button type="button" className="jdb-preview-principal" onClick={fechar}>{t('continuar')}</button>
        <button type="button" data-jdb-pular-cura onClick={fechar}>{t('pularCura')}</button>
      </div>
    </section>
  )
}
