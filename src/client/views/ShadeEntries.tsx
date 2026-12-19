import { useRef, useState, type RefObject, type CSSProperties } from 'react'
import { useShades, patchShade } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { useConnection } from '../stores/connection'
import { settingKind, usesPans } from '../../domain/products'
import { unitLabel, allFinishes } from '../features/editorOptions'
import { finishes } from '../features/controls'
import { entry, selectShade, removeShade } from '../features/sampling'
import type { PanRow } from '../features/types'

function useLabels() {
  const { kind, format } = useEditorDraft()
  const count = useShades((s) => s.rows.length)
  const pans = usesPans(kind, format)
  return { pans, label: (i: number) => unitLabel(i, count, pans) }
}

type Props = { entries: RefObject<HTMLDivElement | null> }
export function ShadeMatches({ entries, canvas }: Props & { canvas: RefObject<HTMLCanvasElement | null> }) {
  const { rows, focus, tiers } = useShades()
  const photos = tiers.length
  const { label } = useLabels()
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const count = rows.filter((r) => r.matched).length
  return (
    <div className="matches" id="panMatches">
      {rows.length > 0 && (
        <b>{count ? count + (count === 1 ? ' match' : ' matches') + ' · ' : ''}Select a shade</b>
      )}
      {rows.map((r, i) => {
        const tier = photos > 1 && r.point ? 'Photo ' + (r.tier + 1) : ''
        const meta = [r.f === 'Unknown' ? '' : r.f, tier].filter(Boolean).join(' / ')
        return (
          <button
            type="button"
            key={r.id}
            className={r.matched ? 'matched' : ''}
            aria-pressed={focus === i}
            onClick={() => {
              selectShade(r)
              if (!readOnly)
                entries.current?.querySelector('#shade-' + r.id)?.scrollIntoView({ block: 'nearest' })
              else if (r.point && canvas.current && !canvas.current.hidden)
                canvas.current.scrollIntoView({ block: 'nearest' })
            }}
          >
            <i style={{ '--swatch': r.c } as CSSProperties} />
            {readOnly ? (
              <span>
                {label(i)}
                {meta && <small>{meta}</small>}
              </span>
            ) : (
              label(i) + (tier ? ' / ' + tier : '')
            )}
          </button>
        )
      })}
    </div>
  )
}

export function ShadeEntries({ entries }: Props) {
  const { rows, focus, tier, tiers } = useShades()
  const photos = tiers.length
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const setting = useEditorDraft((s) => s.kind === settingKind)
  const { pans, label } = useLabels()
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState('all')
  const [finish, setFinish] = useState('')
  const [message, setMessage] = useState('')
  const pending = useRef<number | null>(null)
  const active = scope === 'tier' && photos < 2 ? 'all' : scope
  function matches(r: PanRow) {
    return active === 'unknown'
      ? r.f === 'Unknown'
      : active === 'tier'
        ? !!r.point && r.tier === tier
        : active === 'selected'
          ? r.marked
          : true
  }
  const count = rows.filter(matches).length
  function apply() {
    useShades.setState({ rows: rows.map((r) => (matches(r) ? { ...r, f: finish } : r)) })
    setMessage(
      'Applied ' +
        finish +
        ' to ' +
        count +
        (count === 1 ? ' shade.' : ' shades.') +
        ' Save the product to keep changes.',
    )
  }
  return (
    <>
      <details
        id="bulkFinish"
        hidden={rows.length < 2 || setting}
        onToggle={(e) => {
          setOpen(e.currentTarget.open)
          setMessage('')
        }}
      >
        <summary>Bulk apply finish</summary>
        <div className="row">
          <label>
            Apply to
            <select
              disabled={readOnly}
              id="bulkScope"
              value={active}
              onChange={(e) => {
                setScope(e.target.value)
                setMessage('')
              }}
            >
              <option value="all">All shades</option>
              <option value="selected">Selected shades</option>
              <option id="tierScope" value="tier" hidden={photos < 2}>
                Photo {tier + 1}
              </option>
              <option value="unknown">Unknown only</option>
            </select>
          </label>
          <label>
            Finish
            <select
              disabled={readOnly}
              id="bulkType"
              value={finish}
              onChange={(e) => {
                setFinish(e.target.value)
                setMessage('')
              }}
            >
              <option value="">Choose finish</option>
              {finishes.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="primary"
            id="bulkApply"
            disabled={!count || !finish}
            onClick={apply}
          >
            Apply to {count}
          </button>
        </div>
        <small role="status" id="bulkNote">
          {message ||
            (active === 'selected'
              ? 'Tick the shades below.'
              : active === 'unknown'
                ? 'Keeps finishes you already assigned.'
                : 'Replaces existing finishes in this group.')}
        </small>
      </details>
      <div ref={entries} id="entries" className={open && active === 'selected' ? 'picking' : ''}>
        {rows.map((r, i) => {
          const title = label(i)
          function change(patch: Partial<PanRow>) {
            patchShade(r.id, patch)
            setMessage('')
          }
          return (
            <div
              key={r.id}
              id={'shade-' + r.id}
              className={'entry' + (focus === i ? ' chosen' : '') + (r.matched ? ' matched' : '')}
              onFocus={(e) => {
                if (!e.target.matches('.mark,button')) void selectShade(r)
              }}
              onClick={(e) => {
                if (!(e.target as HTMLElement).closest('.mark,button') && focus !== i) void selectShade(r)
              }}
            >
              <input
                disabled={readOnly}
                type="color"
                aria-label={title + ' colour'}
                value={r.c}
                onChange={(e) => {
                  change({ c: e.target.value, manual: true, raw: undefined })
                }}
              />
              <div>
                <span className="panNumber" hidden={pans}>
                  {title}
                </span>
                <input
                  disabled={readOnly}
                  className="panName"
                  type="text"
                  maxLength={100}
                  hidden={!pans}
                  placeholder={title}
                  aria-label={title + ' name (optional)'}
                  value={r.n}
                  onChange={(e) => change({ n: e.target.value })}
                />
              </div>
              <select
                disabled={readOnly}
                aria-label={title + ' finish'}
                value={r.f}
                ref={(el) => {
                  if (el && pending.current === r.id) {
                    pending.current = null
                    el.focus()
                  }
                }}
                onChange={(e) => change({ f: e.target.value })}
              >
                {allFinishes.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <input
                disabled={readOnly}
                type="checkbox"
                className="mark"
                aria-label={'Select ' + title}
                checked={r.marked}
                onChange={(e) => change({ marked: e.target.checked })}
              />
              <button type="button" aria-label={'Remove ' + title} onClick={() => removeShade(r.id)}>
                ×
              </button>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        id="more"
        onClick={() => {
          pending.current = entry().id
        }}
      >
        ＋ Add shade
      </button>
    </>
  )
}
