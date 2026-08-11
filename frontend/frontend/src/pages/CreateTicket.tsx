import { useEffect, useState } from 'react'
import './CreateTicket.css'
import { api } from '../lib/api'

// ── Types ─────────────────────────────────────────────────────────────────────

interface CatalogueItem {
  id: string
  name: string
  code: string
}

interface ApiList<T> { success: boolean; data: T[] }
interface ApiItem<T> { success: boolean; data: T }

// ── Priority matrix (mirrored from backend) ───────────────────────────────────

const priorityMatrix: Record<string, Record<string, string>> = {
  Low:      { Low: 'Low',    Medium: 'Low',    High: 'Medium',   Critical: 'Medium'   },
  Medium:   { Low: 'Low',    Medium: 'Medium', High: 'High',     Critical: 'High'     },
  High:     { Low: 'Medium', Medium: 'High',   High: 'High',     Critical: 'Critical' },
  Critical: { Low: 'Medium', Medium: 'High',   High: 'Critical', Critical: 'Critical' },
}

const priorityColor: Record<string, string> = {
  Low: '#22c55e', Medium: '#f59e0b', High: '#f97316', Critical: '#ef4444',
}

const impactOptions  = ['Low', 'Medium', 'High', 'Critical']
const urgencyOptions = ['Low', 'Medium', 'High', 'Critical']

// ── Component ─────────────────────────────────────────────────────────────────

export default function CreateTicket() {
  const [catalogueItems, setCatalogueItems] = useState<CatalogueItem[]>([])
  const [loadingCatalogue, setLoadingCatalogue] = useState(true)

  const [customer,    setCustomer]    = useState('')
  const [serviceId,   setServiceId]   = useState('')
  const [subject,     setSubject]     = useState('')
  const [description, setDescription] = useState('')
  const [impact,      setImpact]      = useState('')
  const [urgency,     setUrgency]     = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [submitted,  setSubmitted]  = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [errors,     setErrors]     = useState<Record<string, string>>({})

  const calculatedPriority = impact && urgency
    ? (priorityMatrix[impact]?.[urgency] ?? '') : ''

  // ── Load service catalogue for the dropdown ──────────────────────────────
  useEffect(() => {
    api.get<ApiList<CatalogueItem>>('/service-catalogue?limit=50')
      .then(r => setCatalogueItems(r.data))
      .catch(() => {/* keep empty — user can still type */})
      .finally(() => setLoadingCatalogue(false))
  }, [])

  // ── Validation ───────────────────────────────────────────────────────────
  function validate() {
    const e: Record<string, string> = {}
    if (!customer.trim())    e.customer    = 'Customer / Requester is required.'
    if (!serviceId)          e.service     = 'Service / Category is required.'
    if (!subject.trim())     e.subject     = 'Subject is required.'
    if (!description.trim()) e.description = 'Description is required.'
    if (!impact)             e.impact      = 'Impact is required.'
    if (!urgency)            e.urgency     = 'Urgency is required.'
    return e
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setSubmitting(true)
    setSubmitError(null)

    try {
      await api.post<ApiItem<unknown>>('/tickets', {
        subject,
        description,
        serviceCatalogItemId: serviceId,
        source: 'PORTAL',
        impact:  impact.toUpperCase(),
        urgency: urgency.toUpperCase(),
      })
      setSubmitted(true)
    } catch (err) {
      setSubmitError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success screen ───────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="ct-success">
        <div className="ct-success-icon">✓</div>
        <h2>Ticket Submitted Successfully</h2>
        <p>Your support ticket has been created. Our team will be in touch shortly.</p>
        <button className="ct-btn-primary" onClick={() => {
          setSubmitted(false)
          setCustomer(''); setServiceId(''); setSubject(''); setDescription(''); setImpact(''); setUrgency('')
        }}>
          Create Another Ticket
        </button>
      </div>
    )
  }

  return (
    <div className="ct-wrapper">
      <div className="ct-header">
        <h1 className="ct-title">New Support Ticket</h1>
      </div>

      {submitError && (
        <div className="ct-api-error">⚠ {submitError}</div>
      )}

      <form className="ct-form" onSubmit={handleSubmit} noValidate>
        {/* Row 1 */}
        <div className="ct-row-2col">
          <div className="ct-field">
            <label className="ct-label" htmlFor="customer">Customer / Requester</label>
            <input
              id="customer"
              className={`ct-input ${errors.customer ? 'ct-input-error' : ''}`}
              type="text"
              placeholder="Search or select customer…"
              value={customer}
              onChange={e => setCustomer(e.target.value)}
            />
            {errors.customer && <span className="ct-error-msg">{errors.customer}</span>}
          </div>

          <div className="ct-field">
            <label className="ct-label" htmlFor="service">Service / Category</label>
            <select
              id="service"
              className={`ct-select ${errors.service ? 'ct-input-error' : ''}`}
              value={serviceId}
              onChange={e => setServiceId(e.target.value)}
              disabled={loadingCatalogue}
            >
              <option value="">
                {loadingCatalogue ? 'Loading services…' : 'Select service and subcategory ▾'}
              </option>
              {catalogueItems.map(item => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            {errors.service && <span className="ct-error-msg">{errors.service}</span>}
          </div>
        </div>

        {/* Subject */}
        <div className="ct-field">
          <label className="ct-label" htmlFor="subject">Subject</label>
          <input
            id="subject"
            className={`ct-input ${errors.subject ? 'ct-input-error' : ''}`}
            type="text"
            placeholder="Briefly describe the issue…"
            value={subject}
            onChange={e => setSubject(e.target.value)}
          />
          {errors.subject && <span className="ct-error-msg">{errors.subject}</span>}
        </div>

        {/* Description */}
        <div className="ct-field">
          <label className="ct-label" htmlFor="description">Description</label>
          <textarea
            id="description"
            className={`ct-textarea ${errors.description ? 'ct-input-error' : ''}`}
            placeholder="Enter detailed issue information, steps already attempted and expected outcome…"
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={5}
          />
          {errors.description && <span className="ct-error-msg">{errors.description}</span>}
        </div>

        {/* Impact + Urgency + Priority */}
        <div className="ct-row-3col">
          <div className="ct-field">
            <label className="ct-label" htmlFor="impact">Impact</label>
            <select
              id="impact"
              className={`ct-select ${errors.impact ? 'ct-input-error' : ''}`}
              value={impact}
              onChange={e => setImpact(e.target.value)}
            >
              <option value="">Impact ▾</option>
              {impactOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            {errors.impact && <span className="ct-error-msg">{errors.impact}</span>}
          </div>

          <div className="ct-field">
            <label className="ct-label" htmlFor="urgency">Urgency</label>
            <select
              id="urgency"
              className={`ct-select ${errors.urgency ? 'ct-input-error' : ''}`}
              value={urgency}
              onChange={e => setUrgency(e.target.value)}
            >
              <option value="">Urgency ▾</option>
              {urgencyOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            {errors.urgency && <span className="ct-error-msg">{errors.urgency}</span>}
          </div>

          <div className="ct-priority-badge">
            {calculatedPriority ? (
              <span className="ct-priority-tag" style={{ borderColor: priorityColor[calculatedPriority] }}>
                Calculated Priority:{' '}
                <strong style={{ color: priorityColor[calculatedPriority] }}>{calculatedPriority}</strong>
              </span>
            ) : (
              <span className="ct-priority-empty">Priority calculated from Impact + Urgency</span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="ct-footer">
          <label className="ct-attach-link">
            <span>📎</span>
            <span>Add attachments / Select asset</span>
            <input type="file" hidden multiple />
          </label>
          <div className="ct-actions">
            <button type="button" className="ct-btn-secondary" disabled={submitting}>Save Draft</button>
            <button type="submit" className="ct-btn-primary" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Ticket'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
