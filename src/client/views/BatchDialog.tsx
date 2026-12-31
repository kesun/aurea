import { formatMaterials } from '../../domain/materials'
import { useRef, useState, useLayoutEffect } from 'react'
import { Dialog } from '../components/Dialog'
import { endSelection, useSelection, selectionId } from '../stores/selection'
import { useNavigation } from '../stores/navigation'
import { useConnection } from '../stores/connection'
import type { GridData } from '../stores/results'
import { batchFields, batchUpdate } from '../features/bulk'
import { suggestions } from '../features/suggestions'
import { writeShared } from '../features/sync'
import { currentInventory } from '../api/library'

type Field = 'size' | 'material' | 'place'
type Patch = Partial<Record<Field, string>> & { setAside?: boolean }
export function BatchDialog({ grid }: { grid: GridData }) {
  const { ids, library } = useSelection()
  const fashion = useNavigation((s) => s.world === 'fashion')
  const busy = useConnection((s) => s.busy)
  const offline = useConnection((s) => s.offline)
  const preferredMode = useConnection((s) => s.preferredMode)
  const visible = grid.kind === 'products' ? grid.cards.map((c) => selectionId(c.row.p)) : []
  const selected = new Set(library?.filter((p) => ids.has(selectionId(p))))
  const count = selected.size
  const hidden = count - visible.filter((id) => ids.has(id)).length
  const label = count + ' selected' + (hidden ? ' · ' + hidden + ' outside filters' : '')
  const [values, setValues] = useState<Patch>({})
  const [clear, setClear] = useState<Partial<Record<Field, boolean>>>({})
  const dialog = useRef<HTMLDialogElement>(null)
  const all = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (library) all.current?.focus({ preventScroll: true })
    else dialog.current?.close()
  }, [library])
  const patch: Patch = {}
  if (values.setAside !== undefined) patch.setAside = values.setAside
  for (const key of ['place', 'size', 'material'] as const) {
    if (clear[key]) patch[key] = ''
    else if (values[key]?.trim())
      patch[key] = key === 'material' ? formatMaterials(values[key]) : values[key].trim()
  }
  const changed = [...selected].filter((p) =>
    Object.entries(patch).some(
      ([key, value]) => value !== (key === 'setAside' ? !!p.setAside : p[key as keyof typeof p] || ''),
    ),
  ).length
  function valid() {
    return !busy && !offline && !preferredMode && library === currentInventory().items && count > 0
  }
  function remove() {
    if (!valid() || !library) return
    const unit = (fashion ? 'fashion item' : 'product') + (count === 1 ? '' : 's')
    const warning = hidden ? '\n\n' + hidden + ' selected outside the current filters.' : ''
    if (
      confirm(
        'Delete ' +
          count +
          ' selected ' +
          unit +
          ' from your collection?' +
          warning +
          '\n\nThis cannot be undone.',
      )
    )
      void writeShared(
        'batchDelete',
        library.filter((p) => !selected.has(p)),
        { keepFilters: true },
      )
  }
  return (
    <>
      <div id="batchBar" hidden={!library}>
        <span id="batchCount" role="status">
          {label}
        </span>
        <button
          ref={all}
          id="batchAll"
          disabled={visible.every((id) => ids.has(id))}
          onClick={() => useSelection.setState({ ids: new Set([...ids, ...visible]) })}
        >
          Select all ({visible.length})
        </button>
        <button id="batchClear" disabled={!count} onClick={() => useSelection.setState({ ids: new Set() })}>
          Clear
        </button>
        <button id="batchCancel" onClick={endSelection}>
          Cancel
        </button>
        <button
          id="batchDelete"
          aria-busy={busy === 'batchDelete'}
          type="button"
          disabled={!count || !!busy}
          onClick={remove}
        >
          {busy === 'batchDelete' ? 'Deleting…' : 'Delete'}
        </button>
        <button
          className="primary"
          id="batchEdit"
          disabled={!count || !!busy}
          onClick={() => {
            setValues({})
            setClear({})
            dialog.current?.showModal()
          }}
        >
          Edit
        </button>
      </div>
      <Dialog ref={dialog} id="batchDialog" aria-labelledby="batchTitle">
        <form
          id="batchForm"
          onSubmit={(e) => {
            e.preventDefault()
            if (library && valid() && changed)
              void writeShared('batchApply', batchUpdate(library, selected, patch), { keepFilters: true })
          }}
        >
          <div className="row editorHeader">
            <h2 id="batchTitle">Bulk edit</h2>
            <button
              type="button"
              id="batchClose"
              className="right"
              disabled={!!busy}
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
          </div>
          <p id="batchHint">{label}. Blank fields stay unchanged. Choose Clear to remove a value.</p>
          <div id="batchFields">
            {library &&
              batchFields(fashion).map(([key, name]) =>
                key === 'setAside' ? (
                  <label key={key}>
                    Availability
                    <select
                      data-field={key}
                      value={values.setAside === undefined ? '' : values.setAside ? 'pause' : 'use'}
                      onChange={(e) =>
                        setValues({
                          ...values,
                          setAside: e.currentTarget.value ? e.currentTarget.value === 'pause' : undefined,
                        })
                      }
                    >
                      <option value="">Keep current</option>
                      <option value="use">Available for Playground</option>
                      <option value="pause">Set aside</option>
                    </select>
                  </label>
                ) : (
                  <div key={key} className="batchLine">
                    <label>
                      {name}
                      <input
                        data-field={key}
                        list={'values-' + key}
                        placeholder="Keep current"
                        autoComplete="off"
                        disabled={clear[key]}
                        value={values[key] ?? ''}
                        onChange={(e) => setValues({ ...values, [key]: e.currentTarget.value })}
                      />
                    </label>
                    <datalist id={'values-' + key}>
                      {suggestions(key).map((v) => (
                        <option key={v} value={v} />
                      ))}
                    </datalist>
                    <label>
                      <input
                        type="checkbox"
                        id={'erase-' + key}
                        checked={!!clear[key]}
                        onChange={(e) => setClear({ ...clear, [key]: e.currentTarget.checked })}
                      />{' '}
                      Clear
                    </label>
                  </div>
                ),
              )}
          </div>
          <div className="row batchFooter">
            <small id="batchChanges" role="status">
              {changed ? changed + ' will change' : 'No changes'}
            </small>
            <button
              className="right primary"
              id="batchApply"
              aria-busy={busy === 'batchApply'}
              disabled={!changed || !!busy}
            >
              {busy === 'batchApply' ? 'Applying…' : 'Apply changes'}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
