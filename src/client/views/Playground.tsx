import { RollButtons } from '../components/RollButtons'
import { StylePreferencesButton } from '../components/StylePreferencesButton'
import { isLashProduct } from '../../domain/products'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useInventory } from '../api/library'
import { switchView } from '../features/navigation'
import { saveToday } from '../features/sync'
import { useScreenWakeLock } from '../features/useScreenWakeLock'
import { isReadOnly, useConnection } from '../stores/connection'
import { todaySchema } from '../../shared/inventory'
import { currentView, useEditing, useNavigation } from '../stores/navigation'
import { useWorkingLook, workingLook } from '../stores/look'
import { PrepGroups, ScentPair, Location } from '../components/Results'
import { StyleSymbol } from '../components/StyleSymbol'
import { aesthetics } from '../../engines/makeup'
import { families, colourFamily } from '../../engines/colour'
import { alphabetical } from '../features/controls'
import { amount, weightedLook } from '../features/coverage'
import { changeLook, togglePick, hasUpper } from '../features/look'
import { surprise } from '../features/surprise'
import { kindCounts, choiceGroups } from '../features/choices'
import { playKinds } from '../features/playground'
import { guideFor } from '../features/instructions'
import { currentScent, prepFor, scentInfo, exteriorFor } from '../features/preparation'
import type { LookPick, Photo } from '../features/types'
import { ShadePhotoDialog } from './ShadePhotoDialog'
import { Chip, LookGuide, Swatch } from './LookGuide'
import { LookStrip, drop, removeLabel, tracks } from './LookStrip'

const colours = alphabetical([...Object.keys(families), 'Clear'])
const paletteKey = 'aurea-one-palette'
const ShadeButton = memo(function ShadeButton({
  x,
  index,
  needsUpper,
  selected,
  added,
}: {
  x: LookPick
  index: number
  needsUpper: boolean
  selected: boolean
  added: (key: string) => void
}) {
  const label = [x.place, x.name, x.label, x.detail, x.c].filter(Boolean).join(' · ')
  return (
    <button
      className="shadeTile fabricSwatch"
      data-pick={index}
      disabled={needsUpper && x.role === 'lowerLashes'}
      aria-label={label}
      title={label}
      aria-pressed={selected}
      onClick={() => {
        if (togglePick(x)) added(x.key)
      }}
    >
      <Chip x={x} choice />
      <span className="shadeText">
        <span>{x.label || (x.c ? colourFamily(x.c) : 'Clear')}</span>
        {x.finish && <small>{x.finish}</small>}
      </span>
    </button>
  )
})
const Sources = memo(function Sources({ added }: { added: (key: string) => void }) {
  const state = useWorkingLook()
  const { playKind, playRows, look, query, family } = state
  const counts = useMemo(() => kindCounts(playRows), [playRows])
  const groups = useMemo(() => choiceGroups(state), [state])
  const needsUpper = !hasUpper(look) && groups.some((g) => g.pans.some((x) => x.role === 'lowerLashes'))
  const chosen = new Set(look.map((x) => x.key))
  let index = 0
  return (
    <section className="shadeSource">
      <div id="lookKinds" role="group" aria-label="Makeup categories">
        {playKinds.map((k, i) => (
          <button
            key={k}
            data-kind={i}
            aria-pressed={playKind === k}
            disabled={!counts.get(k)}
            onClick={() => workingLook().setState({ playKind: k })}
          >
            {k}
            <small>{counts.get(k)}</small>
          </button>
        ))}
      </div>
      <div className="lookSearch">
        <input
          type="search"
          id="lookQuery"
          placeholder="Search shades…"
          aria-label="Search playground shades"
          value={query}
          onChange={(e) => workingLook().setState({ query: e.target.value })}
        />
        <select
          id="lookFamily"
          aria-label="Colour family"
          value={family}
          onChange={(e) => workingLook().setState({ family: e.target.value })}
        >
          <option value="">All colours</option>
          {colours.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div id="lookChoices">
        {needsUpper && <small>Choose upper lashes first to add lower lashes.</small>}
        {groups.length ? (
          groups.map(({ title, pans }) => (
            <div className="lookProduct" key={pans[0].productKey || pans[0].key}>
              <h3>{title}</h3>
              <div className="lookPans">
                {pans.map((x) => (
                  <ShadeButton
                    key={x.key}
                    x={x}
                    selected={chosen.has(x.key)}
                    index={index++}
                    needsUpper={needsUpper}
                    added={added}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="lookActions">
            {playRows.length ? (
              <>
                <p>No matching shades.</p>
                <button onClick={() => workingLook().setState({ query: '', family: '' })}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p>Add a makeup product with shades to start a look.</p>
                <button onClick={() => switchView('collection')}>Open collection</button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
})

export function Playground() {
  const navigation = useNavigation()
  const editing = useEditing((s) => s.section === 'makeup')
  const active = currentView(navigation) === 'playground' || editing
  const inventory = useInventory()
  const items = inventory?.items ?? []
  const { look: draft, previousLook, photos, playRows, generation } = useWorkingLook()
  const busy = useConnection((s) => s.busy)
  const readOnly = useConnection(isReadOnly)
  const today = editing ? undefined : inventory?.today
  const [reading, setReading] = useState(false)
  const viewing = !!today && reading && active
  const look = viewing ? today : draft
  useScreenWakeLock(active && look.length > 0)
  // Strip generator-only fields before comparing or saving the draft.
  const snapshot = useMemo(() => (draft.length ? todaySchema.safeParse(draft).data : null), [draft])
  const saved = !!today && JSON.stringify(today) === JSON.stringify(snapshot)
  const locked = !!busy || readOnly
  useLayoutEffect(() => {
    if (!active || !today) setReading(false)
  }, [active, today])
  const [failedStyle, setFailedStyle] = useState('')
  const [style, setStyle] = useState(() => aesthetics.findIndex((a) => a.name === 'Natural'))
  function generate(index: number, onePalette: boolean) {
    if (surprise(index, items, onePalette)) {
      setStyles(false)
      setFailedStyle('')
    } else setFailedStyle(aesthetics[index].name)
  }
  const [styles, setStyles] = useState(false)
  const [one, setOne] = useState(() => {
    try {
      return localStorage.getItem(paletteKey) === 'true'
    } catch {
      return false
    }
  })
  const [photo, setPhoto] = useState<Photo>()
  const close = useCallback(() => setPhoto(undefined), [])
  const [preview, setPreview] = useState<LookPick[] | null>(null)
  const visible = viewing ? look : (preview ?? look)
  const adjustable = new Set(tracks(visible).flatMap((t) => (t.indices.length > 1 ? t.indices : [])))
  const bar = useRef<HTMLDivElement>(null)
  const pending = useRef('')
  const added = useCallback((key: string) => {
    pending.current = key
  }, [])
  const [expanded] = useState(() => !matchMedia('(max-width:760px)').matches)
  useLayoutEffect(() => {
    if (!active) close()
    setPreview(null)
    setFailedStyle('')
  }, [active, close, look])
  useLayoutEffect(() => {
    if (!active) return
    const el = bar.current!
    function measure() {
      const height = el.offsetHeight
      const pin = height <= window.innerHeight * 0.45 && window.innerHeight > 580 && (viewing || !styles)
      el.classList.toggle('unpinned', !pin)
      el.parentElement?.style.setProperty('--look-offset', (pin ? height + 22 : 12) + 'px')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [styles, active, viewing])
  useLayoutEffect(() => {
    if (!active || !pending.current) return
    const index = look.findIndex((x) => x.key === pending.current)
    pending.current = ''
    const swatch = bar.current?.querySelector('[data-drop="' + index + '"]')
    const track = swatch?.closest('.lookTrack')
    if (!track || !swatch) return
    const a = swatch.getBoundingClientRect(),
      b = track.getBoundingClientRect()
    track.scrollLeft += Math.min(0, a.left - b.left) + Math.max(0, a.right - b.right)
  }, [look])
  const guide = useMemo(() => (active ? guideFor(look, playRows) : null), [active, look, playRows])
  const scent = useMemo(() => (active ? currentScent(look, items) : undefined), [active, look, items])
  const prep = useMemo(
    () => prepFor(active ? look : [], scent, guide?.ordered ?? [], photos),
    [active, look, scent, guide, photos],
  )
  const count = prep.products.length
  const canGenerate = useMemo(
    () =>
      playRows.some((p) =>
        isLashProduct(p.kind)
          ? p.shades.some((s) => s.role === 'lashes')
          : p.shades.length && p.kind !== 'Other',
      ),
    [playRows],
  )
  return (
    <>
      {today && !viewing && navigation.world !== 'atelier' && (
        <div className="todayCard">
          <button
            className="openToday"
            onClick={() => {
              switchView('playground')
              setReading(true)
              window.scrollTo(0, 0)
            }}
          >
            <span>
              Today’s look<small>{today.find((x) => x.style)?.style || 'My picks'} · View look ›</small>
            </span>
            <span className="todayColours" aria-hidden="true">
              {today
                .filter((x) => x.c)
                .slice(0, 7)
                .map((x, i) => (
                  <i key={i} style={{ background: x.c! }} />
                ))}
            </span>
          </button>
          <button
            disabled={locked}
            aria-label="Clear today’s look"
            onClick={() => {
              if (confirm('Clear today’s look on all devices?')) void saveToday(null)
            }}
          >
            Clear
          </button>
        </div>
      )}
      {active && (
        <section id="studio">
          <div className="lookBar" ref={bar}>
            {viewing ? (
              <div className="lookActions">
                <b>Today’s look</b>
                <button onClick={() => setReading(false)}>Back to my look</button>
              </div>
            ) : (
              <>
                <div className="lookActions draftActions">
                  <b id="lookCount" aria-live="polite">
                    My look{look.length ? ' · ' + look.length : ''}
                  </b>
                  <button
                    id="evenLook"
                    disabled={!adjustable.size || !look.some((x) => amount(x) !== 30)}
                    title="Give shades equal widths"
                    aria-label="Give shades equal widths"
                    onClick={() => changeLook(look.map((x) => ({ ...x, weight: 30 })))}
                  >
                    Even
                  </button>
                  <button
                    id="undoLook"
                    disabled={!previousLook}
                    onClick={() => previousLook && changeLook(previousLook, true)}
                  >
                    Undo
                  </button>
                  <button id="clearLook" disabled={!look.length} onClick={() => changeLook([])}>
                    Clear look
                  </button>
                  <StylePreferencesButton
                    controls="beautyOptions"
                    open={styles && canGenerate}
                    disabled={!canGenerate}
                    toggle={() => setStyles(!styles)}
                  />
                </div>
                <div id="beautyOptions" hidden={!styles || !canGenerate}>
                  <div id="styleChoices" className="styleChoices">
                    {aesthetics.map((a, i) => (
                      <button
                        key={a.name}
                        data-style={a.name}
                        aria-pressed={style === i}
                        onClick={() => {
                          setStyle(i)
                          setFailedStyle('')
                        }}
                      >
                        <b>
                          <StyleSymbol name={a.name} />
                          {a.name}
                        </b>
                        <small>{a.mood}</small>
                      </button>
                    ))}
                  </div>
                  <label id="paletteRule">
                    <input
                      type="checkbox"
                      id="onePalette"
                      checked={one}
                      onChange={(e) => {
                        setOne(e.target.checked)
                        try {
                          localStorage.setItem(paletteKey, String(e.target.checked))
                        } catch {}
                      }}
                    />
                    <span>
                      One palette per category
                      <small>Mix singles only with other singles. Clear layers are still allowed.</small>
                    </span>
                  </label>
                </div>
                {!styles && canGenerate && (
                  <small className="beautyBrief">
                    {aesthetics[style].name}
                    {one && ' · One palette per category'}
                  </small>
                )}
                <RollButtons
                  label="Suggest look"
                  disabled={!canGenerate}
                  suggest={() => generate(style, one)}
                  wild={() => generate(Math.floor(Math.random() * aesthetics.length), false)}
                />
                {failedStyle && (
                  <p role="status">
                    No available shades fit {failedStyle}. Try another style or choose shades below.
                  </p>
                )}
                {!canGenerate && playRows.length > 0 && (
                  <p role="status">
                    Choose products manually below. Suggestions need a colour shade or upper lashes.
                  </p>
                )}
              </>
            )}
            <div inert={viewing}>
              <LookStrip look={visible} preview={setPreview} />
            </div>
            {snapshot && !editing && !viewing && (
              <div className="lookActions saveToday">
                <button disabled={locked || saved} onClick={() => void saveToday(snapshot)}>
                  <span aria-hidden="true">{saved ? '✓' : '♥'}</span>{' '}
                  {busy === 'today' ? 'Saving…' : saved ? 'Saved' : 'Save as today’s look'}
                </button>
              </div>
            )}
            <aside id="scentPair" hidden={!scent}>
              <ScentPair match={scentInfo(scent, look)} />
            </aside>
          </div>
          <LookGuide key={viewing ? 'today' : generation} guide={guide} open={setPhoto} readOnly={viewing} />
          <div className={viewing ? 'todayDetails' : 'workbench'}>
            <details id="lookDetails" key={String(viewing)} open={viewing || expanded}>
              <summary>My picks</summary>
              <details id="prepList" key={Number(!!count)} open hidden={!count}>
                <summary>
                  Prep list{' '}
                  <small id="prepCount">
                    {count} {count === 1 ? 'product' : 'products'}
                  </small>
                </summary>
                <div id="prepGroups">
                  <PrepGroups
                    groups={prep.groups}
                    open={(i) => setPhoto(exteriorFor(prep.products[i], photos))}
                  />
                </div>
              </details>
              <div id="lookList">
                {visible.length ? (
                  playKinds.map((k) => {
                    const ids = visible.flatMap((x, i) => (x.kind === k ? [i] : []))
                    if (!ids.length) return null
                    return (
                      <details key={k} data-category={k} open>
                        <summary>{k}</summary>
                        {ids.map((i) => {
                          const x = visible[i]
                          return (
                            <div className="lookPick" key={x.key}>
                              <Swatch x={x} index={i} open={setPhoto} />
                              <span>
                                <Location place={x.place} />
                                {x.name}
                                <small>{x.detail}</small>
                                {!viewing && adjustable.has(i) && (
                                  <input
                                    type="range"
                                    min="1"
                                    max="100"
                                    step="any"
                                    value={amount(x)}
                                    data-weight={i}
                                    aria-label={'Relative amount of ' + x.name + ' ' + x.detail}
                                    onChange={(e) => {
                                      const next = weightedLook(look, i, e.target.valueAsNumber)
                                      if (e.currentTarget.matches(':active')) setPreview(next)
                                      else changeLook(next)
                                    }}
                                    onPointerUp={() => {
                                      if (preview) changeLook(preview)
                                    }}
                                    onPointerCancel={() => setPreview(null)}
                                  />
                                )}
                              </span>
                              {!viewing && (
                                <button data-drop={i} aria-label={removeLabel(x)} onClick={() => drop(i)}>
                                  ×
                                </button>
                              )}
                            </div>
                          )
                        })}
                        {k === 'Mascara' && !visible.some((x) => x.role === 'lashes') && (
                          <small>Choose mascara or false eyelashes to complete the lash step.</small>
                        )}
                      </details>
                    )
                  })
                ) : (
                  <p>Your products and shade details will appear here.</p>
                )}
              </div>
            </details>
            {!viewing && <Sources added={added} />}
          </div>
        </section>
      )}
      {active && <ShadePhotoDialog source={photo} close={close} />}
    </>
  )
}
