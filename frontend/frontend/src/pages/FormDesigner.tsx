import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import './FormDesigner.css'

// ── Types ─────────────────────────────────────────────────────────────────────

interface FormField {
  key: string
  label: string
  type: string
  required?: boolean
  displayOrder?: number
}

interface FormSchema {
  id: string
  name: string
  code: string
  version: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  fields: FormField[]
}

interface ApiList<T>  { success: boolean; data: T[] }
interface ApiItem<T>  { success: boolean; data: T }

// ── Canvas item ───────────────────────────────────────────────────────────────

interface DesignItem {
  id: string
  type: 'section' | 'field' | 'condition' | 'action'
  label: string
  fieldType?: string
}

const palette = [
  { id: 'p1', type: 'field'     as const, label: 'Text Field',            fieldType: 'TEXT'      },
  { id: 'p2', type: 'field'     as const, label: 'Dropdown',              fieldType: 'SELECT'    },
  { id: 'p3', type: 'field'     as const, label: 'Checkbox',              fieldType: 'CHECKBOX'  },
  { id: 'p4', type: 'field'     as const, label: 'Date Picker',           fieldType: 'DATE'      },
  { id: 'p5', type: 'field'     as const, label: 'Text Area',             fieldType: 'TEXTAREA'  },
  { id: 'p6', type: 'section'   as const, label: 'Section'                                       },
  { id: 'p7', type: 'condition' as const, label: 'Condition / Transition'                        },
  { id: 'p8', type: 'action'    as const, label: 'Action'                                        },
]

const FIELD_TYPES = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'DATETIME', 'SELECT', 'MULTISELECT', 'CHECKBOX', 'FILE']

let counter = 100

// ── Component ─────────────────────────────────────────────────────────────────

export default function FormDesigner() {
  const [schemas,       setSchemas]       = useState<FormSchema[]>([])
  const [activeSchema,  setActiveSchema]  = useState<FormSchema | null>(null)
  const [loadingList,   setLoadingList]   = useState(true)
  const [apiError,      setApiError]      = useState<string | null>(null)
  const [saveStatus,    setSaveStatus]    = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  // New-schema form
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [showNew, setShowNew] = useState(false)

  // Canvas state
  const [canvasItems, setCanvasItems] = useState<DesignItem[]>([])
  const [selected,    setSelected]    = useState<DesignItem | null>(null)
  const [dragOver,    setDragOver]    = useState(false)
  const [dragSrc,     setDragSrc]     = useState<typeof palette[0] | null>(null)

  // ── Load schema list ────────────────────────────────────────────────────
  function loadSchemas() {
    setLoadingList(true)
    api.get<ApiList<FormSchema>>('/form-schemas')
      .then(r => setSchemas(r.data))
      .catch(e => setApiError(e.message))
      .finally(() => setLoadingList(false))
  }

  useEffect(() => { loadSchemas() }, [])

  // ── When a schema is selected, load its fields into canvas ────────────
  function openSchema(schema: FormSchema) {
    setActiveSchema(schema)
    setCanvasItems(
      (schema.fields ?? []).map((f, i) => ({
        id: `f-${i}`,
        type: 'field' as const,
        label: f.label,
        fieldType: f.type,
      }))
    )
    setSelected(null)
  }

  // ── Create new schema ────────────────────────────────────────────────
  async function handleCreate() {
    if (!newName.trim() || !newCode.trim()) return
    setSaveStatus('saving')
    try {
      const r = await api.post<ApiItem<FormSchema>>('/form-schemas', {
        name: newName.trim(),
        code: newCode.trim().toLowerCase().replace(/\s+/g, '-'),
        fields: [],
      })
      setSchemas(prev => [r.data, ...prev])
      openSchema(r.data)
      setNewName(''); setNewCode(''); setShowNew(false)
      setSaveStatus('idle')
    } catch (e) {
      setApiError((e as Error).message)
      setSaveStatus('error')
    }
  }

  // ── Save canvas fields back to the backend (re-create schema) ────────
  async function handleSave() {
    if (!activeSchema) return
    setSaveStatus('saving')
    setApiError(null)
    const fields: FormField[] = canvasItems
      .filter(i => i.type === 'field')
      .map((i, idx) => ({
        key: i.label.toLowerCase().replace(/\s+/g, '_'),
        label: i.label,
        type: i.fieldType ?? 'TEXT',
        displayOrder: idx,
      }))
    try {
      // POST new version with same code + incremented version
      const r = await api.post<ApiItem<FormSchema>>('/form-schemas', {
        name: activeSchema.name,
        code: `${activeSchema.code}-v${activeSchema.version + 1}`,
        fields,
      })
      setActiveSchema(r.data)
      loadSchemas()
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (e) {
      setApiError((e as Error).message)
      setSaveStatus('error')
    }
  }

  // ── Publish ───────────────────────────────────────────────────────────
  async function handlePublish() {
    if (!activeSchema) return
    setSaveStatus('saving')
    try {
      const r = await api.post<ApiItem<FormSchema>>(`/form-schemas/${activeSchema.id}/publish`)
      setActiveSchema(r.data)
      setSchemas(prev => prev.map(s => s.id === r.data.id ? r.data : s))
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (e) {
      setApiError((e as Error).message)
      setSaveStatus('error')
    }
  }

  // ── Canvas drag/drop ──────────────────────────────────────────────────
  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    if (!dragSrc) return
    const item: DesignItem = {
      id: `ci-${++counter}`, type: dragSrc.type, label: dragSrc.label,
      fieldType: (dragSrc as typeof palette[0] & { fieldType?: string }).fieldType,
    }
    setCanvasItems(prev => [...prev, item])
    setSelected(item)
    setDragSrc(null)
  }

  function removeItem(id: string) {
    setCanvasItems(prev => prev.filter(i => i.id !== id))
    if (selected?.id === id) setSelected(null)
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="fd-wrapper">
      {/* Top bar: schema selector */}
      <div className="fd-topbar">
        <span className="fd-topbar-label">Form schema:</span>
        {loadingList ? (
          <span className="fd-topbar-loading">Loading…</span>
        ) : (
          <select className="fd-schema-select"
            value={activeSchema?.id ?? ''}
            onChange={e => {
              const s = schemas.find(x => x.id === e.target.value)
              if (s) openSchema(s)
            }}>
            <option value="">— select schema —</option>
            {schemas.map(s => (
              <option key={s.id} value={s.id}>
                {s.name} (v{s.version}) [{s.status}]
              </option>
            ))}
          </select>
        )}
        <button className="fd-btn-new" onClick={() => setShowNew(s => !s)}>+ New</button>
        {activeSchema && (
          <>
            <button className="fd-btn-save" disabled={saveStatus === 'saving'} onClick={handleSave}>
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? '✓ Saved' : 'Save'}
            </button>
            {activeSchema.status !== 'PUBLISHED' && (
              <button className="fd-btn-publish" onClick={handlePublish} disabled={saveStatus === 'saving'}>
                Publish
              </button>
            )}
            {activeSchema.status === 'PUBLISHED' && (
              <span className="fd-status-badge">✓ Published</span>
            )}
          </>
        )}
      </div>

      {/* New schema form */}
      {showNew && (
        <div className="fd-new-form">
          <input className="fd-prop-input" placeholder="Schema name" value={newName} onChange={e => setNewName(e.target.value)} />
          <input className="fd-prop-input" placeholder="Code slug (e.g. technical-issue)" value={newCode} onChange={e => setNewCode(e.target.value)} />
          <button className="fd-btn-add" onClick={handleCreate} disabled={!newName || !newCode}>Create</button>
          <button className="fd-btn-cancel" onClick={() => setShowNew(false)}>Cancel</button>
        </div>
      )}

      {apiError && <div className="fd-api-error">⚠ {apiError}</div>}

      {/* Three-column designer */}
      <div className="fd-columns">
        {/* Left: Palette */}
        <div className="fd-col fd-col-left">
          <h2 className="fd-col-heading">AVAILABLE ITEMS</h2>
          <div className="fd-palette">
            {palette.map(item => (
              <div
                key={item.id}
                className={`fd-palette-item fd-type-${item.type}`}
                draggable
                onDragStart={() => setDragSrc(item)}
                onDragEnd={() => setDragSrc(null)}
              >
                <span className="fd-drag-handle">≡</span>{item.label}
              </div>
            ))}
          </div>
        </div>

        {/* Middle: Canvas */}
        <div className="fd-col fd-col-center">
          <h2 className="fd-col-heading">DESIGN CANVAS / RULE FLOW</h2>
          <div
            className={`fd-canvas ${dragOver ? 'fd-canvas-dragover' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            {canvasItems.length === 0 ? (
              <div className="fd-canvas-empty">
                {activeSchema ? 'Drag items here' : 'Select or create a schema above'}
              </div>
            ) : (
              <div className="fd-canvas-items">
                <div className="fd-canvas-hint">Drag items here</div>
                {canvasItems.map(item => (
                  <div
                    key={item.id}
                    className={`fd-canvas-item fd-canvas-${item.type} ${selected?.id === item.id ? 'fd-canvas-item-selected' : ''}`}
                    onClick={() => setSelected(item)}
                  >
                    [ {item.label} ]
                    <button className="fd-remove-btn" onClick={e => { e.stopPropagation(); removeItem(item.id) }}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Properties */}
        <div className="fd-col fd-col-right">
          <h2 className="fd-col-heading">PROPERTIES</h2>
          {selected ? (
            <div className="fd-properties">
              <div className="fd-prop-group">
                <label className="fd-prop-label">Type</label>
                <p className="fd-prop-value">{selected.type}</p>
              </div>
              <div className="fd-prop-group">
                <label className="fd-prop-label" htmlFor="prop-label">Label</label>
                <input
                  id="prop-label"
                  className="fd-prop-input"
                  value={selected.label}
                  onChange={e => {
                    const updated = { ...selected, label: e.target.value }
                    setSelected(updated)
                    setCanvasItems(prev => prev.map(i => i.id === selected.id ? updated : i))
                  }}
                />
              </div>
              {selected.type === 'field' && (
                <div className="fd-prop-group">
                  <label className="fd-prop-label" htmlFor="prop-ftype">Field Type</label>
                  <select
                    id="prop-ftype"
                    className="fd-prop-select"
                    value={selected.fieldType ?? 'TEXT'}
                    onChange={e => {
                      const updated = { ...selected, fieldType: e.target.value }
                      setSelected(updated)
                      setCanvasItems(prev => prev.map(i => i.id === selected.id ? updated : i))
                    }}
                  >
                    {FIELD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <p className="fd-config-tag">[ configuration ]</p>
            </div>
          ) : (
            <div className="fd-properties fd-properties-empty">
              <p>Field label / type / options / description</p>
              {canvasItems.map(item => (
                <p key={item.id} className="fd-config-tag">[ configuration ]</p>
              ))}
            </div>
          )}
          <div className="fd-actions">
            <button className="fd-btn-add" onClick={handleSave} disabled={!activeSchema || saveStatus === 'saving'}>
              {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? '✓ Saved' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
