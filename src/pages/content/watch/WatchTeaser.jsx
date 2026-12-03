import { Link } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import './WatchTeaser.css'

export default function WatchTeaser() {
  const { t } = useLanguage()

  return (
    <section className="watch-teaser" aria-labelledby="watch-teaser-title">
      <Link to="/watch">
        <div className="watch-teaser__texto">
          <h2 id="watch-teaser-title">Watch</h2>
          <span>{t('watch.preview')} <span aria-hidden="true">→</span></span>
        </div>
      </Link>
    </section>
  )
}
