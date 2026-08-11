import { useState } from 'react'
import './CreateTicket.css'

const serviceOptions = [
  'Technical Issue',
  'Access Request',
  'Billing & Payments',
  'Software Request',
  'Employee Service',
  'General Enquiry',
]

const impactOptions = ['Low', 'Medium', 'High', 'Critical']
const urgencyOptions = ['Low', 'Medium', 'High', 'Critical']

const priorityMatrix: Record<string, Record<string, string>> = {
  Low: { Low: 'Low', Medium: 'Low', High: 'Medium', Critical: 'Medium' },
  Medium: { Low: 'Low', Medium: 'Medium', High: 'High', Critical: 'High' },
  High: { Low: 'Medium', Medium: 'High', High: 'High', Critical: 'Critical' },
  Critical: { Low: 'Medium', Medium: 'High', High: 'Critical', Critical: 'Critical' },
}

export default function CreateTicket() {
  const [customer, setCustomer] = useState('')
  const [service, setService] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [impact, setImpact] = useState('')
  const [urgency, setUrgency] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const calculatedPriority =
    impact && urgency ? priorityMatrix[impact]?.[urgency] ?? '' : ''

  const priorityColor: Record<string, string> = {
    Low: '#22c55e',
    Medium: '#f59e0b',
    High: '#f97316',
    Critical: '#ef4444',
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!customer.trim()) e.customer = 'Customer / Requester is required.'
    if (!service) e.service = 'Service / Category is required.'
    if (!subject.trim()) e.subject = 'Subject is required.'
    if (!description.trim()) e.description = 'Description is required.'
    if (!impact) e.impact = 'Impact is required.'
    if (!urgency) e.urgency = 'Urgency is required.'
    return e
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setErrors({})
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="ct-success">
        <div className="ct-success-icon">✓</div>
        <h2>Ticket Submitted Successfully</h2>
        <p>Your support ticket has been created. Our team will be in touch shortly.</p>
        <button className="ct-btn-primary" onClick={() => setSubmitted(false)}>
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

      <form className="ct-form" onSubmit={handleSubmit} noValidate>
        {/* Row 1: Customer + Service */}
        <div className="ct-row-2col">
          <div className="ct-field">
            <label className="ct-label" htmlFor="customer">
              Customer / Requester
            </label>
            <input
              id="customer"
              className={`ct-input ${errors.customer ? 'ct-input-error' : ''}`}
              type="text"
              placeholder="Search or select customer…"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
            />
            {errors.customer && <span className="ct-error-msg">{errors.customer}</span>}
          </div>

          <div className="ct-field">
            <label className="ct-label" htmlFor="service">
              Service / Category
            </label>
            <select
              id="service"
              className={`ct-select ${errors.service ? 'ct-input-error' : ''}`}
              value={service}
              onChange={(e) => setService(e.target.value)}
            >
              <option value="">Select service and subcategory ▾</option>
              {serviceOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.service && <span className="ct-error-msg">{errors.service}</span>}
          </div>
        </div>

        {/* Subject */}
        <div className="ct-field">
          <label className="ct-label" htmlFor="subject">
            Subject
          </label>
          <input
            id="subject"
            className={`ct-input ${errors.subject ? 'ct-input-error' : ''}`}
            type="text"
            placeholder="Briefly describe the issue…"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          {errors.subject && <span className="ct-error-msg">{errors.subject}</span>}
        </div>

        {/* Description */}
        <div className="ct-field">
          <label className="ct-label" htmlFor="description">
            Description
          </label>
          <textarea
            id="description"
            className={`ct-textarea ${errors.description ? 'ct-input-error' : ''}`}
            placeholder="Enter detailed issue information, steps already attempted and expected outcome…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
          />
          {errors.description && (
            <span className="ct-error-msg">{errors.description}</span>
          )}
        </div>

        {/* Impact + Urgency + Priority */}
        <div className="ct-row-3col">
          <div className="ct-field">
            <label className="ct-label" htmlFor="impact">
              Impact
            </label>
            <select
              id="impact"
              className={`ct-select ${errors.impact ? 'ct-input-error' : ''}`}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
            >
              <option value="">Impact ▾</option>
              {impactOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            {errors.impact && <span className="ct-error-msg">{errors.impact}</span>}
          </div>

          <div className="ct-field">
            <label className="ct-label" htmlFor="urgency">
              Urgency
            </label>
            <select
              id="urgency"
              className={`ct-select ${errors.urgency ? 'ct-input-error' : ''}`}
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
            >
              <option value="">Urgency ▾</option>
              {urgencyOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            {errors.urgency && <span className="ct-error-msg">{errors.urgency}</span>}
          </div>

          <div className="ct-priority-badge">
            {calculatedPriority ? (
              <span
                className="ct-priority-tag"
                style={{ borderColor: priorityColor[calculatedPriority] }}
              >
                Calculated Priority:{' '}
                <strong style={{ color: priorityColor[calculatedPriority] }}>
                  {calculatedPriority}
                </strong>
              </span>
            ) : (
              <span className="ct-priority-empty">Priority calculated from Impact + Urgency</span>
            )}
          </div>
        </div>

        {/* Footer row */}
        <div className="ct-footer">
          <label className="ct-attach-link">
            <span className="ct-attach-icon">📎</span>
            <span>Add attachments / Select asset</span>
            <input type="file" hidden multiple />
          </label>

          <div className="ct-actions">
            <button type="button" className="ct-btn-secondary">
              Save Draft
            </button>
            <button type="submit" className="ct-btn-primary">
              Submit Ticket
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
