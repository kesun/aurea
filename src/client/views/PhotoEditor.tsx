import { PhotoCanvas } from './PhotoCanvas'
import { type PhotoEditorProps, PhotoRemove, PhotoFiles, removeCover } from './PhotoFiles'
import { maxWardrobeColours } from '../../domain/style'
import { useLayoutEffect, useRef } from 'react'
import { useShades, patchShade } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { selectTier, removeTier, photoLabel } from '../features/photos'
import { makeShade, removeShade, selectShade } from '../features/sampling'
import { ShadeEntries } from './ShadeEntries'

function WardrobeSwatches({ readOnly }: { readOnly: boolean }) {
  const { rows, focus } = useShades()
  const group = useRef<HTMLElement>(null)
  const keyboardTarget = useRef<number | null>(null)
  useLayoutEffect(() => {
    const index = keyboardTarget.current
    if (index === null || !group.current) return
    keyboardTarget.current = null
    const inputs = group.current.querySelectorAll('input')
    const next = inputs[Math.min(index, inputs.length - 1)] ?? group.current.querySelector('button')
    next?.focus({ preventScroll: true })
  }, [rows.length])
  return (
    <section id="colourPicks" ref={group} role="group" aria-label="Wardrobe colours">
      <div className="paletteTools">
        <strong>Colour swatches ({rows.length})</strong>
      </div>
      <div className="panGrid">
        {rows.map((row, i) => (
          <div key={row.id} className={focus === i ? 'fabricSwatch panActive' : 'fabricSwatch'}>
            <input
              className="panColour"
              type="color"
              aria-label={'Edit colour ' + (i + 1)}
              disabled={readOnly}
              value={row.c}
              onClick={() => selectShade(row)}
              onChange={(e) => patchShade(row.id, { c: e.target.value, manual: true })}
            />
            <button
              type="button"
              aria-label={'Select colour ' + (i + 1)}
              aria-pressed={focus === i}
              onClick={() => selectShade(row)}
            >
              <span>{i + 1}</span>
            </button>
            {!readOnly && (
              <button
                type="button"
                aria-label={'Remove colour ' + (i + 1)}
                onClick={(event) => {
                  if (event.detail === 0) keyboardTarget.current = i
                  removeShade(row.id)
                }}
              >
                <span>×</span>
              </button>
            )}
          </div>
        ))}
        {!readOnly && rows.length < maxWardrobeColours && (
          <button
            type="button"
            id="newColour"
            aria-label="Add colour"
            onClick={(event) => {
              if (event.detail === 0) keyboardTarget.current = rows.length
              useShades.setState({
                rows: [...rows, makeShade({ c: '#c39282', f: 'Unknown', manual: true })],
                focus: rows.length,
                action: 'select',
              })
            }}
          >
            ＋
          </button>
        )}
      </div>
      {rows.length > 0 && !readOnly && (
        <small>
          The first colour is primary. Select a number to revisit a sample or tap a swatch to edit it.
        </small>
      )}
    </section>
  )
}
export function PhotoEditor(props: PhotoEditorProps) {
  const { tier, tiers, choosing } = useShades()
  const { kind, colourless, cover } = useEditorDraft()
  const coverOnly = kind === 'Fragrances' || colourless
  const showCover = !!cover && tiers.length > 0 && !coverOnly
  const exterior = !props.fashion && cover && (tier === -1 || coverOnly)
  const coverLabel = photoLabel(props.fashion, -1)
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = list.current,
      active = box?.children[tier + Number(showCover)] as HTMLElement | undefined
    if (!box || !active) return
    const left = active.offsetLeft - (box.firstChild as HTMLElement).offsetLeft
    const right = left + active.offsetWidth + 4
    if (left < box.scrollLeft) box.scrollLeft = left
    else if (right > box.scrollLeft + box.clientWidth) box.scrollLeft = right - box.clientWidth
  }, [tier, tiers, showCover])
  return (
    <>
      <PhotoFiles {...props} />
      <div id="makeupTools" hidden={coverOnly && !cover}>
        <div id="tiers" ref={list} aria-label="Product photos" hidden={coverOnly}>
          {showCover && (
            <div className="tier">
              <button type="button" aria-pressed={tier === -1} onClick={() => selectTier(-1)}>
                <img src={cover} alt="" />
                {coverLabel}
              </button>
            </div>
          )}
          {tiers.map((t, i) => (
            <div className="tier" key={i}>
              <button
                type="button"
                aria-pressed={i === tier}
                onClick={() => {
                  if (i !== tier) selectTier(i)
                }}
              >
                <img src={t.src} alt="" />
                {photoLabel(props.fashion, i)}
              </button>
              <PhotoRemove
                label={'Remove ' + photoLabel(props.fashion, i).toLowerCase()}
                remove={() => removeTier(i, props.fashion)}
              />
            </div>
          ))}
        </div>
        {exterior && (
          <div className="itemPhoto">
            <img src={cover} alt={kind === 'Fragrances' ? 'Bottle' : 'Exterior'} />
            <PhotoRemove label="Remove exterior" remove={removeCover} />
          </div>
        )}
        {!coverOnly && <PhotoCanvas key={tier + ':' + tiers.length} {...props} />}
        {!coverOnly && !props.fashion && !props.readOnly && (
          <div id="shadeEdits">
            <ShadeEntries key={kind} />
          </div>
        )}
        {props.fashion && !choosing && <WardrobeSwatches readOnly={props.readOnly} />}
      </div>
    </>
  )
}
