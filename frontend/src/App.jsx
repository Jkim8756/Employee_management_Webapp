import { useState, useEffect, useRef } from 'react'
import { Routes, Route, useParams, useNavigate, useLocation, NavLink } from 'react-router-dom'

const API_EMPLOYEES = '/api/employees'
const API_ROSTER = '/api/roster'
const API_WORK_DATES = '/api/work_dates'
const API_POSITIONS = '/api/positions'

// ── Date helpers ─────────────────────────────────────────────────────────────

function parseDate(mmddyyyy) {
  const mm = mmddyyyy.slice(0, 2)
  const dd = mmddyyyy.slice(2, 4)
  const yyyy = mmddyyyy.slice(4, 8)
  return new Date(`${yyyy}-${mm}-${dd}T00:00:00`)
}

function formatDateMMDDYYYY(date) {
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const yyyy = String(date.getFullYear())
  return mm + dd + yyyy
}

function isoToMMDDYYYY(iso) {
  // iso = "2026-03-30"
  const [yyyy, mm, dd] = iso.split('-')
  return mm + dd + yyyy
}

function formatDateDisplay(mmddyyyy) {
  return parseDate(mmddyyyy).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}


function isValidDateParam(mmddyyyy) {
  if (!/^\d{8}$/.test(mmddyyyy)) return false
  return !isNaN(parseDate(mmddyyyy).getTime())
}

// ── Status helpers ────────────────────────────────────────────────────────────

const STATUS_OPTIONS = ['working', 'off']

const STATUS_STYLES = {
  working:  { background: '#dcfce7', color: '#15803d' },
  off:      { background: '#e5e7eb', color: '#c2410c' },
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December']

function getSunday(mmddyyyy) {
  const d = parseDate(mmddyyyy)
  d.setDate(d.getDate() - d.getDay())
  return d
}

function groupDates(dates) {
  const tree = {}
  for (const d of dates) {
    const date = parseDate(d)
    const year = date.getFullYear()
    const month = date.getMonth()
    const monthKey = `${year}-${String(month).padStart(2, '0')}`
    const sunday = getSunday(d)
    const weekKey = formatDateMMDDYYYY(sunday)

    if (!tree[year]) tree[year] = {}
    if (!tree[year][monthKey]) tree[year][monthKey] = { month, weeks: {} }
    if (!tree[year][monthKey].weeks[weekKey]) tree[year][monthKey].weeks[weekKey] = []
    tree[year][monthKey].weeks[weekKey].push(d)
  }
  return tree
}

function weekLabel(weekKey) {
  const start = parseDate(weekKey)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return `${fmt(start)} – ${fmt(end)}`
}

function Sidebar() {
  const [dates, setDates] = useState([])
  const [inputDate, setInputDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [collapsed, setCollapsed] = useState(new Set())

  useEffect(() => { fetchDates() }, [])

  async function fetchDates() {
    try {
      const res = await fetch('/api/workdates')
      if (!res.ok) return
      const data = await res.json()
      setDates(data.map(d => d.date).sort((a, b) => parseDate(a) - parseDate(b)))
    } catch {}
  }

  async function addDate() {
    if (!inputDate) return
    const mmddyyyy = isoToMMDDYYYY(inputDate)
    if (dates.includes(mmddyyyy)) return
    const dayOfWeek = DAYS[parseDate(mmddyyyy).getDay()]
    try {
      const res = await fetch('/api/workdates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: mmddyyyy, day_of_week: dayOfWeek }),
      })
      if (!res.ok) return
      setDates(prev => [...prev, mmddyyyy].sort((a, b) => parseDate(a) - parseDate(b)))
    } catch {}
  }

  async function removeDate(d) {
    try {
      await fetch(`/api/workdates/${d}`, { method: 'DELETE' })
      setDates(prev => prev.filter(x => x !== d))
    } catch {}
  }

  function toggle(key) {
    setCollapsed(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const tree = groupDates(dates)

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <NavLink to="/" className="sidebar-title">Roster Dates</NavLink>
      </div>

      <div className="sidebar-add">
        <input
          type="date"
          className="sidebar-date-input"
          value={inputDate}
          onChange={e => setInputDate(e.target.value)}
        />
        <button className="btn btn-sidebar-add" onClick={addDate}>Add</button>
      </div>

      <nav className="sidebar-nav">
        {dates.length === 0 && <p className="sidebar-empty">No dates added yet.</p>}

        {Object.keys(tree).sort().map(year => {
          const yearCollapsed = collapsed.has(year)
          return (
            <div key={year}>
              <button className="group-toggle group-year" onClick={() => toggle(year)}>
                <span className="toggle-arrow">{yearCollapsed ? '▶' : '▼'}</span>
                {year}
              </button>

              {!yearCollapsed && Object.keys(tree[year]).sort().map(monthKey => {
                const { month, weeks } = tree[year][monthKey]
                const monthCollapsed = collapsed.has(monthKey)
                return (
                  <div key={monthKey}>
                    <button className="group-toggle group-month" onClick={() => toggle(monthKey)}>
                      <span className="toggle-arrow">{monthCollapsed ? '▶' : '▼'}</span>
                      {MONTHS[month]}
                    </button>

                    {!monthCollapsed && Object.keys(weeks).sort().map(weekKey => {
                      const weekCollapsed = collapsed.has(weekKey)
                      return (
                        <div key={weekKey}>
                          <button className="group-toggle group-week" onClick={() => toggle(weekKey)}>
                            <span className="toggle-arrow">{weekCollapsed ? '▶' : '▼'}</span>
                            {weekLabel(weekKey)}
                          </button>

                          {!weekCollapsed && weeks[weekKey].map(d => {
                            const day = DAYS[parseDate(d).getDay()].slice(0, 3).toUpperCase()
                            return (
                              <div key={d} className="sidebar-item sidebar-date-row">
                                <NavLink
                                  to={`/${d}`}
                                  className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
                                >
                                  <span className="day-badge">{day}</span>
                                  {parseDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </NavLink>
                                <button className="sidebar-remove" title="Remove" onClick={() => removeDate(d)}>✕</button>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function PositionBadge({ position }) {
  return (
    <span className={`badge badge-${position}`}>
      {position.charAt(0).toUpperCase() + position.slice(1)}
    </span>
  )
}

function AddEmployeeForm({ onAdd, onCancel }) {
  const [form, setForm] = useState({ eid: '', name: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.eid.trim() || !form.name.trim()) { setError('EID and Name are required.'); return }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(API_EMPLOYEES, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eid: form.eid.trim(), name: form.name.trim() }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || `Server error ${res.status}`)
      }
      onAdd(await res.json())
      setForm({ eid: '', name: '' })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <h3 className="add-form-title">Add New Employee</h3>
      {error && <div className="form-error">{error}</div>}
      <div className="add-form-fields">
        <div className="form-group">
          <label htmlFor="add-eid">EID</label>
          <input id="add-eid" name="eid" type="text" placeholder="e.g. E001" value={form.eid} onChange={handleChange} autoFocus />
        </div>
        <div className="form-group">
          <label htmlFor="add-name">Name</label>
          <input id="add-name" name="name" type="text" placeholder="Full name" value={form.name} onChange={handleChange} />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-add" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</button>
          <button type="button" className="btn btn-cancel" onClick={onCancel} disabled={submitting}>Cancel</button>
        </div>
      </div>
    </form>
  )
}

// EditableRow for employee list page (name only)
function EditableRow({ employee, onSave, onCancel }) {
  const [name, setName] = useState(employee.name)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSave() {
    if (!name.trim()) { setError('Name is required.'); return }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(`${API_EMPLOYEES}/${employee.eid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || `Server error ${res.status}`)
      }
      onSave(await res.json())
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <tr className="editing-row">
      <td>{employee.eid}</td>
      <td>
        <input name="name" type="text" className="inline-input" value={name} onChange={e => setName(e.target.value)} autoFocus />
        {error && <div className="inline-error">{error}</div>}
      </td>
      <td>
        <div className="row-actions">
          <button className="btn btn-icon btn-save" title="Save" onClick={handleSave} disabled={submitting}>{submitting ? '…' : '✓'}</button>
          <button className="btn btn-icon btn-cancel-edit" title="Cancel" onClick={onCancel} disabled={submitting}>✕</button>
        </div>
      </td>
    </tr>
  )
}

// EditableRow for roster page (name + position + status)
function RosterEditableRow({ employee, positions, date, onSave, onCancel }) {
  const [name, setName] = useState(employee.name)
  const [pid, setPid] = useState(() => {
    const match = positions.find(p => p.position === employee.position)
    return match ? String(match.pid) : String(positions[0]?.pid ?? '')
  })
  const [status, setStatus] = useState(employee.status ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSave() {
    if (!name.trim()) { setError('Name is required.'); return }
    setSubmitting(true)
    setError('')
    try {
      // Update name
      const nameRes = await fetch(`${API_EMPLOYEES}/${employee.eid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!nameRes.ok) throw new Error(`Name update failed`)

      // Update position via work_dates
      await fetch(`${API_WORK_DATES}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eid: employee.eid, pid: Number(pid), date_worked: date }),
      })

      // Update status if set
      if (status) {
        await fetch(`${API_ROSTER}/${date}/${employee.eid}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        })
      }

      const posName = positions.find(p => String(p.pid) === String(pid))?.position ?? employee.position
      onSave({ ...employee, name: name.trim(), position: posName, status: status || null })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <tr className="editing-row">
      <td>{employee.eid}</td>
      <td>
        <input type="text" className="inline-input" value={name} onChange={e => setName(e.target.value)} autoFocus />
        {error && <div className="inline-error">{error}</div>}
      </td>
      <td>
        <select className="inline-select" value={pid} onChange={e => setPid(e.target.value)}>
          {positions.map(p => <option key={p.pid} value={p.pid}>{p.position.charAt(0).toUpperCase() + p.position.slice(1)}</option>)}
        </select>
      </td>
      <td>
        <select className="inline-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">—</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
      </td>
      <td>
        <div className="row-actions">
          <button className="btn btn-icon btn-save" title="Save" onClick={handleSave} disabled={submitting}>{submitting ? '…' : '✓'}</button>
          <button className="btn btn-icon btn-cancel-edit" title="Cancel" onClick={onCancel} disabled={submitting}>✕</button>
        </div>
      </td>
    </tr>
  )
}

function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? { background: '#f3f4f6', color: '#9ca3af' }
  return (
    <span className="status-badge" style={{ background: style.background, color: style.color }}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : '—'}
    </span>
  )
}

// ── Work Log Expanded Row ─────────────────────────────────────────────────────

function WorkLogRow({ eid }) {
  const [logs, setLogs] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetch(`${API_EMPLOYEES}/${eid}/work_log`)
      .then(r => r.json())
      .then(setLogs)
      .catch(() => setLogs([]))
  }, [eid])

  return (
    <tr className="work-log-row">
      <td colSpan={3}>
        {logs === null && <span className="work-log-loading">Loading…</span>}
        {logs !== null && logs.length === 0 && <span className="work-log-empty">No work history found.</span>}
        {logs !== null && logs.length > 0 && (
          <div className="work-log-list">
            <span className="work-log-label">Recent work</span>
            <ul className="work-log-ul">
              {logs.map(log => (
                <li
                  key={log.date_worked}
                  className="work-log-item"
                  onClick={() => navigate(`/${log.date_worked}`, { state: { highlightEid: eid } })}
                >
                  <span className="work-log-position">{log.position.charAt(0).toUpperCase() + log.position.slice(1)}</span>
                  <span className="work-log-date">{formatDateDisplay(log.date_worked)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </td>
    </tr>
  )
}

// ── Employee List Page (/) ────────────────────────────────────────────────────

function EmployeeListPage() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingEid, setEditingEid] = useState(null)
  const [expandedEid, setExpandedEid] = useState(null)

  useEffect(() => { fetchEmployees() }, [])

  async function fetchEmployees() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(API_EMPLOYEES)
      if (!res.ok) throw new Error(`Server responded with ${res.status}`)
      setEmployees(await res.json())
    } catch {
      setError('Could not connect to the API. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(eid, name) {
    if (!window.confirm(`Delete employee "${name}" (${eid})?`)) return
    try {
      const res = await fetch(`${API_EMPLOYEES}/${eid}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`Server responded with ${res.status}`)
      setEmployees(prev => prev.filter(e => e.eid !== eid))
      if (editingEid === eid) setEditingEid(null)
    } catch (err) {
      alert(`Failed to delete: ${err.message}`)
    }
  }

  const query = searchQuery.trim().toLowerCase()
  const displayed = query
    ? employees.filter(e => e.name.toLowerCase().includes(query) || e.eid.toLowerCase().includes(query))
    : employees

  return (
    <main className="app-main">
      <div className="toolbar">
        <input className="search-input" type="text" placeholder="Search by name or EID…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        <button className="btn btn-add" onClick={() => { setShowAddForm(p => !p); setEditingEid(null) }}>
          {showAddForm ? '✕ Cancel' : '+ Add Employee'}
        </button>
      </div>

      {showAddForm && (
        <AddEmployeeForm
          onAdd={emp => { setEmployees(prev => [...prev, emp]); setShowAddForm(false) }}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {loading && <div className="status-message loading">Loading employees…</div>}
      {!loading && error && (
        <div className="status-message error">
          <strong>Error:</strong> {error}
          <button className="btn btn-retry" onClick={fetchEmployees}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="summary">
            Showing <strong>{displayed.length}</strong> employee{displayed.length !== 1 ? 's' : ''}
          </div>
          <div className="table-wrapper">
            <table className="employee-table">
              <thead>
                <tr><th>EID</th><th>Name</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {displayed.length === 0 ? (
                  <tr><td colSpan={3} className="empty-row">No employees found.</td></tr>
                ) : displayed.map(emp =>
                  editingEid === emp.eid ? (
                    <EditableRow
                      key={emp.eid}
                      employee={emp}
                      onSave={updated => { setEmployees(prev => prev.map(e => e.eid === updated.eid ? updated : e)); setEditingEid(null) }}
                      onCancel={() => setEditingEid(null)}
                    />
                  ) : (
                    <>
                      <tr
                        key={emp.eid}
                        className={`employee-row${expandedEid === emp.eid ? ' expanded' : ''}`}
                        onClick={() => setExpandedEid(prev => prev === emp.eid ? null : emp.eid)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{emp.eid}</td>
                        <td>{emp.name}</td>
                        <td onClick={e => e.stopPropagation()}>
                          <div className="row-actions">
                            <button className="btn btn-icon btn-edit" title="Edit" onClick={() => { setEditingEid(emp.eid); setShowAddForm(false); setExpandedEid(null) }}>✏</button>
                            <button className="btn btn-icon btn-delete" title="Delete" onClick={() => handleDelete(emp.eid, emp.name)}>🗑</button>
                          </div>
                        </td>
                      </tr>
                      {expandedEid === emp.eid && <WorkLogRow key={`log-${emp.eid}`} eid={emp.eid} />}
                    </>
                  )
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  )
}

// ── Roster Page (/:date) ──────────────────────────────────────────────────────

function RosterPage() {
  const { date } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [employees, setEmployees] = useState([])
  const [available, setAvailable] = useState([])
  const [positions, setPositions] = useState([])
  const [selectedPid, setSelectedPid] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [positionFilter, setPositionFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showAssignPanel, setShowAssignPanel] = useState(false)
  const [checkedEids, setCheckedEids] = useState(new Set())
  const [editingEid, setEditingEid] = useState(null)
  const [blinkEid, setBlinkEid] = useState(null)
  const rowRefs = useRef({})

  useEffect(() => {
    if (!isValidDateParam(date)) { navigate('/', { replace: true }); return }
    fetchRoster()
    fetch(API_POSITIONS).then(r => r.json()).then(data => {
      setPositions(data)
      const defaults = {}
      data.forEach(p => { defaults[p.pid] = p.pid })
      setSelectedPid(prev => ({ ...defaults, ...prev }))
    }).catch(() => {})
  }, [date])

  // Blink the highlighted row after roster loads
  useEffect(() => {
    const eid = location.state?.highlightEid
    if (!eid || loading) return
    setBlinkEid(eid)
    const el = rowRefs.current[eid]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const timer = setTimeout(() => setBlinkEid(null), 1500)
    return () => clearTimeout(timer)
  }, [loading, location.state])

  async function fetchRoster() {
    setLoading(true)
    setError('')
    try {
      const [rosterRes, availRes] = await Promise.all([
        fetch(`${API_ROSTER}/${date}`),
        fetch(`${API_WORK_DATES}/${date}/available`),
      ])
      if (!rosterRes.ok) throw new Error(`Server responded with ${rosterRes.status}`)
      setEmployees(await rosterRes.json())
      setAvailable(availRes.ok ? await availRes.json() : [])
    } catch {
      setError('Could not connect to the API. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  async function handleAssign(eid) {
    const pid = selectedPid[eid] ?? positions[0]?.pid
    if (!pid) return
    try {
      const res = await fetch(API_WORK_DATES, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eid, pid: Number(pid), date_worked: date }),
      })
      if (!res.ok) throw new Error(`Server responded with ${res.status}`)
      const assigned = await res.json()
      setEmployees(prev => [...prev, { ...assigned, status: null }])
      setAvailable(prev => prev.filter(e => e.eid !== eid))
    } catch (err) {
      alert(`Failed to assign: ${err.message}`)
    }
  }

  async function handleAddAll() {
    const eidsToAdd = [...checkedEids]
    const added = []
    for (const eid of eidsToAdd) {
      const pid = selectedPid[eid] ?? positions[0]?.pid
      if (!pid) continue
      try {
        const res = await fetch(API_WORK_DATES, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eid, pid: Number(pid), date_worked: date }),
        })
        if (res.ok) {
          const assigned = await res.json()
          added.push({ assigned, eid })
        }
      } catch {}
    }
    if (added.length > 0) {
      setEmployees(prev => [...prev, ...added.map(r => ({ ...r.assigned, status: null }))])
      setAvailable(prev => prev.filter(e => !added.find(r => r.eid === e.eid)))
    }
    setCheckedEids(new Set())
  }

  async function handleRemove(eid, name) {
    if (!window.confirm(`Remove "${name}" from this date's roster?`)) return
    try {
      const res = await fetch(`${API_WORK_DATES}/${date}/${eid}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`Server responded with ${res.status}`)
      const removed = employees.find(e => e.eid === eid)
      setEmployees(prev => prev.filter(e => e.eid !== eid))
      if (removed) setAvailable(prev => [...prev, { eid: removed.eid, name: removed.name }])
      if (editingEid === eid) setEditingEid(null)
    } catch (err) {
      alert(`Failed to remove: ${err.message}`)
    }
  }


  const positionFiltered = positionFilter === 'all' ? employees : employees.filter(e => e.position === positionFilter)
  const query = searchQuery.trim().toLowerCase()
  const displayed = query
    ? positionFiltered.filter(e => e.name.toLowerCase().includes(query) || e.eid.toLowerCase().includes(query))
    : positionFiltered

  const supervisorCount = displayed.filter(e => e.position === 'supervisor').length
  const workerCount = displayed.filter(e => e.position === 'worker').length

  return (
    <main className="app-main">
      <div className="page-date-heading">{formatDateDisplay(date)}</div>

      <div className="toolbar">
        <div className="filter-group">
          <button className={`btn btn-filter ${positionFilter === 'all' ? 'active' : ''}`} onClick={() => setPositionFilter('all')}>All</button>
          <button className={`btn btn-filter ${positionFilter === 'supervisor' ? 'active' : ''}`} onClick={() => setPositionFilter('supervisor')}>Supervisors</button>
          <button className={`btn btn-filter ${positionFilter === 'worker' ? 'active' : ''}`} onClick={() => setPositionFilter('worker')}>Workers</button>
        </div>
        <input className="search-input" type="text" placeholder="Search by name or EID…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        {showAssignPanel && (
          <button
            className="btn btn-add-all"
            onClick={handleAddAll}
            disabled={checkedEids.size === 0}
          >
            Add All{checkedEids.size > 0 ? ` (${checkedEids.size})` : ''}
          </button>
        )}
        <button className="btn btn-add" onClick={() => { setShowAssignPanel(p => !p); setCheckedEids(new Set()) }}>
          {showAssignPanel ? '✕ Close' : '+ Add to Roster'}
        </button>
      </div>

      {showAssignPanel && (
        <div className="assign-panel">
          <div className="assign-panel-header">
            <div className="assign-panel-title">Available Employees</div>
            {available.length > 0 && (
              <div className="assign-select-controls">
                <button className="btn-select-toggle" onClick={() => setCheckedEids(new Set(available.map(e => e.eid)))}>Select All</button>
                <button className="btn-select-toggle" onClick={() => setCheckedEids(new Set())}>Deselect All</button>
              </div>
            )}
          </div>
          {available.length === 0
            ? <p className="assign-empty">All employees are assigned to this date.</p>
            : available.map(emp => (
              <div key={emp.eid} className="assign-row">
                <input
                  type="checkbox"
                  className="assign-checkbox"
                  checked={checkedEids.has(emp.eid)}
                  onChange={e => setCheckedEids(prev => {
                    const next = new Set(prev)
                    e.target.checked ? next.add(emp.eid) : next.delete(emp.eid)
                    return next
                  })}
                />
                <span className="assign-name">{emp.name}</span>
                <span className="assign-eid">{emp.eid}</span>
                <select
                  className="inline-select"
                  value={selectedPid[emp.eid] ?? positions[0]?.pid ?? ''}
                  onChange={e => setSelectedPid(prev => ({ ...prev, [emp.eid]: e.target.value }))}
                >
                  {positions.map(p => <option key={p.pid} value={p.pid}>{p.position.charAt(0).toUpperCase() + p.position.slice(1)}</option>)}
                </select>
                <button
                  className="btn btn-assign"
                  onClick={() => handleAssign(emp.eid)}
                  disabled={checkedEids.size > 0}
                >+ Add</button>
              </div>
            ))
          }
        </div>
      )}

      {loading && <div className="status-message loading">Loading roster…</div>}
      {!loading && error && (
        <div className="status-message error">
          <strong>Error:</strong> {error}
          <button className="btn btn-retry" onClick={fetchRoster}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="summary">
            Showing <strong>{displayed.length}</strong> employee{displayed.length !== 1 ? 's' : ''} (
            <strong>{supervisorCount}</strong> supervisor{supervisorCount !== 1 ? 's' : ''},{' '}
            <strong>{workerCount}</strong> worker{workerCount !== 1 ? 's' : ''})
          </div>
          <div className="table-wrapper">
            <table className="employee-table">
              <thead>
                <tr><th>EID</th><th>Name</th><th>Position</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {displayed.length === 0 ? (
                  <tr><td colSpan={5} className="empty-row">No employees assigned to this date.</td></tr>
                ) : displayed.map(emp =>
                  editingEid === emp.eid ? (
                    <RosterEditableRow
                      key={emp.eid}
                      employee={emp}
                      positions={positions}
                      date={date}
                      onSave={updated => { setEmployees(prev => prev.map(e => e.eid === updated.eid ? updated : e)); setEditingEid(null) }}
                      onCancel={() => setEditingEid(null)}
                    />
                  ) : (
                    <tr
                      key={emp.eid}
                      ref={el => rowRefs.current[emp.eid] = el}
                      className={blinkEid === emp.eid ? 'row-blink' : ''}
                    >
                      <td>{emp.eid}</td>
                      <td>{emp.name}</td>
                      <td><PositionBadge position={emp.position} /></td>
                      <td><StatusBadge status={emp.status ?? null} /></td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-icon btn-edit" title="Edit" onClick={() => setEditingEid(emp.eid)}>✏</button>
                          <button className="btn btn-icon btn-delete" title="Remove from roster" onClick={() => handleRemove(emp.eid, emp.name)}>✕</button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  )
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <NavLink to="/" className="app-title">Employee Dashboard</NavLink>
      </header>
      <div className="app-body">
        <Sidebar />
        <div className="app-content">
          <Routes>
            <Route path="/" element={<EmployeeListPage />} />
            <Route path="/:date" element={<RosterPage />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
