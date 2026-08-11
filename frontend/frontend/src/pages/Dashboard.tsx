import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import './Dashboard.css'

// ── Types ────────────────────────────────────────────────────────────────────

interface DashboardData {
  totalOpen: number
  totalResolved: number
  atRisk: number
  slaCompliance: number
  statusBreakdown: Record<string, number>
  weeklyTrend: { date: string; count: number }[]
}

interface Ticket {
  id: string
  ticketNumber: string
  subject: string
  status: string
  priority: string
  createdAt: string
}

interface ApiResponse<T> { success: boolean; data: T }
interface ListResponse<T> { success: boolean; data: T[]; pagination: { total: number } }

// ── Colour maps ───────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  NEW: '#6b7280', OPEN: '#2563eb', IN_PROGRESS: '#7c3aed',
  PENDING_CUSTOMER: '#f59e0b', PENDING_VENDOR: '#f59e0b',
  ESCALATED: '#ef4444', RESOLVED: '#22c55e', CLOSED: '#9ca3af',
  // friendly labels from seed data
  Open: '#2563eb', 'In Progress': '#7c3aed', Pending: '#f59e0b', Resolved: '#22c55e',
}

const PRIORITY_COLOR: Record<string, string> = {
  LOW: '#22c55e', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444',
  Low: '#22c55e', Medium: '#f59e0b', High: '#f97316', Critical: '#ef4444',
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function friendlyStatus(s: string) {
  const map: Record<string, string> = {
    NEW: 'New', OPEN: 'Open', IN_PROGRESS: 'In Progress',
    PENDING_CUSTOMER: 'Pending', PENDING_VENDOR: 'Pending Vendor',
    ESCALATED: 'Escalated', RESOLVED: 'Resolved', CLOSED: 'Closed',
  }
  return map[s] ?? s
}

function friendlyPriority(p: string) {
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-AU', { year: 'numeric', month: 'short', day: 'numeric' })
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const navigate = useNavigate()

  const [dashboard, setDashboard]   = useState<DashboardData | null>(null)
  const [tickets, setTickets]       = useState<Ticket[]>([])
  const [loadingKpi, setLoadingKpi] = useState(true)
  const [loadingTbl, setLoadingTbl] = useState(true)
  const [error, setError]           = useState<string | null>(null)

  const [statusFilter,   setStatusFilter]   = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [search, setSearch]                 = useState('')

  // ── Fetch dashboard KPIs ────────────────────────────────────────────────
  useEffect(() => {
    api.get<ApiResponse<DashboardData>>('/portal/dashboard')
      .then(r => setDashboard(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoadingKpi(false))
  }, [])

  // ── Fetch tickets list ───────────────────────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams({ limit: '50' })
    if (statusFilter   !== 'All') params.set('status',   statusFilter.toUpperCase().replace(' ', '_'))
    if (priorityFilter !== 'All') params.set('priority', priorityFilter.toUpperCase())

    setLoadingTbl(true)
    api.get<ListResponse<Ticket>>(`/portal/tickets?${params}`)
      .then(r => setTickets(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoadingTbl(false))
  }, [statusFilter, priorityFilter])

  // ── Client-side text search ──────────────────────────────────────────────
  const filtered = tickets.filter(t => {
    const q = search.toLowerCase()
    return (
      t.ticketNumber?.toLowerCase().includes(q) ||
      t.subject?.toLowerCase().includes(q) ||
      t.status?.toLowerCase().includes(q)
    )
  })

  // ── Chart data from real API ─────────────────────────────────────────────
  const trendCounts  = dashboard?.weeklyTrend?.map(d => d.count)  ?? [0]
  const trendLabels  = dashboard?.weeklyTrend?.map(d => d.date.slice(5)) ?? []
  const chartW = 360, chartH = 80
  const maxVal = Math.max(...trendCounts, 1)
  const barW   = chartW / Math.max(trendCounts.length, 1) - 4

  const breakdownColors: Record<string, string> = {
    OPEN: '#2563eb', IN_PROGRESS: '#7c3aed', PENDING_CUSTOMER: '#f59e0b',
    PENDING_VENDOR: '#f59e0b', RESOLVED: '#22c55e', NEW: '#6b7280',
    CLOSED: '#9ca3af', ESCALATED: '#ef4444',
  }
  const statusBreakdown = Object.entries(dashboard?.statusBreakdown ?? {}).map(([key, count]) => ({
    label: friendlyStatus(key), count, color: breakdownColors[key] ?? '#888',
  }))
  const totalForPct = statusBreakdown.reduce((s, r) => s + r.count, 0) || 1

  // ── Render ───────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="db-error">
        <p>⚠ Could not load dashboard: <strong>{error}</strong></p>
        <p className="db-error-hint">Make sure the backend is running on port 5000 and the seed has been run.</p>
      </div>
    )
  }

  return (
    <div className="db-wrapper">
      {/* KPI row */}
      <div className="db-kpi-row">
        <div className="db-kpi">
          <span className="db-kpi-label">Total Open</span>
          <span className="db-kpi-value">{loadingKpi ? '—' : dashboard?.totalOpen ?? 0}</span>
          <span className="db-kpi-sub">Active tickets</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">Resolved</span>
          <span className="db-kpi-value">{loadingKpi ? '—' : dashboard?.totalResolved ?? 0}</span>
          <span className="db-kpi-sub">All time</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">SLA Compliance</span>
          <span className="db-kpi-value db-kpi-green">
            {loadingKpi ? '—' : `${dashboard?.slaCompliance ?? 0}%`}
          </span>
          <span className="db-kpi-sub">Last 30 days</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">At Risk</span>
          <span className="db-kpi-value db-kpi-red">{loadingKpi ? '—' : dashboard?.atRisk ?? 0}</span>
          <span className="db-kpi-sub">SLA breach risk</span>
        </div>
      </div>

      {/* Charts row */}
      <div className="db-charts-row">
        <div className="db-chart-card">
          <h3 className="db-chart-title">TREND CHART</h3>
          {loadingKpi ? (
            <div className="db-loading-small">Loading…</div>
          ) : (
            <>
              <svg width={chartW} height={chartH} className="db-bar-chart">
                {trendCounts.map((v, i) => {
                  const bh = (v / maxVal) * (chartH - 10)
                  const x  = i * (chartW / trendCounts.length) + 2
                  return (
                    <rect key={i} x={x} y={chartH - bh} width={barW} height={bh}
                      fill={i === trendCounts.length - 1 ? '#2563eb' : '#93c5fd'} rx={2} />
                  )
                })}
              </svg>
              <div className="db-chart-labels">
                {trendLabels.map(l => <span key={l}>{l}</span>)}
              </div>
            </>
          )}
          <p className="db-chart-sub">Tickets over time</p>
        </div>

        <div className="db-chart-card">
          <h3 className="db-chart-title">STATUS BREAKDOWN</h3>
          {loadingKpi ? (
            <div className="db-loading-small">Loading…</div>
          ) : (
            <div className="db-status-list">
              {statusBreakdown.map(s => (
                <div key={s.label} className="db-status-item">
                  <span className="db-status-dot" style={{ background: s.color }} />
                  <span className="db-status-label">{s.label}</span>
                  <div className="db-status-bar-wrap">
                    <div className="db-status-bar-fill"
                      style={{ width: `${Math.round((s.count / totalForPct) * 200)}px`, background: s.color }} />
                  </div>
                  <span className="db-status-pct">{Math.round((s.count / totalForPct) * 100)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters + table */}
      <div className="db-table-section">
        <div className="db-filter-bar">
          <input className="db-search" type="text" placeholder="Search tickets…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="db-filter-select" value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}>
            <option value="All">Status: All</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select className="db-filter-select" value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}>
            <option value="All">Priority: All</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
          <button className="db-btn-create" onClick={() => navigate('/create-ticket')}>
            + Create Ticket
          </button>
        </div>

        {loadingTbl ? (
          <div className="db-loading">Loading tickets…</div>
        ) : (
          <table className="db-table">
            <thead>
              <tr>
                <th>Ticket #</th><th>Subject</th><th>Status</th>
                <th>Priority</th><th>Created</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="db-table-empty">No tickets match your filters.</td></tr>
              ) : filtered.map(t => {
                const statusLabel   = friendlyStatus(t.status)
                const priorityLabel = friendlyPriority(t.priority)
                const sc = STATUS_COLOR[t.status]   ?? STATUS_COLOR[statusLabel]   ?? '#888'
                const pc = PRIORITY_COLOR[t.priority] ?? PRIORITY_COLOR[priorityLabel] ?? '#888'
                return (
                  <tr key={t.id ?? t.ticketNumber}>
                    <td className="db-ticket-id">{t.ticketNumber}</td>
                    <td>{t.subject}</td>
                    <td>
                      <span className="db-badge" style={{
                        background: sc + '22', color: sc, borderColor: sc + '66',
                      }}>{statusLabel}</span>
                    </td>
                    <td>
                      <span className="db-badge" style={{
                        background: pc + '22', color: pc, borderColor: pc + '66',
                      }}>{priorityLabel}</span>
                    </td>
                    <td>{formatDate(t.createdAt)}</td>
                    <td>
                      <button className="db-view-btn"
                        onClick={() => navigate(`/tickets/${t.id ?? t.ticketNumber}`)}>
                        View →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
