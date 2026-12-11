import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import searchIndex from '../../data/search-index'
import './SearchModal.css'

export default function SearchModal({ open, onClose }) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) {
      setQuery('')
      setResults([])
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open])

  const handleSearch = useCallback((q) => {
    setQuery(q)
    if (q.length < 2) { setResults([]); return }
    const lower = q.toLowerCase()
    const filtered = searchIndex
      .map(item => {
        const titleScore = item.titulo.toLowerCase().includes(lower) ? 2 : 0
        const descScore = item.descricao.toLowerCase().includes(lower) ? 1 : 0
        return { ...item, score: titleScore + descScore }
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
    setResults(filtered)
  }, [])

  // Tudo é grátis: item ainda não lançado abre a própria página (que avisa
  // "em breve"), nunca a página de assinatura.
  const handleSelect = (item) => {
    navigate(item.url)
    onClose()
  }

  // Esc fecha de qualquer lugar (antes só funcionava com o foco dentro do
  // modal) e a página atrás não rola enquanto a busca está aberta (QA-01).
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const overflowAntes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflowAntes
    }
  }, [open, onClose])

  const handleItemKey = (e, item) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelect(item) }
  }

  if (!open) return null

  const groups = {}
  results.forEach(r => {
    if (!groups[r.tipo]) groups[r.tipo] = []
    groups[r.tipo].push(r)
  })

  return (
    <div className="search-overlay" onClick={onClose}>
      <div
        className="search-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t('search.titulo')}
        onClick={e => e.stopPropagation()}
      >
        <div className="search-field">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            aria-label={t('search.titulo')}
            placeholder={t('search.placeholder')}
            value={query}
            onChange={e => handleSearch(e.target.value)}
          />
          <button type="button" className="search-close" onClick={onClose} aria-label={t('search.fechar_aria')}>
            <span aria-hidden="true">✕</span> {t('search.fechar')}
          </button>
        </div>

        {query.length >= 2 && results.length === 0 && (
          <p className="search-empty">{t('search.vazio', { q: query })}</p>
        )}

        {results.length > 0 && (
          <div className="search-results">
            {Object.entries(groups).map(([tipo, items]) => (
              <div key={tipo} className="search-group">
                <span className="search-group-label">{tipo}</span>
                {items.map((item, i) => (
                  <div
                    key={`${item.titulo}-${i}`}
                    className="search-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelect(item)}
                    onKeyDown={e => handleItemKey(e, item)}
                  >
                    <div className="search-item-header">
                      <span className="search-item-tipo">{item.tipo}</span>
                      {item.premium && <span className="search-item-premium">{t('search.premium')}</span>}
                    </div>
                    <span className="search-item-titulo">{item.titulo}</span>
                    <p className="search-item-desc">{String(item.descricao || '').slice(0, 80)}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
