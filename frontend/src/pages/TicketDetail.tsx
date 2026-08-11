import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import './TicketDetail.css'

const sampleTickets: Record<
  string,
  {
    id: string
    subject: string
    customer: string
    status: string
    priority: string
    owner: string
    sla: string
    assignment: string
    description: string
    timeline: { time: string; author: string; text: string }[]
  }
> = {
  'TKT-001': {
    id: 'TKT-001',
    subject: 'Login issue on production',
    customer: 'Acme Corp',
    status: 'Open',
    priority: 'High',
    owner: 'Alex',
    sla: '42 minutes',
    assignment: 'Support Team',
    description:
      'Users are unable to log in to the production environment since the deployment at 09:00 today. Error message: "Authentication service unavailable". Steps attempted: cleared cache, tried different browsers, verified credentials.',
    timeline: [
      { time: '2h ago', author: 'System', text: 'Ticket created automatically from email submission.' },
      { time: '1h 45m ago', author: 'Alex', text: 'Acknowledged. Investigating authentication service logs.' },
      { time: '1h ago', author: 'Customer', text: 'The issue is still occurring for all users in our Sydney office.' },
      { time: '30m ago', author: 'Alex', text: 'Found root cause — auth service pod crashed after memory limit hit. Restarting now.' },
      { time: '15m ago', author: 'System', text: 'Reply received from customer.' },
    ],
  },
  'TKT-005': {
    id: 'TKT-005',
    subject: 'VPN access required for contractor',
    customer: 'Beta Ltd',
    status: 'Open',
    priority: 'High',
    owner: 'Sam',
    sla: '2 hours',
    assignment: 'IT Access Team',
    description:
      'New contractor starting Monday needs VPN access provisioned. Full name: John Doe. Employee ID: CTR-4421. Manager approval attached.',
    timeline: [
      { time: '3h ago', author: 'Sam', text: 'Ticket received. Checking manager approval.' },
      { time: '2h ago', author: 'IT Access Team', text: 'Approval verified. Provisioning in progress.' },
    ],
  },
}

const statusColor: Record<string, string> = {
  Open: '#2563eb',
  'In Progress': '#7c3aed',
  Pending: '#f59e0b',
  Resolved: '#22c55e',
}

const priorityColor: Record<string, string> = {
  Low: '#22c55e',
  Medium: '#f59e0b',
  High: '#f97316',
  Critical: '#ef4444',
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [replyText, setReplyText] = useState('')
  const [replySent, setReplySent] = useState(false)

  const ticket = id ? sampleTickets[id] : undefined

  if (!ticket) {
    return (
      <div className="td-not-found">
        <h2>Ticket Not Found</h2>
        <p>The ticket <strong>{id}</strong> does not exist or you do not have access.</p>
        <button className="td-btn-back" onClick={() => navigate('/tickets')}>
          ← Back to Dashboard
        </button>
      </div>
    )
  }

  function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyText.trim()) return
    setReplySent(true)
    setReplyText('')
    setTimeout(() => setReplySent(false), 3000)
  }

  return (
    <div className="td-wrapper">
      {/* Back link */}
      <div className="td-breadcrumb">
        <button className="td-back-link" onClick={() => navigate('/tickets')}>
          ← Back to My Tickets
        </button>
        <span className="td-ticket-id">{ticket.id}</span>
      </div>

      <div className="td-columns">
        {/* Left: Ticket Summary */}
        <div className="td-col td-col-summary">
          <h2 className="td-col-heading">Ticket summary</h2>

          <div className="td-summary-subject">{ticket.subject}</div>

          <div className="td-summary-section">
            <span className="td-summary-field-label">Customer / Record</span>
            <span className="td-summary-field-value">{ticket.customer}</span>
          </div>

          <div className="td-summary-row">
            <div>
              <span className="td-summary-field-label">Status</span>
              <span
                className="td-badge"
                style={{
                  background: (statusColor[ticket.status] ?? '#888') + '22',
                  color: statusColor[ticket.status] ?? '#888',
                  borderColor: (statusColor[ticket.status] ?? '#888') + '66',
                }}
              >
                {ticket.status}
              </span>
            </div>
            <div>
              <span className="td-summary-field-label">Priority</span>
              <span
                className="td-badge"
                style={{
                  background: (priorityColor[ticket.priority] ?? '#888') + '22',
                  color: priorityColor[ticket.priority] ?? '#888',
                  borderColor: (priorityColor[ticket.priority] ?? '#888') + '66',
                }}
              >
                {ticket.priority}
              </span>
            </div>
          </div>

          <div className="td-summary-section">
            <span className="td-summary-field-label">Owner</span>
            <span className="td-summary-field-value">{ticket.owner}</span>
          </div>

          <div className="td-summary-section">
            <span className="td-summary-field-label">Recent activity</span>
            <ul className="td-activity-list">
              <li>Updated 2h ago</li>
              <li>Reply received</li>
            </ul>
          </div>
        </div>

        {/* Middle: Public Timeline */}
        <div className="td-col td-col-timeline">
          <h2 className="td-col-heading">public timeline</h2>

          <div className="td-timeline-meta">
            <span className="td-meta-label">Status: </span>
            <span
              className="td-badge"
              style={{
                background: (statusColor[ticket.status] ?? '#888') + '22',
                color: statusColor[ticket.status] ?? '#888',
                borderColor: (statusColor[ticket.status] ?? '#888') + '66',
              }}
            >
              {ticket.status}
            </span>
            <span className="td-meta-label" style={{ marginLeft: 12 }}>
              Priority:{' '}
            </span>
            <span
              className="td-badge"
              style={{
                background: (priorityColor[ticket.priority] ?? '#888') + '22',
                color: priorityColor[ticket.priority] ?? '#888',
                borderColor: (priorityColor[ticket.priority] ?? '#888') + '66',
              }}
            >
              {ticket.priority}
            </span>
          </div>

          <div className="td-description">
            <h4>Description</h4>
            <p>{ticket.description}</p>
          </div>

          <div className="td-timeline">
            <h4>Activity / conversation / related information</h4>
            <div className="td-timeline-entries">
              {ticket.timeline.map((entry, idx) => (
                <div key={idx} className="td-timeline-entry">
                  <div className="td-entry-dot" />
                  <div className="td-entry-body">
                    <div className="td-entry-header">
                      <strong className="td-entry-author">{entry.author}</strong>
                      <span className="td-entry-time">{entry.time}</span>
                    </div>
                    <p className="td-entry-text">{entry.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reply form */}
          <form className="td-reply-form" onSubmit={handleReply}>
            {replySent && (
              <div className="td-reply-sent">✓ Reply sent successfully.</div>
            )}
            <textarea
              className="td-reply-textarea"
              rows={3}
              placeholder="Write your reply…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div className="td-reply-actions">
              <button type="submit" className="td-btn-reply">
                Reply
              </button>
            </div>
          </form>
        </div>

        {/* Right: Attachments / Sidebar */}
        <div className="td-col td-col-attachments">
          <h2 className="td-col-heading">attachments</h2>

          <div className="td-sidebar-section">
            <span className="td-sidebar-label">Status</span>
            <span className="td-sidebar-value">{ticket.status}</span>
          </div>
          <div className="td-sidebar-section">
            <span className="td-sidebar-label">Assignment</span>
            <span className="td-sidebar-value">{ticket.assignment}</span>
          </div>
          <div className="td-sidebar-section">
            <span className="td-sidebar-label">SLA</span>
            <span className="td-sidebar-value td-sla-warning">{ticket.sla}</span>
          </div>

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
