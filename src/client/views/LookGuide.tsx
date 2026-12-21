import { useState, type CSSProperties } from 'react'
import { falseLashes } from '../../domain/products'
import { Crystal, FinishIcon } from '../components/ProductCards'
import { Location } from '../components/Results'
import { guideDetail, photoFor } from '../features/lookPhotos'
import type { LookPick, Photo } from '../features/types'
import type { guideFor } from '../features/instructions'
import { useLook } from '../stores/look'

type Open = (source?: Photo) => void
export function Chip({ x, choice = false }: { x: LookPick; choice?: boolean }) {
  if (!x.c && x.kind === falseLashes)
    return (
      <i className="lookChip" title={falseLashes} role="img" aria-label={falseLashes}>
        <svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true">
          <path
            d="M4 13Q16 26 28 13M7 16L3 19M11 18L8 23M16 20V25M21 18L24 23M25 16L29 19"
            fill="none"
            stroke="var(--wine)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </i>
    )
  if (!x.c)
    return (
      <i className="lookChip clearChip" role="img" aria-label="Clear / colourless" title="Clear / colourless">
        <Crystal finish={x.finish} />
      </i>
    )
  return (
    <i
      className={choice ? undefined : 'lookChip'}
      style={choice ? ({ '--paint': x.c } as CSSProperties) : { background: x.c }}
    >
      <FinishIcon finish={x.finish} />
    </i>
  )
}
export function Swatch({
  x,
  index,
  open,
  detail = x.detail,
  extra = '',
}: {
  x: LookPick
  index: number
  open: Open
  detail?: string
  extra?: string
}) {
  const source = photoFor(
    x,
    useLook((s) => s.photos),
  )
  if (!source || index < 0) return <Chip x={x} />
  const label =
    'View ' +
    (source.shade ? 'interior' : 'exterior') +
    ' photo of ' +
    x.name +
    (!x.c && x.kind !== falseLashes ? ' (clear)' : '') +
    ' ' +
    (detail || '')
  return (
    <button
      type="button"
      data-photo={index}
      data-extra={extra}
      title={label}
      aria-label={label}
      onClick={() => open(source)}
    >
      <Chip x={x} />
    </button>
  )
}
export function LookGuide({
  guide,
  open,
  readOnly,
}: {
  guide: ReturnType<typeof guideFor>
  open: Open
  readOnly?: boolean
}) {
  const [expanded, setExpanded] = useState<string[]>([])
  if (!guide) return <details id="lookGuide" hidden />
  const { cards, theme, notes } = guide
  return (
    <details id="lookGuide" open>
      <summary>{theme.name} · How to apply</summary>
      <div className="guideTools">
        <details className="guideTips">
          <summary>Look tips</summary>
          <p>
            {theme.mood}. {notes.join(' ')}
          </p>
          <small>
            Widths show relative emphasis within each row.{!readOnly && ' Drag the dividers to adjust.'}
          </small>
        </details>
        <button type="button" data-steps="expand" onClick={() => setExpanded(cards.map((c) => c.x.role!))}>
          Expand all
        </button>
        <button type="button" data-steps="collapse" onClick={() => setExpanded([])}>
          Collapse all
        </button>
      </div>
      <ol
        style={
          {
            '--twoRows': Math.ceil(cards.length / 2),
            '--threeRows': Math.ceil(cards.length / 3),
          } as CSSProperties
        }
      >
        {cards.map(({ x, index, title, text, extra }) => (
          <li key={x.role}>
            <Swatch x={x} index={index} open={open} detail={guideDetail(x)} extra={extra} />
            <details data-role={x.role} open={expanded.includes(x.role!)}>
              <summary
                onClick={(e) => {
                  e.preventDefault()
                  setExpanded((prev) =>
                    prev.includes(x.role!) ? prev.filter((r) => r !== x.role) : [...prev, x.role!],
                  )
                }}
              >
                <span>
                  <b>{title}</b> · <Location place={x.place} />
                  {[x.name, guideDetail(x)].filter(Boolean).join(' · ')}
                </span>
              </summary>
              <p>{text}</p>
            </details>
          </li>
        ))}
      </ol>
    </details>
  )
}
