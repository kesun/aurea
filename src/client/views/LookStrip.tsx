import { Fragment, useRef, type CSSProperties, type PointerEvent } from 'react'
import { amount, lookAreas, resizePair } from '../features/coverage'
import { FinishIcon } from '../components/ProductCards'
import { workingLook } from '../stores/look'
import type { LookPick } from '../features/types'
import { changeLook } from '../features/look'
export function tracks(look: LookPick[]) {
  return Object.entries(lookAreas)
    .map(([area, kinds]) => ({
      area,
      kinds,
      indices: kinds.flatMap((k) => look.flatMap((x, i) => (x.kind === k && x.c ? [i] : []))),
    }))
    .filter((t) => t.indices.length)
}
export const removeLabel = (x: LookPick) => 'Remove ' + x.name + ' ' + x.detail
export function drop(index: number) {
  changeLook(
    workingLook()
      .getState()
      .look.filter((_, i) => i !== index),
  )
}
export function LookStrip({
  look,
  preview,
}: {
  look: LookPick[]
  preview: (rows: LookPick[] | null) => void
}) {
  const drag = useRef<{
    id: number
    x: number
    left: number
    right: number
    a: number
    b: number
    original: LookPick[]
    next?: LookPick[]
  } | null>(null)
  function start(e: PointerEvent<HTMLSpanElement>, a: number, b: number) {
    if (!e.isPrimary || e.button !== 0) return
    const handle = e.currentTarget
    const track = handle.closest('.lookTrack')!
    const width = (i: number) => track.querySelector('[data-drop="' + i + '"]')!.getBoundingClientRect().width
    handle.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, left: width(a), right: width(b), a, b, original: look }
  }
  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || d.id !== e.pointerId || d.original !== workingLook().getState().look) return
    d.next = resizePair(d.original, d.a, d.b, d.left, d.right, e.clientX - d.x)
    preview(d.next)
  }
  function end(e: PointerEvent) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (e.type === 'pointerup' && d.next && d.original === workingLook().getState().look) changeLook(d.next)
    drag.current = null
    preview(null)
  }
  const rows = tracks(look)
  return (
    <div
      id="lookStrip"
      onPointerMove={move}
      onPointerCancel={end}
      onPointerUp={end}
      onLostPointerCapture={end}
    >
      {rows.length ? (
        rows.map(({ area, kinds, indices }) => (
          <div key={area} className="lookRow">
            <span>{area}</span>
            <div className="lookTrack">
              {kinds.map((k) => {
                const ids = indices.filter((i) => look[i].kind === k)
                if (!ids.length) return null
                return (
                  <div
                    key={k}
                    className="lookGroup"
                    role="group"
                    aria-label={k}
                    style={{
                      flex: ids.reduce((n, i) => n + amount(look[i]), 0),
                      minWidth: Math.max(ids.length * 26, 56),
                    }}
                  >
                    {kinds.length > 1 && (
                      <b title={k}>{k === 'Highlighter/Illuminator' ? 'Highlighter' : k}</b>
                    )}
                    <div className="lookColours">
                      {ids.map((i) => {
                        const x = look[i],
                          next = indices[indices.indexOf(i) + 1]
                        return (
                          <Fragment key={x.key}>
                            <button
                              data-drop={i}
                              onClick={() => drop(i)}
                              style={{ '--paint': x.c, flexGrow: amount(x) } as CSSProperties}
                              title={removeLabel(x)}
                              aria-label={removeLabel(x)}
                            >
                              <FinishIcon finish={x.finish} />
                            </button>
                            {next !== undefined && (
                              <span
                                className="lookGrip"
                                aria-hidden="true"
                                data-left={i}
                                data-right={next}
                                title="Drag to resize"
                                onPointerDown={(e) => start(e, i, next)}
                              />
                            )}
                          </Fragment>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))
      ) : (
        <p>
          {look.length
            ? 'Colourless products are listed in My picks.'
            : 'Pick shades below to see them side by side.'}
        </p>
      )}
    </div>
  )
}
