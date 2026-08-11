import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Dashboard.css'

const tickets = [
  { id: 'TKT-001', subject: 'Login issue on production', status: 'Open', priority: 'High', created: '2025-07-10' },
  { id: 'TKT-002', subject: 'Password reset not working', status: 'In Progress', priority: 'Medium', created: '2025-07-11' },
  { id: 'TKT-003', subject: 'Invoice #1234 incorrect amount', status: 'Pending', priority: 'Low', created: '2025-07-12' },
  { id: 'TKT-004', subject: 'New employee laptop request', status: 'Resolved', priority: 'Low', created: '2025-07-08' },
  { id: 'TKT-005', subject: 'VPN access required for contractor', status: 'Open', priority: 'High', created: '2025-07-13' },
  { id: 'TKT-006', subject: 'Software licence renewal', status: 'In Progress', priority: 'Medium', created: '2025-07-09' },
  { id: 'TKT-007', subject: 'Email not syncing on mobile', status: 'Resolved', priority: 'Low', created: '2025-07-07' },
  { id: 'TKT-008', subject: 'Database connection timeout', status: 'Open', priority: 'Critical', created: '2025-07-14' },
]

const trendData = [12, 18, 15, 22, 20, 28, 24, 32, 30, 26, 35, 40]
const trendLabels = ['Jun 3', 'Jun 10', 'Jun 17', 'Jun 24', 'Jul 1', 'Jul 8', 'Jul 15', 'Jul 22']

const statusBreakdown = [
  { label: 'Open', pct: 32, color: '#2563eb' },
  { label: 'In Progress', pct: 28, color: '#7c3aed' },
  { label: 'Pending', pct: 18, color: '#f59e0b' },
  { label: 'Resolved', pct: 22, color: '#22c55e' },
]

type StatusFilter = 'All' | 'Open' | 'In Progress' | 'Pending' | 'Resolved'
type PriorityFilter = 'All' | 'Low' | 'Medium' | 'High' | 'Critical'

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

export default function Dashboard() {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('All')
  const [search, setSearch] = useState('')

  const filtered = tickets.filter((t) => {
    const matchStatus = statusFilter === 'All' || t.status === statusFilter
    const matchPriority = priorityFilter === 'All' || t.priority === priorityFilter
    const matchSearch =
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.status.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchPriority && matchSearch
  })

  // Simple SVG bar chart
  const maxVal = Math.max(...trendData)
  const chartW = 360
  const chartH = 80
  const barW = chartW / trendData.length - 4

  return (
    <div className="db-wrapper">
      {/* KPI row */}
      <div className="db-kpi-row">
        <div className="db-kpi">
          <span className="db-kpi-label">Ticket number, subject, status…</span>
          <span className="db-kpi-value">320</span>
          <span className="db-kpi-sub">Total Open</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">Resolved</span>
          <span className="db-kpi-value">980</span>
          <span className="db-kpi-sub">All time</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">SLA Compliance</span>
          <span className="db-kpi-value db-kpi-green">94%</span>
          <span className="db-kpi-sub">Last 30 days</span>
        </div>
        <div className="db-kpi">
          <span className="db-kpi-label">At Risk</span>
          <span className="db-kpi-value db-kpi-red">18</span>
          <span className="db-kpi-sub">SLA breach risk</span>
        </div>
      </div>

      {/* Charts row */}
      <div className="db-charts-row">
        <div className="db-chart-card">
          <h3 className="db-chart-title">TREND CHART</h3>
          <svg width={chartW} height={chartH} className="db-bar-chart">
            {trendData.map((v, i) => {
              const bh = (v / maxVal) * (chartH - 10)
              const x = i * (chartW / trendData.length) + 2
              const y = chartH - bh
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width={barW}
                  height={bh}
                  fill={i === trendData.length - 1 ? '#2563eb' : '#93c5fd'}
                  rx={2}
                />
              )
            })}
          </svg>
          <div className="db-chart-labels">
            {trendLabels.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <p className="db-chart-sub">Tickets over time</p>
        </div>

        <div className="db-chart-card">
          <h3 className="db-chart-title">STATUS BREAKDOWN</h3>
          <div className="db-status-list">
            {statusBreakdown.map((s) => (
              <div key={s.label} className="db-status-item">
                <span className="db-status-dot" style={{ background: s.color }} />
                <span className="db-status-label">{s.label}</span>
                <div className="db-status-bar-wrap">
                  <div
                    className="db-status-bar-fill"
                    style={{ width: `${s.pct * 2}px`, background: s.color }}
                  />
                </div>
                <span className="db-status-pct">{s.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters + ticket table */}
      <div className="db-table-section">
        <div className="db-filter-bar">
          <input
            className="db-search"
            type="text"
            placeholder="Search tickets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="db-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            <option value="All">Status: All</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            className="db-filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
          >
            <option value="All">Priority: All</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
          <button
            className="db-btn-create"
            onClick={() => navigate('/create-ticket')}
          >
            + Create Ticket
          </button>
        </div>

        <table className="db-table">
          <thead>
            <tr>
              <th>Ticket #</th>
              <th>Subject</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="db-table-empty">
                  No tickets match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id}>
                  <td className="db-ticket-id">{t.id}</td>
                  <td>{t.subject}</td>
                  <td>
                    <span
                      className="db-badge"
                      style={{
                        background: statusColor[t.status] + '22',
                        color: statusColor[t.status],
                        borderColor: statusColor[t.status] + '66',
                      }}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td>
                    <span
                      className="db-badge"
                      style={{
                        background: priorityColor[t.priority] + '22',
                        color: priorityColor[t.priority],
                        borderColor: priorityColor[t.priority] + '66',
                      }}
                    >
                      {t.priority}
                    </span>
                  </td>
                  <td>{t.created}</td>
                  <td>
                    <button
                      className="db-view-btn"
                      onClick={() => navigate(`/tickets/${t.id}`)}
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
