import { FinishGuide } from '../components/FinishGuide'
import { useState, type RefObject, type CSSProperties } from 'react'
import { useShades, patchShade } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { settingKind, usesPans } from '../../domain/products'
import { unitLabel, allFinishes } from '../features/editorOptions'
import { finishes } from '../../domain/controls.ts'
import { addShade, selectShade, removeShade } from '../features/sampling'
import type { PanRow } from '../features/types'

function useLabels() {
  const { kind, format } = useEditorDraft()
  const count = useShades((s) => s.rows.length)
  const pans = usesPans(kind, format)
  return { pans, label: (i: number) => unitLabel(i, count, pans) }
}

export function ShadeMatches({ canvas }: { canvas: RefObject<HTMLCanvasElement | null> }) {
  const { rows, focus, tiers } = useShades()
  const photos = tiers.length
  const { label } = useLabels()
  const count = rows.filter((r) => r.matched).length
  return (
    <div className="matches" id="panMatches">
      {rows.length > 0 && (
        <b>{count ? count + (count === 1 ? ' match' : ' matches') + ' · ' : ''}Select a shade</b>
      )}
      {rows.map((r, i) => {
        const tier = photos > 1 && r.point ? 'Interior ' + (r.tier + 1) : ''
        const meta = [r.f === 'Unknown' ? '' : r.f, tier].filter(Boolean).join(' / ')
        return (
          <button
            type="button"
            key={r.id}
            className={r.matched ? 'matched' : ''}
            aria-pressed={focus === i}
            onClick={() => {
              selectShade(r)
              if (r.point && canvas.current && !canvas.current.hidden)
                canvas.current.scrollIntoView({ block: 'nearest' })
            }}
          >
            <i style={{ '--swatch': r.c } as CSSProperties} />
            <span>
              {label(i)}
              {meta && <small>{meta}</small>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

const preference = 'aurea-show-finishes'
export function ShadeEntries() {
  const { rows, focus, tiers, removed } = useShades()
  const setting = useEditorDraft((s) => s.kind === settingKind)
  const { pans, label } = useLabels()
  const [show, setShow] = useState(() => localStorage.getItem(preference) !== 'off')
  const [multiple, setMultiple] = useState(false)
  const [finish, setFinish] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const count = rows.filter((r) => r.marked).length
  const active = rows[focus]
  // Photo markers and interior changes can also move the selection.
  if (editing !== null && (editing !== active?.id || !pans)) setEditing(null)
  const picking = multiple && rows.length > 1 && !setting
  function mark(test: (r: PanRow) => boolean) {
    useShades.setState({ rows: rows.map((r) => ({ ...r, marked: test(r) })) })
    setMessage('')
  }
  function apply() {
    useShades.setState({ rows: rows.map((r) => (r.marked ? { ...r, f: finish, marked: false } : r)) })
    setMessage('Applied ' + finish + ' to ' + count + (count === 1 ? ' shade' : ' shades'))
  }
  function undo() {
    if (!removed) return
    const next = [...rows]
    next.splice(removed.index, 0, { ...removed.row, marked: false })
    useShades.setState({ rows: next, focus: next.indexOf(active), removed: null })
  }
  return (
    <section id="entries">
      <div className="paletteTools">
        <strong>Colour swatches ({rows.length})</strong>
        {!setting && rows.length > 1 && (
          <button
            type="button"
            onClick={() => {
              mark(() => false)
              setMultiple(!picking)
              setEditing(null)
              setFinish('')
            }}
          >
            {picking ? 'Done' : 'Select multiple'}
          </button>
        )}
      </div>
      {!setting && (
        <div className="finishControls">
          {rows.length > 0 && (
            <label className="finishToggle">
              <input
                type="checkbox"
                checked={show}
                onChange={(e) => {
                  setShow(e.target.checked)
                  localStorage.setItem(preference, e.target.checked ? 'on' : 'off')
                }}
              />
              Show finishes
            </label>
          )}
          <FinishGuide id="finishHelp" />
        </div>
      )}
      {picking && (
        <div className="paletteTools shortcuts">
          <button type="button" onClick={() => mark(() => true)}>
            All
          </button>
          {tiers.length > 1 &&
            tiers.map((_, i) => (
              <button type="button" key={i} onClick={() => mark((r) => !!r.point && r.tier === i)}>
                Interior {i + 1}
              </button>
            ))}
          <button type="button" onClick={() => mark((r) => r.f === 'Unknown')}>
            Unassigned
          </button>
          <button type="button" onClick={() => mark(() => false)}>
            Clear
          </button>
        </div>
      )}
      <div className="panGrid">
        {rows.map((r, i) => {
          const title = label(i)
          const selected = picking ? r.marked : focus === i
          const canRename = pans && selected && !picking
          const numberAction = picking ? 'Select' : canRename ? 'Edit name for' : 'Locate'
          return (
            <div
              key={r.id}
              className={'entry' + (r.matched ? ' matched' : '') + (selected ? ' panActive' : '')}
            >
              <div className="fabricSwatch">
                {!picking && (
                  <input
                    className="panColour"
                    type="color"
                    aria-label={title + ' colour'}
                    value={r.c}
                    onClick={() => selectShade(r)}
                    onChange={(e) => patchShade(r.id, { c: e.target.value, manual: true, raw: undefined })}
                  />
                )}
                {show && !setting && (
                  <label className="finishChip">
                    <span className={r.f.length > 10 ? 'longFinish' : undefined} aria-hidden="true">
                      {r.f === 'Unknown' ? '+ Finish' : r.f}
                    </span>
                    <select
                      aria-label={title + ' finish'}
                      value={r.f}
                      onChange={(e) => patchShade(r.id, { f: e.target.value })}
                    >
                      {allFinishes.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </label>
                )}
                {(rows.length > 1 || pans) && (
                  <button
                    type="button"
                    className="panNumber"
                    aria-label={numberAction + ' ' + title + (r.n ? ' · ' + r.n : '')}
                    aria-expanded={canRename ? editing === r.id : undefined}
                    aria-pressed={selected}
                    onClick={() => {
                      if (picking) {
                        patchShade(r.id, { marked: !r.marked })
                        setMessage('')
                      } else if (canRename) {
                        setEditing(editing === r.id ? null : r.id)
                      } else {
                        selectShade(r)
                      }
                    }}
                  >
                    {picking && (
                      <i className="panColour" aria-hidden="true" style={{ backgroundColor: r.c }} />
                    )}
                    <span>{i + 1}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="removeShade"
                  aria-label={'Remove ' + title}
                  onClick={() => {
                    if (rows.length <= 2) setMultiple(false)
                    removeShade(r.id, true)
                  }}
                >
                  <span>×</span>
                </button>
              </div>
            </div>
          )
        })}
        <button type="button" id="more" aria-label="Add shade" onClick={addShade}>
          ＋
        </button>
      </div>
      <div className="paletteActions">
        {removed && (
          <div className="paletteTools removalNotice">
            <span role="status">Removed {removed.row.n || 'swatch'}</span>
            <button type="button" onClick={undo}>
              Undo
            </button>
            <button
              type="button"
              aria-label="Dismiss swatch removal message"
              title="Dismiss"
              onClick={() => useShades.setState({ removed: null })}
            >
              ×
            </button>
          </div>
        )}
        {pans && !picking && active && active.id === editing && (
          <label className="paletteTools">
            {label(focus)}
            <input
              className="panName"
              maxLength={100}
              placeholder="Pan name (optional)"
              value={active.n}
              onChange={(e) => patchShade(active.id, { n: e.target.value })}
            />
          </label>
        )}
        {picking && (
          <div id="bulkFinish">
            <small role="status">{message || count + ' selected'}</small>
            <div className="paletteTools">
              <select
                id="bulkType"
                aria-label="Bulk finish"
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
              >
                <option value="">Choose finish</option>
                {finishes.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <button
                type="button"
                className="primary"
                id="bulkApply"
                disabled={!finish || !count}
                onClick={apply}
              >
                Apply to {count}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
