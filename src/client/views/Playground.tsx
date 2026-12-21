import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useInventory } from '../api/library'
import { switchView } from '../features/navigation'
import { saveToday } from '../features/sync'
import { useScreenWakeLock } from '../features/useScreenWakeLock'
import { isReadOnly, useConnection } from '../stores/connection'
import { todaySchema } from '../../shared/inventory'
import { currentView, useNavigation } from '../stores/navigation'
import { useLook } from '../stores/look'
import { PrepGroups, ScentPair, Location } from '../components/Results'
import { StyleSymbol } from '../components/StyleSymbol'
import { aesthetics } from '../../engines/makeup'
import { families, colourFamily } from '../../engines/colour'
import { alphabetical } from '../features/controls'
import { amount, weightedLook } from '../features/coverage'
import { changeLook, togglePick, hasUpper } from '../features/look'
import { surprise } from '../features/surprise'
import { kindCounts, choiceGroups, refreshSources } from '../features/choices'
import { playKinds, restoreLook } from '../features/playground'
import { guideFor } from '../features/instructions'
import { currentScent, prepFor, scentInfo, exteriorFor } from '../features/preparation'
import type { LookPick, Photo } from '../features/types'
import { ShadePhotoDialog } from './ShadePhotoDialog'
import { Chip, LookGuide, Swatch } from './LookGuide'
import { LookStrip, drop, removeLabel, tracks } from './LookStrip'

const colours = alphabetical([...Object.keys(families), 'Clear'])
const paletteKey = 'aurea-one-palette'
function Sources({ added }: { added: (key: string) => void }) {
  const state = useLook()
  const { playKind, playRows, look, query, family } = state
  const counts = kindCounts(playRows)
  const groups = choiceGroups(state)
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
            onClick={() => useLook.setState({ playKind: k })}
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
          onChange={(e) => useLook.setState({ query: e.target.value })}
        />
        <select
          id="lookFamily"
          aria-label="Colour family"
          value={family}
          onChange={(e) => useLook.setState({ family: e.target.value })}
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
                {pans.map((x) => {
                  const label = [x.place, x.name, x.label, x.detail, x.c].filter(Boolean).join(' · ')
                  return (
                    <button
                      className="shadeTile fabricSwatch"
                      data-pick={index++}
                      disabled={needsUpper && x.role === 'lowerLashes'}
                      key={x.key}
                      aria-label={label}
                      title={label}
                      aria-pressed={chosen.has(x.key)}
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
                })}
              </div>
            </div>
          ))
        ) : (
          <p>
            {playRows.length
              ? 'No matching shades. Try another colour or search.'
              : 'Add a makeup product with shades in Collection to start a look.'}
          </p>
        )}
      </div>
    </section>
  )
}

export function Playground() {
  const navigation = useNavigation()
  const active = currentView(navigation) === 'playground'
  const inventory = useInventory()
  const items = inventory?.items ?? []
  const { look: draft, previousLook, photos, playRows, generation } = useLook()
  const busy = useConnection((s) => s.busy)
  const readOnly = useConnection(isReadOnly)
  const today = inventory?.today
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
  const [expanded] = useState(() => !matchMedia('(max-width:760px)').matches)
  useLayoutEffect(() => {
    restoreLook()
  }, [])
  useLayoutEffect(() => {
    if (inventory) refreshSources(inventory.items, inventory.rev)
  }, [inventory])
  useLayoutEffect(() => {
    if (!active) close()
    setPreview(null)
  }, [active, close, look])
  useLayoutEffect(() => {
    const el = bar.current!
    const observer = new ResizeObserver(() =>
      el.parentElement?.style.setProperty('--look-offset', el.offsetHeight + 22 + 'px'),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!pending.current) return
    const index = look.findIndex((x) => x.key === pending.current)
    pending.current = ''
    const swatch = bar.current?.querySelector('[data-drop="' + index + '"]')
    const track = swatch?.closest('.lookTrack')
    if (!track || !swatch) return
    const a = swatch.getBoundingClientRect(),
      b = track.getBoundingClientRect()
    track.scrollLeft += Math.min(0, a.left - b.left) + Math.max(0, a.right - b.right)
  }, [look])
  const guide = guideFor(look, playRows)
  const scent = currentScent(look, items)
  const prep = prepFor(look, scent, guide?.ordered ?? [], photos)
  const count = prep.products.length
  const canGenerate = playRows.some((p) =>
    p.kind === 'Mascara' ? p.shades.some((s) => s.role === 'lashes') : p.shades.length && p.kind !== 'Other',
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
      <section id="studio" hidden={!active}>
        <div className="lookBar" ref={bar}>
          {viewing ? (
            <div className="lookActions">
              <b>Today’s look</b>
              <button onClick={() => setReading(false)}>Back to my look</button>
            </div>
          ) : (
            <>
              <div className="lookActions">
                <b id="lookCount" aria-live="polite">
                  My look{look.length ? ' · ' + look.length : ''}
                </b>
                <button
                  id="surprise"
                  aria-expanded={styles}
                  aria-controls="styleChoices"
                  disabled={!canGenerate}
                  onClick={() => setStyles(!styles)}
                >
                  <span aria-hidden="true">✦</span> Surprise me
                </button>
                {snapshot && (
                  <button disabled={locked || saved} onClick={() => void saveToday(snapshot)}>
                    <span aria-hidden="true">{saved ? '✓' : '♥'}</span>{' '}
                    {busy === 'today' ? 'Saving…' : saved ? 'Saved' : 'Save as today’s look'}
                  </button>
                )}
                <button
                  id="evenLook"
                  hidden={!adjustable.size}
                  disabled={!look.some((x) => amount(x) !== 30)}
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
              </div>
              <div id="styleChoices" hidden={!styles}>
                {aesthetics.map((a, i) => (
                  <button key={a.name} data-style={i} onClick={() => surprise(i, items, one)}>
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
            </>
          )}
          <div inert={viewing}>
            <LookStrip look={visible} preview={setPreview} />
          </div>
        </div>
        <aside id="scentPair" hidden={!scent}>
          <ScentPair match={scentInfo(scent, look)} />
        </aside>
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
          {!viewing && (
            <Sources
              added={(key) => {
                pending.current = key
              }}
            />
          )}
        </div>
      </section>
      <ShadePhotoDialog source={photo} close={close} />
    </>
  )
}
