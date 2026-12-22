import { useState, useCallback, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import { falseLashes } from '../../domain/products'
import { Crystal, FinishIcon } from '../components/ProductCards'
import { Location } from '../components/Results'
import { guideDetail, photoFor } from '../features/lookPhotos'
import type { LookPick, Photo } from '../features/types'
import { applicationCards, type guideFor } from '../features/instructions'
import { ShadePhotoDialog } from './ShadePhotoDialog'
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
        <button type="button" data-steps="expand" onClick={() => setExpanded(cards.map((c) => c.x.key))}>
          Expand all
        </button>
        <button type="button" data-steps="collapse" onClick={() => setExpanded([])}>
          Collapse all
        </button>
      </div>
      <GuideSteps cards={cards} open={open} expanded={expanded} setExpanded={setExpanded} />
    </details>
  )
}

type RemoveStep = (index: number, extra: string) => void
function GuideSteps({
  cards,
  open,
  expanded,
  setExpanded,
  shadeNames,
  remove,
}: {
  cards: ReturnType<typeof applicationCards>
  open: Open
  expanded: string[]
  setExpanded: Dispatch<SetStateAction<string[]>>
  shadeNames?: Map<string, string>
  remove?: RemoveStep
}) {
  return (
    <ol
      style={
        {
          '--twoRows': Math.ceil(cards.length / 2),
          '--threeRows': Math.ceil(cards.length / 3),
        } as CSSProperties
      }
    >
      {cards.map(({ x, index, title, text, extra }) => (
        <li key={x.key} className={shadeNames ? 'lookPick' : undefined}>
          <Swatch x={x} index={index} open={open} detail={guideDetail(x)} extra={extra} />
          <details data-role={x.role} open={expanded.includes(x.key)}>
            <summary
              onClick={(e) => {
                e.preventDefault()
                setExpanded((prev) =>
                  prev.includes(x.key) ? prev.filter((r) => r !== x.key) : [...prev, x.key],
                )
              }}
            >
              <span>
                {shadeNames ? (
                  <>
                    <b>{title}</b>
                    <br />
                    {[x.name, shadeNames.get(x.key)].filter(Boolean).join(' · ')}
                    <small>{[x.kind, x.label || guideDetail(x), x.finish].filter(Boolean).join(' · ')}</small>
                  </>
                ) : (
                  <>
                    <b>{title}</b> · <Location place={x.place} />
                    {[x.name, guideDetail(x)].filter(Boolean).join(' · ')}
                  </>
                )}
              </span>
            </summary>
            <p>
              {text}
              {shadeNames && x.place && (
                <>
                  <br />
                  <Location place={x.place} />
                </>
              )}
            </p>
          </details>
          {remove && (
            <div className="lookActions">
              <button
                aria-label={'Remove ' + x.name + ' ' + (shadeNames?.get(x.key) || x.label || x.kind)}
                onClick={() => remove(index, extra)}
              >
                ×
              </button>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

export function AtelierGuide({
  makeup,
  shadeNames,
  remove,
}: {
  makeup: LookPick[]
  shadeNames: Map<string, string>
  remove?: RemoveStep
}) {
  const [expanded, setExpanded] = useState<string[]>([])
  const [photo, setPhoto] = useState<Photo>()
  const close = useCallback(() => setPhoto(undefined), [])
  const cards = applicationCards(makeup)
  const all = cards.every(({ x }) => expanded.includes(x.key))
  return (
    <div id="lookGuide">
      <div className="routineHeader">
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setExpanded(all ? [] : cards.map((c) => c.x.key))}
        >
          How to apply <span>{all ? 'Collapse all' : 'Expand all'}</span>
        </button>
      </div>
      <GuideSteps
        cards={cards}
        open={setPhoto}
        expanded={expanded}
        setExpanded={setExpanded}
        shadeNames={shadeNames}
        remove={remove}
      />
      {photo && <ShadePhotoDialog source={photo} close={close} />}
    </div>
  )
}
