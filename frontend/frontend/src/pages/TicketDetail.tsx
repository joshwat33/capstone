import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import './TicketDetail.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Reply {
  id: string
  authorType: 'CUSTOMER' | 'AGENT' | 'SYSTEM'
  body: string
  createdAt: string
}

interface TicketData {
  id: string
  ticketNumber: string
  subject: string
  description: string
  status: string
  priority: string
  impact: string
  createdAt: string
  updatedAt: string
  resolutionDueAt?: string
  assignedAgentId?: string
  assignedTeamId?: string
  slaPolicyId?: string
}

interface DetailResponse {
  success: boolean
  data: {
    ticket: TicketData
    replies: Reply[]
  }
}

interface ReplyResponse { success: boolean; data: Reply }
interface ReopenResponse { success: boolean; data: TicketData }

// ── Colour maps ───────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  NEW: '#6b7280', OPEN: '#2563eb', IN_PROGRESS: '#7c3aed',
  PENDING_CUSTOMER: '#f59e0b', RESOLVED: '#22c55e', CLOSED: '#9ca3af',
}
const PRIORITY_COLOR: Record<string, string> = {
  LOW: '#22c55e', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444',
}

function friendly(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins  = Math.floor(diff / 60000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function TicketDetail() {
  const { id }  = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [ticket,  setTicket]  = useState<TicketData | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  const [replyText,    setReplyText]    = useState('')
  const [sending,      setSending]      = useState(false)
  const [replySent,    setReplySent]    = useState(false)
  const [replyError,   setReplyError]   = useState<string | null>(null)

  const [reopening,    setReopening]    = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [showReopen,   setShowReopen]   = useState(false)

  // ── Fetch ticket detail ───────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return
    api.get<DetailResponse>(`/portal/tickets/${id}`)
      .then(r => {
        setTicket(r.data.ticket)
        setReplies(r.data.replies)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  // ── Post reply ────────────────────────────────────────────────────────────
  async function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyText.trim() || !id) return
    setSending(true)
    setReplyError(null)
    try {
      const r = await api.post<ReplyResponse>(`/portal/tickets/${id}/replies`, { body: replyText })
      setReplies(prev => [...prev, r.data])
      setReplyText('')
      setReplySent(true)
      setTimeout(() => setReplySent(false), 3000)
    } catch (err) {
      setReplyError((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  // ── Reopen ticket ─────────────────────────────────────────────────────────
  async function handleReopen() {
    if (!reopenReason.trim() || !id) return
    setReopening(true)
    try {
      const r = await api.post<ReopenResponse>(`/portal/tickets/${id}/reopen`, { reason: reopenReason })
      setTicket(r.data)
      setShowReopen(false)
      setReopenReason('')
    } catch (err) {
      setReplyError((err as Error).message)
    } finally {
      setReopening(false)
    }
  }

  // ── Loading / error ───────────────────────────────────────────────────────

  if (loading) {
    return <div className="td-loading">Loading ticket…</div>
  }

  if (error || !ticket) {
    return (
      <div className="td-not-found">
        <h2>Ticket Not Found</h2>
        <p>{error ?? `Ticket "${id}" does not exist or you do not have access.`}</p>
        <button className="td-btn-back" onClick={() => navigate('/tickets')}>← Back to Dashboard</button>
      </div>
    )
  }

  const statusLabel   = friendly(ticket.status)
  const priorityLabel = friendly(ticket.priority)
  const sc = STATUS_COLOR[ticket.status]   ?? '#888'
  const pc = PRIORITY_COLOR[ticket.priority] ?? '#888'
  const canReopen = ['RESOLVED', 'CLOSED'].includes(ticket.status)

  return (
    <div className="td-wrapper">
      <div className="td-breadcrumb">
        <button className="td-back-link" onClick={() => navigate('/tickets')}>← Back to My Tickets</button>
        <span className="td-ticket-id">{ticket.ticketNumber}</span>
      </div>

      <div className="td-columns">
        {/* Left: Summary */}
        <div className="td-col td-col-summary">
          <h2 className="td-col-heading">Ticket summary</h2>
          <div className="td-summary-subject">{ticket.subject}</div>

          <div className="td-summary-row">
            <div>
              <span className="td-summary-field-label">Status</span>
              <span className="td-badge" style={{ background: sc + '22', color: sc, borderColor: sc + '66' }}>
                {statusLabel}
              </span>
            </div>
            <div>
              <span className="td-summary-field-label">Priority</span>
              <span className="td-badge" style={{ background: pc + '22', color: pc, borderColor: pc + '66' }}>
                {priorityLabel}
              </span>
            </div>
          </div>

          <div className="td-summary-section">
            <span className="td-summary-field-label">Impact</span>
            <span className="td-summary-field-value">{friendly(ticket.impact)}</span>
          </div>
          <div className="td-summary-section">
            <span className="td-summary-field-label">Created</span>
            <span className="td-summary-field-value">{timeAgo(ticket.createdAt)}</span>
          </div>
          <div className="td-summary-section">
            <span className="td-summary-field-label">Last updated</span>
            <span className="td-summary-field-value">{timeAgo(ticket.updatedAt)}</span>
          </div>

          {canReopen && (
            <div style={{ padding: '12px 20px' }}>
              <button className="td-btn-reopen" onClick={() => setShowReopen(s => !s)}>
                Reopen Ticket
              </button>
              {showReopen && (
                <div className="td-reopen-form">
                  <textarea
                    className="td-reply-textarea"
                    rows={2}
                    placeholder="Reason for reopening…"
                    value={reopenReason}
                    onChange={e => setReopenReason(e.target.value)}
                  />
                  <button className="td-btn-reply" disabled={reopening} onClick={handleReopen}>
                    {reopening ? 'Reopening…' : 'Confirm Reopen'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Middle: Timeline */}
        <div className="td-col td-col-timeline">
          <h2 className="td-col-heading">public timeline</h2>

          <div className="td-timeline-meta">
            <span className="td-meta-label">Status: </span>
            <span className="td-badge" style={{ background: sc + '22', color: sc, borderColor: sc + '66' }}>
              {statusLabel}
            </span>
            <span className="td-meta-label" style={{ marginLeft: 12 }}>Priority: </span>
            <span className="td-badge" style={{ background: pc + '22', color: pc, borderColor: pc + '66' }}>
              {priorityLabel}
            </span>
          </div>

          <div className="td-description">
            <h4>Description</h4>
            <p>{ticket.description}</p>
          </div>

          <div className="td-timeline">
            <h4>Activity / conversation / related information</h4>
            {replies.length === 0 ? (
              <p className="td-no-replies">No replies yet.</p>
            ) : (
              <div className="td-timeline-entries">
                {replies.map((reply, idx) => (
                  <div key={reply.id ?? idx} className="td-timeline-entry">
                    <div className="td-entry-dot" />
                    <div className="td-entry-body">
                      <div className="td-entry-header">
                        <strong className="td-entry-author">{friendly(reply.authorType)}</strong>
                        <span className="td-entry-time">{timeAgo(reply.createdAt)}</span>
                      </div>
                      <p className="td-entry-text">{reply.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reply form */}
          {!canReopen && (
            <form className="td-reply-form" onSubmit={handleReply}>
              {replySent    && <div className="td-reply-sent">✓ Reply sent successfully.</div>}
              {replyError   && <div className="td-reply-error">⚠ {replyError}</div>}
              <textarea
                className="td-reply-textarea"
                rows={3}
                placeholder="Write your reply…"
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                disabled={sending}
              />
              <div className="td-reply-actions">
                <button type="submit" className="td-btn-reply" disabled={sending}>
                  {sending ? 'Sending…' : 'Reply'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Sidebar */}
        <div className="td-col td-col-attachments">
          <h2 className="td-col-heading">attachments</h2>
          <div className="td-sidebar-section">
            <span className="td-sidebar-label">Status</span>
            <span className="td-sidebar-value">{statusLabel}</span>
          </div>
          <div className="td-sidebar-section">
            <span className="td-sidebar-label">Priority</span>
            <span className="td-sidebar-value">{priorityLabel}</span>
          </div>
          {ticket.resolutionDueAt && (
            <div className="td-sidebar-section">
              <span className="td-sidebar-label">SLA Due</span>
              <span className="td-sidebar-value td-sla-warning">
                {timeAgo(ticket.resolutionDueAt)}
              </span>
            </div>
          )}
          <div className="td-attach-section">
            <h4 className="td-attach-heading">Files</h4>
            <p className="td-attach-empty">No attachments</p>
            <label className="td-attach-btn">
              <span>📎 Attach file</span>
              <input type="file" hidden multiple />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
