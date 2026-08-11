import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './ServiceCatalogue.css'

interface ServiceCard {
  title: string
  description: string
  category: string
}

const services: ServiceCard[] = [
  {
    title: 'Technical Issue',
    description: 'Report application, device or network problems',
    category: 'Technical',
  },
  {
    title: 'Access Request',
    description: 'Request access, password reset or account unlock',
    category: 'Access',
  },
  {
    title: 'Billing & Payments',
    description: 'Raise invoice, payment or subscription queries',
    category: 'Billing',
  },
  {
    title: 'Software Request',
    description: 'Request installation, licence or configuration',
    category: 'Technical',
  },
  {
    title: 'Employee Service',
    description: 'Onboarding, offboarding and workplace support',
    category: 'HR',
  },
  {
    title: 'General Enquiry',
    description: 'Ask a question not covered by another service',
    category: 'General',
  },
]

const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))]

const popularLinks = [
  'Reset password',
  'Track my ticket',
  'Update billing details',
]

export default function ServiceCatalogue() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const navigate = useNavigate()

  const filtered = services.filter((s) => {
    const matchSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || s.category === category
    return matchSearch && matchCat
  })

  return (
    <div className="sc-wrapper">
      {/* Search + filter bar */}
      <div className="sc-search-bar">
        <input
          className="sc-search-input"
          type="text"
          placeholder="Search services…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="sc-category-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'Category ▾' : c}
            </option>
          ))}
        </select>
      </div>

      {/* Service cards grid */}
      {filtered.length === 0 ? (
        <div className="sc-empty">
          <p>No matching services found. Please try a different search term or category.</p>
        </div>
      ) : (
        <div className="sc-grid">
          {filtered.map((s) => (
            <div key={s.title} className="sc-card">
              <h3 className="sc-card-title">{s.title}</h3>
              <p className="sc-card-desc">{s.description}</p>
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

      {/* Popular knowledge footer */}
      <div className="sc-popular">
        <span className="sc-popular-label">Popular knowledge:</span>
        {popularLinks.map((link, idx) => (
          <span key={link}>
            <a href="#" className="sc-popular-link">
              {link}
            </a>
            {idx < popularLinks.length - 1 && (
              <span className="sc-popular-sep"> • </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
