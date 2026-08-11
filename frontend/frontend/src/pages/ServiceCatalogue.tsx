import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import './ServiceCatalogue.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface CatalogueItem {
  id: string
  name: string
  description?: string
  code: string
  categoryId?: { name: string; code: string }
}

interface KnowledgeArticle {
  id: string
  title: string
  excerpt: string
}

interface ApiList<T> { success: boolean; data: T[] }

// ── Component ─────────────────────────────────────────────────────────────────

export default function ServiceCatalogue() {
  const navigate = useNavigate()

  const [items,       setItems]       = useState<CatalogueItem[]>([])
  const [suggestions, setSuggestions] = useState<KnowledgeArticle[]>([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState<string | null>(null)
  const [search,      setSearch]      = useState('')
  const [searchInput, setSearchInput] = useState('')

  // ── Initial load ─────────────────────────────────────────────────────────
  useEffect(() => {
    api.get<ApiList<CatalogueItem>>('/service-catalogue?limit=50')
      .then(r => setItems(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))

    api.get<ApiList<KnowledgeArticle>>('/knowledge/suggestions')
      .then(r => setSuggestions(r.data.slice(0, 3)))
      .catch(() => {/* non-critical */})
  }, [])

  // ── Search: debounce then hit API ────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
      if (!searchInput) {
        // reload full list
        api.get<ApiList<CatalogueItem>>('/service-catalogue?limit=50')
          .then(r => setItems(r.data))
          .catch(() => {})
        return
      }
      api.get<ApiList<CatalogueItem>>(`/service-catalogue?search=${encodeURIComponent(searchInput)}&limit=50`)
        .then(r => setItems(r.data))
        .catch(() => {})
      // also refresh knowledge suggestions on search
      api.get<ApiList<KnowledgeArticle>>(`/knowledge/suggestions?q=${encodeURIComponent(searchInput)}`)
        .then(r => setSuggestions(r.data.slice(0, 3)))
        .catch(() => {})
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  // ── Derive unique categories from loaded items ────────────────────────────
  const categories = ['All', ...Array.from(new Set(
    items.map(i => i.categoryId?.name ?? 'General')
  ))]
  const [category, setCategory] = useState('All')

  const filtered = items.filter(i => {
    const cat = i.categoryId?.name ?? 'General'
    return category === 'All' || cat === category
  })

  // ── Render ────────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="sc-wrapper">
        <div className="sc-error">⚠ Could not load services: <strong>{error}</strong></div>
      </div>
    )
  }

  return (
    <div className="sc-wrapper">
      {/* Search + filter bar */}
      <div className="sc-search-bar">
        <input
          className="sc-search-input"
          type="text"
          placeholder="Search services…"
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
        />
        <select
          className="sc-category-select"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          {categories.map(c => (
            <option key={c} value={c}>{c === 'All' ? 'Category ▾' : c}</option>
          ))}
        </select>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="sc-loading">Loading services…</div>
      ) : filtered.length === 0 ? (
        <div className="sc-empty">
          <p>{search ? `No services match "${search}".` : 'No services available.'}</p>
        </div>
      ) : (
        <div className="sc-grid">
          {filtered.map(item => (
            <div key={item.id} className="sc-card">
              <h3 className="sc-card-title">{item.name}</h3>
              <p className="sc-card-desc">{item.description ?? '—'}</p>
              <button
                className="sc-card-link"
                onClick={() => navigate('/create-ticket')}
              >
                Start Request →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Popular knowledge */}
      {suggestions.length > 0 && (
        <div className="sc-popular">
          <span className="sc-popular-label">Popular knowledge:</span>
          {suggestions.map((s, idx) => (
            <span key={s.id}>
              <span className="sc-popular-link" title={s.excerpt}>{s.title}</span>
              {idx < suggestions.length - 1 && <span className="sc-popular-sep"> • </span>}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
