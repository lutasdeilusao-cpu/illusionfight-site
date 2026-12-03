import { Link } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import { videos } from './watchVideos'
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
        <div className="watch-teaser__capas" aria-hidden="true">
          {videos.slice(0, 3).map(video => (
            <img key={video.id} src={video.capa} alt="" width="405" height="720" loading="lazy" decoding="async" />
          ))}
        </div>
      </Link>
    </section>
  )
}
