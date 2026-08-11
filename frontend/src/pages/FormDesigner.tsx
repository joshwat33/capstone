import { useState } from 'react'
import './FormDesigner.css'

interface DesignItem {
  id: string
  type: 'section' | 'field' | 'condition' | 'action'
  label: string
}

const palette = [
  { id: 'field-text', type: 'field' as const, label: 'Text Field' },
  { id: 'field-select', type: 'field' as const, label: 'Dropdown' },
  { id: 'field-checkbox', type: 'field' as const, label: 'Checkbox' },
  { id: 'field-date', type: 'field' as const, label: 'Date Picker' },
  { id: 'field-textarea', type: 'field' as const, label: 'Text Area' },
  { id: 'section-block', type: 'section' as const, label: 'Section' },
  { id: 'condition-block', type: 'condition' as const, label: 'Condition / Transition' },
  { id: 'action-block', type: 'action' as const, label: 'Action' },
]

let idCounter = 100

export default function FormDesigner() {
  const [canvasItems, setCanvasItems] = useState<DesignItem[]>([
    { id: 'c1', type: 'section', label: 'Section' },
    { id: 'c2', type: 'field', label: 'Field A' },
    { id: 'c3', type: 'field', label: 'Field B' },
    { id: 'c4', type: 'condition', label: 'Condition / Transition' },
    { id: 'c5', type: 'action', label: 'Action' },
  ])
  const [selected, setSelected] = useState<DesignItem | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [dragSource, setDragSource] = useState<(typeof palette)[0] | null>(null)
  const [saved, setSaved] = useState(false)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    if (!dragSource) return
    const newItem: DesignItem = {
      id: `ci-${++idCounter}`,
      type: dragSource.type,
      label: dragSource.label,
    }
    setCanvasItems((prev) => [...prev, newItem])
    setSelected(newItem)
    setDragSource(null)
  }

  function removeItem(id: string) {
    setCanvasItems((prev) => prev.filter((i) => i.id !== id))
    if (selected?.id === id) setSelected(null)
  }

  const typeLabel: Record<string, string> = {
    section: 'Section Block',
    field: 'Form Field',
    condition: 'Condition / Transition',
    action: 'Action Block',
  }

  return (
    <div className="fd-wrapper">
      {/* Three-column designer */}
      <div className="fd-columns">
        {/* Left: Available Items */}
        <div className="fd-col fd-col-left">
          <h2 className="fd-col-heading">AVAILABLE ITEMS</h2>
          <div className="fd-palette">
            {palette.map((item) => (
              <div
                key={item.id}
                className={`fd-palette-item fd-type-${item.type}`}
                draggable
                onDragStart={() => setDragSource(item)}
                onDragEnd={() => setDragSource(null)}
              >
                <span className="fd-drag-handle">≡</span>
                {item.label}
              </div>
            ))}
          </div>
        </div>

        {/* Middle: Design Canvas */}
        <div className="fd-col fd-col-center">
          <h2 className="fd-col-heading">DESIGN CANVAS / RULE FLOW</h2>
          <div
            className={`fd-canvas ${isDragOver ? 'fd-canvas-dragover' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            {canvasItems.length === 0 ? (
              <div className="fd-canvas-empty">Drag items here</div>
            ) : (
              <div className="fd-canvas-items">
                <div className="fd-canvas-hint">Drag items here</div>
                {canvasItems.map((item) => (
                  <div
                    key={item.id}
                    className={`fd-canvas-item fd-canvas-${item.type} ${
                      selected?.id === item.id ? 'fd-canvas-item-selected' : ''
                    }`}
                    onClick={() => setSelected(item)}
                  >
                    [ {item.label} ]
                    <button
                      className="fd-remove-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeItem(item.id)
                      }}
                      title="Remove"
                    >
                      ×
                    </button>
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
                <p className="fd-prop-value">{typeLabel[selected.type]}</p>
              </div>
              <div className="fd-prop-group">
                <label className="fd-prop-label" htmlFor="prop-label">
                  Label
                </label>
                <input
                  id="prop-label"
                  className="fd-prop-input"
                  value={selected.label}
                  onChange={(e) => {
                    const updated = { ...selected, label: e.target.value }
                    setSelected(updated)
                    setCanvasItems((prev) =>
                      prev.map((i) => (i.id === selected.id ? updated : i))
                    )
                  }}
                />
              </div>
              {selected.type === 'field' && (
                <>
                  <div className="fd-prop-group">
                    <label className="fd-prop-label" htmlFor="prop-field-type">
                      Field Type
                    </label>
                    <select id="prop-field-type" className="fd-prop-select">
                      <option>Text</option>
                      <option>Dropdown</option>
                      <option>Checkbox</option>
                      <option>Date</option>
                      <option>Textarea</option>
                    </select>
                  </div>
                  <div className="fd-prop-group">
                    <label className="fd-prop-label" htmlFor="prop-required">
                      <input id="prop-required" type="checkbox" /> Required
                    </label>
                  </div>
                  <div className="fd-prop-group">
                    <label className="fd-prop-label" htmlFor="prop-desc">
                      Description / Help text
                    </label>
                    <input
                      id="prop-desc"
                      className="fd-prop-input"
                      placeholder="Optional help text…"
                    />
                  </div>
                </>
              )}
              {selected.type === 'condition' && (
                <div className="fd-prop-group">
                  <label className="fd-prop-label" htmlFor="prop-condition">
                    Condition expression
                  </label>
                  <input
                    id="prop-condition"
                    className="fd-prop-input"
                    placeholder="e.g. impact == 'High'"
                  />
                </div>
              )}
              <p className="fd-config-tag">[ configuration ]</p>
            </div>
          ) : (
            <div className="fd-properties fd-properties-empty">
              <p>Field label / type / options / description</p>
              {canvasItems.map((item) => (
                <p key={item.id} className="fd-config-tag">
                  [ configuration ]
                </p>
              ))}
            </div>
          )}

          <div className="fd-actions">
            <button
              className="fd-btn-add"
              onClick={() => {
                setSaved(true)
                setTimeout(() => setSaved(false), 2000)
              }}
            >
              {saved ? '✓ Saved' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
