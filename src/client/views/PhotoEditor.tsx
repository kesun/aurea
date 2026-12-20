import { SampleRings } from '../components/SampleRing'
import { maxWardrobeColours } from '../../domain/style'
import { ScanButton } from '../components/ScanButton'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useReducer,
  useMemo,
  type ChangeEvent,
  type MouseEvent,
} from 'react'
import { useShades, patchShade } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { isReadOnly } from '../stores/connection'
import { readImage, selectTier, removeTier, photoLabel } from '../features/photos'
import { balancedRows, makeShade, removeShade, samplingTip, selectShade } from '../features/sampling'
import { unitLabel, categoryHelp } from '../features/editorOptions'
import { browPans, usesPans } from '../../domain/products'
import {
  validReference,
  balanceCanvas,
  locateLumina,
  samplePan,
  whiteTables,
  adjustHex,
} from '../../engines/photography'
import { ShadeEntries, ShadeMatches } from './ShadeEntries'
import { ReviewDialog } from './ReviewDialog'
import type { Point } from '../features/types'

type Props = { fashion: boolean; readOnly: boolean }
function PhotoRemove({ label, remove }: { label: string; remove: () => void }) {
  return (
    <button type="button" className="photoX" title={label} aria-label={label} onClick={remove}>
      ×
    </button>
  )
}
function PhotoFiles({ fashion, readOnly }: { fashion: boolean; readOnly: boolean }) {
  const { kind, format, cover, colourless } = useEditorDraft()
  const { uploading, version } = useShades()
  const [loadingFile, setLoadingFile] = useState('')
  const scent = kind === 'Fragrances'
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    if (!file || readOnly || uploading) return
    input.value = ''
    const current = () => version === useShades.getState().version && useEditorDraft.getState().open
    setLoadingFile(input.id)
    useShades.setState({ uploading: true })
    try {
      const src = await readImage(file)
      if (!current() || isReadOnly()) return
      if (input.id === 'outside') {
        useEditorDraft.setState({ cover: src })
        selectTier(-1)
      } else {
        const { tiers } = useShades.getState()
        useShades.setState({ scan: src })
        selectTier(tiers.length, [...tiers, { src, whiteRef: null }])
      }
    } catch {
      if (current()) alert('Could not open this photo. Try a JPEG or a screenshot.')
    } finally {
      if (current()) useShades.setState({ uploading: false })
    }
  }
  return (
    <div id="productPhotos">
      <small id="categoryHelp" hidden={scent || fashion}>
        {categoryHelp(kind, format, colourless)}
      </small>
      <div className="row">
        <label
          className="file"
          id="caseAdd"
          aria-busy={uploading && loadingFile === 'outside'}
          aria-disabled={uploading || readOnly}
          hidden={!!cover}
        >
          <span id="coverText">
            {uploading && loadingFile === 'outside'
              ? 'Loading photo…'
              : fashion
                ? '+ Item'
                : scent
                  ? '+ Bottle photo'
                  : '+ Exterior'}
          </span>
          <input
            hidden
            type="file"
            disabled={uploading || readOnly}
            accept="image/*"
            capture="environment"
            id="outside"
            onChange={upload}
          />
        </label>
        <label
          className="file"
          id="insideAdd"
          aria-busy={uploading && loadingFile === 'inside'}
          aria-disabled={uploading || readOnly}
          hidden={scent || colourless}
        >
          <span id="interiorText">
            {uploading && loadingFile === 'inside' ? 'Loading photo…' : fashion ? '+ Swatch' : '+ Interior'}
          </span>
          <input
            hidden
            type="file"
            disabled={uploading || readOnly}
            accept="image/*"
            capture="environment"
            id="inside"
            onChange={upload}
          />
        </label>
      </div>
      {fashion && !readOnly && (
        <small>For calibrated colours, add a swatch photo with your Lumina card beside the item.</small>
      )}
    </div>
  )
}

function removeCover() {
  useEditorDraft.setState({ cover: '' })
  useShades.setState(({ rows }) => ({
    rows: rows.map((row) => (row.tier === -1 ? { ...row, tier: 0, point: undefined } : row)),
  }))
  selectTier(0)
}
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
type Balance = {
  pending: string | null
  compare: boolean
  message: string
  marker?: { x: number; y: number; radius: number }
}
const initial: Balance = { pending: null, compare: false, message: '', marker: undefined }
function locate(original: HTMLCanvasElement) {
  const found = locateLumina(original.getContext('2d')!)
  if (!found?.ref)
    return {
      ...initial,
      message: found
        ? 'Lumina card found, but the grey patch is unreliable. Colours unchanged. Try even lighting or use Manual balance.'
        : 'Lumina card not detected. Use Manual balance and tap the large grey square.',
    }
  return {
    ...initial,
    pending: found.ref,
    marker: found,
    message:
      'Lumina preview · Check the ring is inside the large grey patch. Apply balance or cancel to keep the previous colours.',
  }
}
function PhotoCanvas({ readOnly, fashion }: Props) {
  const { kind, format, cover } = useEditorDraft()
  const { tier, tiers, rows, focus, action, choosing } = useShades()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<HTMLCanvasElement>()
  const [error, setError] = useState('')
  const [review, setReview] = useState<'auto' | 'grid' | null>(null)
  const [balance, update] = useReducer((s: Balance, patch: Partial<Balance>) => ({ ...s, ...patch }), initial)
  const { pending, compare, message, marker } = balance
  const current = tiers[tier]
  const isCover = fashion && tier === -1
  const src = isCover ? cover : current?.src
  const white = validReference(current?.whiteRef) ? current.whiteRef! : null
  const pans = usesPans(kind, format)
  const active = rows[focus]
  const point = active?.tier === tier ? active.point : undefined
  const scale = image ? Math.min(image.width, image.height) : 1
  const [radius, setRadius] = useState(0.038)
  const area = active?.area ?? radius
  const label = fashion ? 'Colour ' + (focus + 1) : unitLabel(focus, rows.length, pans)
  const sample = useMemo(
    () =>
      image && point
        ? samplePan(image.getContext('2d')!, ...point, Math.max(1, Math.round(scale * area)))
        : undefined,
    [image, point, scale, area],
  )
  const corrected = useMemo(() => {
    if (!image) return
    const ref = choosing ? pending : white
    if (!ref) return image
    const surface = document.createElement('canvas')
    surface.width = image.width
    surface.height = image.height
    balanceCanvas(image, surface, ref)
    return surface
  }, [image, choosing, pending, white])
  function find(original: HTMLCanvasElement) {
    const result = locate(original)
    update(result)
    useShades.setState({ choosing: !!result.pending })
  }
  useEffect(() => {
    if (!src) return
    let cancelled = false
    const img = new Image()
    img.src = src
    img.decode().then(
      () => {
        if (cancelled) return
        const original = document.createElement('canvas')
        original.width = img.naturalWidth
        original.height = img.naturalHeight
        original.getContext('2d', { willReadFrequently: true })!.drawImage(img, 0, 0)
        setImage(original)
        if (useShades.getState().scan === src && !isReadOnly()) {
          useShades.setState({ scan: null })
          find(original)
        }
      },
      () => {
        if (!cancelled) setError('Photo unavailable. Check your connection and reopen this item.')
      },
    )
    return () => {
      cancelled = true
    }
  }, [src, tier])
  useEffect(() => {
    if (readOnly) {
      setReview(null)
      update(initial)
      useShades.setState({ choosing: false, action: 'select' })
    }
  }, [readOnly])
  useLayoutEffect(() => {
    if (!image || !corrected) return
    const el = canvas.current!
    el.width = image.width
    el.height = image.height
    const ctx = el.getContext('2d')!
    ctx.drawImage(compare ? image : corrected, 0, 0)
  }, [image, corrected, compare])
  function apply(ref: string | null) {
    useShades.setState({
      tiers: tiers.map((t, i) => (i === tier ? { ...t, whiteRef: ref } : t)),
      rows: balancedRows(rows, tier, ref),
      choosing: false,
    })
    update(initial)
  }
  function colour(raw: string) {
    return white ? adjustHex(raw, whiteTables(white)) : raw
  }
  function resample(p: Point, a: number, add = false) {
    if (!image) return
    const raw = samplePan(image.getContext('2d')!, ...p, Math.max(1, Math.round(scale * a))).balanced
    const changes = { point: p, tier, raw, c: colour(raw), manual: false, area: a }
    if (add)
      useShades.setState({
        rows: [...rows, makeShade({ ...changes, f: 'Unknown' })],
        focus: rows.length,
        action: pans ? 'add' : 'select',
      })
    else if (active) patchShade(active.id, changes)
  }
  function tap(e: MouseEvent<HTMLCanvasElement>) {
    if (!image) return
    const b = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - b.left) * image.width) / b.width),
      y = Math.floor(((e.clientY - b.top) * image.height) / b.height)
    setError('')
    if (choosing && !readOnly) {
      const patch = samplePan(image.getContext('2d')!, x, y, Math.max(1, Math.round(scale * 0.014)))
      update({
        ...initial,
        ...(patch.mixed || !validReference(patch.balanced)
          ? {
              message:
                'Try an evenly lit grey or white patch. This area is too dark, bright, colourful or uneven.',
            }
          : { pending: patch.balanced }),
      })
      return
    }
    if (!readOnly && action === 'move' && active) {
      resample([x, y], area)
      useShades.setState({ action: 'select' })
      return
    }
    const brow = browPans(kind, format) && action === 'add'
    let nearest,
      limit = Math.max(((brow ? 8 : 18) * image.width) / b.width, (brow ? 0.022 : 0.055) * scale)
    for (const row of rows) {
      if (!row.point || row.tier !== tier) continue
      const d = Math.hypot(row.point[0] - x, row.point[1] - y)
      if (d <= limit) {
        limit = d
        nearest = row
      }
    }
    if (nearest) {
      selectShade(nearest)
      if (brow) useShades.setState({ action: 'add' })
      return
    }
    if (readOnly) return
    if (fashion && rows.length >= maxWardrobeColours) return
    if (!fashion && action !== 'add' && rows.length)
      return setError('No saved point here. Select a shade by number or choose Add from photo.')
    resample([x, y], area, true)
  }
  const resampleButton = (
    <button
      type="button"
      id="sampleAgain"
      disabled={!active}
      aria-pressed={action === 'move'}
      onClick={() => useShades.setState({ action: action === 'move' ? 'select' : 'move' })}
    >
      {action === 'move' ? 'Cancel resample' : 'Resample ' + (active ? label : 'shade')}
    </button>
  )
  return (
    <>
      <section id="wb" hidden={!image || isCover}>
        <div className="row">
          <ScanButton type="button" id="lumina" hidden={choosing} onClick={() => image && find(image)}>
            Find Lumina card
          </ScanButton>
          <button
            type="button"
            id="wbStart"
            hidden={choosing}
            onClick={() => {
              update(initial)
              useShades.setState({ choosing: true })
            }}
          >
            Manual balance
          </button>
          <button type="button" id="wbClear" hidden={choosing || !white} onClick={() => apply(null)}>
            Reset balance
          </button>
          <button type="button" id="compare" hidden={!pending} onClick={() => update({ compare: !compare })}>
            {compare ? 'Show correction' : 'Show original'}
          </button>
          <button
            type="button"
            className="primary"
            id="wbApply"
            hidden={!pending}
            onClick={() => apply(pending)}
          >
            Apply balance
          </button>
          <button
            type="button"
            id="wbCancel"
            hidden={!choosing}
            onClick={() => {
              update(initial)
              useShades.setState({ choosing: false })
            }}
          >
            Cancel
          </button>
        </div>
        <p id="wbInfo" role="status">
          {message ||
            (choosing
              ? pending
                ? 'Preview only. Apply to update sampled colours, or tap another reference.'
                : 'Tap a matte grey or white patch in the same light as your item. Avoid glare and shadows.'
              : white
                ? 'White balance on · Manually chosen colours stay unchanged.'
                : 'Auréa looks for the Lumina card in new photos. Keep the QR marker, colour patches and grey square visible.')}
        </p>
      </section>
      {!fashion && (
        <div id="photoTools" hidden={!image || choosing}>
          <div className="row">
            <ScanButton
              type="button"
              className="primary"
              id="autoPans"
              hidden={!pans}
              onClick={() => setReview('auto')}
            >
              Auto-detect pans
            </ScanButton>
            <button type="button" id="gridPans" hidden={!pans} onClick={() => setReview('grid')}>
              Grid
            </button>
            {resampleButton}
            <button
              type="button"
              id="newPan"
              aria-pressed={action === 'add'}
              onClick={() => useShades.setState({ action: action === 'add' ? 'select' : 'add' })}
            >
              Add from photo
            </button>
          </div>
        </div>
      )}
      <p id="tip" role="status">
        {error ||
          (fashion
            ? image &&
              !choosing &&
              !readOnly &&
              (action === 'move'
                ? 'Tap the photo to replace this colour.'
                : rows.length >= maxWardrobeColours
                  ? 'Select a colour to resample or remove it.'
                  : 'Tap the photo to add a colour.')
            : samplingTip(readOnly, !!image, choosing, action, pans))}
      </p>
      {/* Keep the scroll range while a replacement photo decodes. */}
      {src && !image && !error && <div aria-hidden="true" style={{ height: '100dvh' }} />}
      <div className="itemPhoto">
        <canvas
          ref={canvas}
          hidden={!image}
          id="photo"
          aria-label={photoLabel(fashion, tier)}
          onClick={tap}
        />
        {image && (
          <SampleRings
            image={image}
            closeButton={isCover}
            samples={
              choosing
                ? marker
                  ? [{ point: [marker.x, marker.y], radius: marker.radius, selected: true }]
                  : []
                : rows.flatMap((row, i) =>
                    row.point && row.tier === tier
                      ? [
                          {
                            point: row.point,
                            radius: Math.max(1, Math.round(scale * row.area)),
                            number: i + 1,
                            selected: row === active,
                            matched: row.matched,
                          },
                        ]
                      : [],
                  )
            }
          />
        )}
        {isCover && <PhotoRemove label="Remove item photo" remove={removeCover} />}
      </div>
      {fashion && image && active && !readOnly && !choosing && <div id="photoTools">{resampleButton}</div>}
      {!fashion && readOnly && <ShadeMatches canvas={canvas} />}
      <section hidden={!sample || readOnly || choosing} id="picker">
        <div className="row">
          <b id="pickName">{active && label + ' · ' + active.c}</b>
          <select
            className="right"
            id="area"
            aria-label="Sampling radius"
            value={area}
            onChange={(e) => {
              const a = Number(e.target.value)
              setRadius(a)
              if (point) resample(point, a)
            }}
          >
            <option value="0.015">Small area</option>
            <option value="0.038">Medium area</option>
            <option value="0.075">Wide area</option>
            {![0.015, 0.038, 0.075].includes(area) && <option value={area}>Detected area</option>}
          </select>
        </div>
        <div className="row">
          {sample &&
            (['balanced', 'direct'] as const).map((key) => (
              <button
                key={key}
                type="button"
                id={key}
                aria-pressed={active.c === colour(sample[key])}
                onClick={() =>
                  patchShade(active.id, { raw: sample[key], c: colour(sample[key]), manual: false })
                }
              >
                <i style={{ background: colour(sample[key]) }} />
                {key === 'balanced' ? 'Balanced' : 'At tap'}
              </button>
            ))}
        </div>
        <small id="quality" role="status">
          {sample?.mixed
            ? 'Mixed colours in the circle. Try a smaller area for edges or a wider area for a shadow.'
            : 'Balanced uses the circle. At tap uses the centre pixel.'}
        </small>
      </section>
      {!fashion && (
        <>
          {review && image && corrected && !readOnly && (
            <ReviewDialog
              original={image}
              display={corrected}
              white={white}
              grid={review === 'grid'}
              close={() => setReview(null)}
            />
          )}
        </>
      )}
    </>
  )
}

export function PhotoEditor(props: Props) {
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
