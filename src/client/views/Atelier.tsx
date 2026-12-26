import { StylePreferencesButton } from '../components/StylePreferencesButton'
import { RollButtons } from '../components/RollButtons'
import { LockButton } from '../components/LockButton'
import { PlaygroundCardContent } from '../components/PlaygroundCard'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { matchKit } from '../../engines/hair'
import { hairCatalogue } from '../../domain/hairstyles'
import { Photo } from '../components/ProductCards'
import { applicationCards } from '../features/instructions'
import { isLashProduct, productTitle, scentFamilies } from '../../domain/products'
import { colourFamily } from '../../engines/colour'
import { availableFragrance } from '../../engines/fragrance'
import { colourTraits, pieceName } from '../../engines/styling'
import { coverOf } from '../../shared/inventory'
import { useInventory } from '../api/library'
import { gridPhoto } from '../features/catalog'
import { edit, closeEditor, applyEditor, applyBeauty } from '../features/atelier'
import {
  blank,
  clearUnlocked,
  mergeOutfit,
  travel,
  updateCanvas,
  useAtelier,
  type Canvas,
} from '../stores/atelier'
import { useLook } from '../stores/look'
import { useOutfit, resolveOutfit, wardrobeChoices } from '../stores/outfit'
import {
  atelierSections,
  currentView,
  useNavigation,
  useEditing,
  type AtelierEditor,
} from '../stores/navigation'
import { Portrait } from './HairstyleDialog'
import { Chip, AtelierGuide } from './LookGuide'
import { names, StylingOptions } from './StylingBrief'
import { initialBrief, suggestCanvas, type Scope } from '../features/concierge'
import { useConnection, isReadOnly } from '../stores/connection'
import { Lookbook, saveLook } from './Lookbook'
import { wardrobeShape } from '../features/wardrobe'
import { slot } from '../../engines/outfit'
import './atelier.css'

function MakeupViews({
  cards,
  children,
}: {
  cards: ReturnType<typeof applicationCards>
  children: ReactNode
}) {
  const [applying, setApplying] = useState(false)
  return (
    <>
      <div className="makeupViews" role="group" aria-label="Makeup view">
        <button type="button" aria-pressed={!applying} onClick={() => setApplying(false)}>
          Colour overview
        </button>
        <button type="button" aria-pressed={applying} onClick={() => setApplying(true)}>
          Products &amp; application
        </button>
      </div>
      {!applying && <MakeupPalette cards={cards} />}
      <div className="studioGuide" hidden={!applying}>
        {children}
      </div>
    </>
  )
}
function MakeupPalette({ cards }: { cards: ReturnType<typeof applicationCards> }) {
  const groups = new Map<string, typeof cards>()
  for (const card of cards) {
    const kind = card.x.kind
    const group =
      kind === 'Lip'
        ? 'Lips'
        : kind === 'Eyebrow'
          ? 'Brows'
          : isLashProduct(kind) || ['Eyeliner', 'Eyeshadow', 'Aegyo sal'].includes(kind)
            ? 'Eyes'
            : ['Contour', 'Blush', 'Highlighter/Illuminator'].includes(kind)
              ? 'Cheeks'
              : 'Base'
    const entries = groups.get(group) ?? []
    entries.push(card)
    groups.set(group, entries)
  }
  const theme = cards.find((c) => c.x.style)?.x.style
  return (
    <div className="studioPans">
      {theme && <strong>{theme}</strong>}
      {[...groups].map(([name, entries]) => (
        <div className="paletteRow" key={name}>
          <b>{name}</b>
          <div className="lookColours">
            {entries.map(({ x, title }) => (
              <div key={x.key} title={[title, x.finish].filter(Boolean).join(' · ')}>
                <Chip x={x} />
              </div>
            ))}
          </div>
          <div className="paletteLabels">
            {entries.map(({ x, title }) => (
              <div key={x.key} className="paletteTone">
                {title !== name && <span>{title}</span>}
                {x.finish && x.finish !== 'Unknown' && <small>{x.finish}</small>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
function StoryRow({ label, values }: { label: string; values: string[] }) {
  const colours = [...new Set(values.map((c) => c.toUpperCase()))]
  if (!colours.length) return null
  return (
    <div className="storyPans" role="group" aria-label={label + ' colours'}>
      {colours.map((c) => (
        <i
          key={c}
          role="img"
          aria-label={colourFamily(c) + ' ' + c}
          title={colourFamily(c) + ' · ' + c}
          style={{ background: c }}
        />
      ))}
    </div>
  )
}
function RerollIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 8a6.5 6.5 0 1 0 .2 4M16 3v5h-5" />
    </svg>
  )
}
function Section({
  id,
  filled,
  children,
  reroll,
  actions,
}: {
  id: AtelierEditor
  filled: boolean
  children: ReactNode
  reroll: () => void
  actions?: ReactNode
}) {
  const { locks } = useAtelier((s) => s.look)
  const locked = locks.includes(id)
  const name = names[id]
  const editLabel = (filled ? 'Edit ' : 'Choose ') + name
  const removable = filled && (id === 'hair' || id === 'fragrance')
  return (
    <section className={'studioSection ' + (id === 'outfit' ? 'studioOutfit' : id)} aria-label={name}>
      <div className="sectionHeader">
        <div className="sectionTitle">
          <h2>{name}</h2>
          {!locked && (
            <button title={editLabel} aria-label={editLabel} onClick={() => edit(id)}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 16 16.5 3.5a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
              </svg>
            </button>
          )}
          {!locked && (
            <button title={'Reroll ' + name} aria-label={'Reroll ' + name} onClick={reroll}>
              <RerollIcon />
            </button>
          )}
          {filled && (
            <LockButton
              name={name}
              locked={locked}
              onClick={() => updateCanvas({ locks: locked ? locks.filter((k) => k !== id) : [...locks, id] })}
            />
          )}
        </div>
        {!locked && (actions || removable) && (
          <div className="sectionEdit">
            {actions}
            {removable && (
              <button aria-label={'Remove ' + name} onClick={() => updateCanvas({ [id]: blank[id] })}>
                Remove
              </button>
            )}
          </div>
        )}
      </div>
      {children}
    </section>
  )
}
function Gap({ kind, idea }: { kind: string; idea: string }) {
  return (
    <div className="studioGap" data-kind={kind}>
      <svg viewBox="0 0 90 90" aria-hidden="true">
        <path
          d={
            kind === 'Bottoms'
              ? 'M27 15H63L79 73Q45 83 11 73ZM27 23H63M35 23L27 74M55 23L63 74'
              : wardrobeShape(kind)
          }
          fill="#ead5ca"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
      <span>Idea · {idea}</span>
    </div>
  )
}
function Fragrances() {
  const inventory = useInventory()
  const [query, setQuery] = useState('')
  const stock = (inventory?.items ?? []).filter(availableFragrance)
  const choices = stock.filter((p) =>
    [p.brand, p.name, p.series, p.detail, p.topNotes, p.heartNotes, p.baseNotes]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <section className="lookBar">
      {stock.length ? (
        <div className="lookSearch">
          <input
            type="search"
            aria-label="Search fragrances"
            placeholder="Search fragrances or notes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      ) : (
        <p>No fragrances available. Add a bottle in Beauty’s Collection to choose it here.</p>
      )}
      {!!stock.length && !choices.length && <p>No matching fragrances.</p>}
      <div className="outfitGrid">
        {choices.map((p, index) => (
          <button
            key={p.uid}
            className="card"
            aria-label={'Choose ' + productTitle(p)}
            onClick={() => {
              updateCanvas({ fragrance: p.uid })
              closeEditor()
            }}
          >
            <PlaygroundCardContent p={p} index={index} />
          </button>
        ))}
      </div>
    </section>
  )
}

export function Atelier() {
  const view = useNavigation(currentView)
  const active = view === 'atelierStudio'
  const editing = useEditing((s) => s.section)
  const { look, past, future } = useAtelier()
  const [brief, setBrief] = useState(initialBrief)
  const [open, setOpen] = useState(false)
  const [overview, setOverview] = useState(true)
  const [ideas, setIdeas] = useState(true)
  const [notice, setNotice] = useState<{ look: Canvas; text: string }>()
  function setMessage(text: string) {
    setNotice({ text, look: useAtelier.getState().look })
  }
  const message = notice?.look === look ? notice.text : ''
  const [reasons, setReasons] = useState<{ look: Canvas; lines: string[] }>()

  const beauty = useLook((s) => s.look)
  const fashion = useOutfit((s) => s.draft)
  const inventory = useInventory()
  const saveDisabled = useConnection((s) => isReadOnly(s) || !!s.busy)
  const root = useRef<HTMLDivElement>(null)
  const last = useRef<AtelierEditor | null>(null)
  useLayoutEffect(() => {
    if (active && (editing || last.current)) {
      root.current?.focus({ preventScroll: true })
      root.current?.scrollIntoView({ block: 'start' })
    }
    last.current = editing
  }, [editing, active])
  if (view === 'lookbook' && inventory) return <Lookbook inventory={inventory} />
  if (!active || !inventory) return null
  const { items } = inventory
  const { outfit, makeup, hair, fragrance, locks } = look
  const fixed = (k: AtelierEditor) => locks.includes(k)
  if (editing)
    return (
      <div id="atelier" ref={root} tabIndex={-1}>
        <section className="lookBar">
          <div className="lookActions">
            <b>Atelier · {names[editing]}</b>
            <button onClick={closeEditor}>Cancel</button>
            {(editing === 'makeup' || editing === 'outfit') && (
              <button onClick={() => applyEditor(items)}>Apply to Atelier</button>
            )}
          </div>
          <p>
            {editing === 'hair'
              ? 'Choose a hairstyle for this look.'
              : editing === 'fragrance'
                ? 'Choose a fragrance to wear with this look.'
                : 'You’re editing a copy. Your playground draft stays unchanged.'}
          </p>
        </section>
        {editing === 'fragrance' && <Fragrances />}
      </div>
    )
  function generate(scope: Scope, target?: string, options = brief) {
    if (!inventory) return
    let next
    for (let attempt = 0; attempt < 5; attempt++) {
      next = suggestCanvas(inventory, useLook.getState().playRows, look, options, scope, Math.random, target)
      if (next.changed) break
    }
    if (!next?.changed) {
      setMessage(next?.notes[0] || 'No other match available. Try changing the brief or unlocking a piece.')
      return
    }
    updateCanvas(next.look)
    setMessage(next.notes.join(' '))
    setReasons({ look: useAtelier.getState().look, lines: next.reasons })
    if (scope === 'all') {
      setOpen(false)
      root.current?.scrollIntoView({ block: 'start' })
    }
  }
  const clearChange = clearUnlocked(look, items)
  const filled = !!(makeup.length || outfit.length || hair || fragrance)
  const stock = wardrobeChoices(items)
  const controls = (
    <section className="studioControls lookBar" aria-label="Styling brief">
      <div className="lookActions draftActions">
        <button
          disabled={!past.length}
          onClick={() => {
            travel('past')
            setMessage('')
          }}
        >
          Undo
        </button>
        <button
          disabled={!future.length}
          onClick={() => {
            travel('future')
            setMessage('')
          }}
        >
          Redo
        </button>
        <button
          disabled={!filled || !clearChange}
          onClick={() => {
            if (clearChange) updateCanvas(clearChange)
            setMessage('')
          }}
        >
          {locks.length || outfit.some((d) => d.locked) ? 'Clear unlocked' : 'Clear look'}
        </button>

        <button disabled={!filled} aria-pressed={!overview} onClick={() => setOverview(!overview)}>
          {overview ? 'Show details' : 'Overview'}
        </button>
        <button
          disabled={!filled || saveDisabled}
          onClick={async () => setMessage(await saveLook(look, inventory))}
        >
          Save look
        </button>
        <StylePreferencesButton controls="atelierOptions" open={open} toggle={() => setOpen(!open)} />
      </div>
      {open ? (
        <StylingOptions
          brief={brief}
          pieces={stock}
          ideas={ideas}
          setIdeas={setIdeas}
          change={(next) => {
            setBrief(next)
            setMessage('')
          }}
        />
      ) : (
        <small>
          {[
            brief.occasion,
            brief.weather,
            ...brief.aesthetics,
            brief.colour,
            brief.adventure,
            brief.preferSets ? 'Matching sets' : '',
            brief.minutes ? brief.minutes + ' min' : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      )}
      <RollButtons
        label="Suggest look"
        disabled={locks.length === atelierSections.length}
        suggest={() => generate('all')}
        wild={() => generate('all', undefined, initialBrief)}
      />
      {message && <p role="status">{message}</p>}
    </section>
  )
  const chosen = resolveOutfit(stock, outfit)
  const routine = applicationCards(makeup)
  const selectedProducts = new Set(makeup.map((x) => x.productKey))
  const shadeNames = new Map(
    items
      .filter((p) => selectedProducts.has(p.uid))
      .flatMap((p) => p.shades.map((s) => [p.uid + ':' + s.uid, s.n] as const)),
  )
  const style = hairCatalogue.find((h) => h.id === hair)
  const kit =
    style &&
    matchKit(
      style,
      chosen.map(({ p }) => p),
    )
  const hairChoices = stock.filter(
    (p) => p.kind === 'Hair accessories' && !chosen.some((d) => d.uid === p.uid),
  )
  const finishes = style ? matchKit(style, hairChoices).alternatives : []
  const otherChoices = hairChoices.filter((p) => !finishes.some((m) => m.p.uid === p.uid))
  const scent = items.filter(availableFragrance).find((p) => p.uid === fragrance)
  const photo = scent && coverOf(scent)
  const accessories = chosen.filter(({ p }) => p.kind === 'Hair accessories')
  const clothing = chosen.filter((d) => !accessories.includes(d))
  const has = (kind: string) => clothing.some((d) => slot(d.p) === kind)
  const separates = !has('Dresses & one-pieces')
  const warm =
    brief.colour === 'Warm' ||
    (brief.colour !== 'Cool' &&
      clothing.some((d) => d.p.colours?.some((c) => colourTraits(c).Temperature === 'Warm')))
  const cold = ['Snowy', 'Cold'].includes(brief.weather)
  const formal = ['Dinner', 'Gala', 'Wedding'].includes(brief.occasion)
  function cards(rows: typeof chosen) {
    return rows.map(({ uid, p, locked }) => {
      const name = pieceName(p)
      const editable = !fixed('outfit') && !(p.kind === 'Hair accessories' && fixed('hair'))
      return (
        <article key={uid} className="studioPiece shadeTile fabricSwatch" data-kind={slot(p)}>
          <details>
            <summary aria-label={'Details for ' + name}>
              <div className="art shadePaint">
                {coverOf(p) ? (
                  <Photo key={coverOf(p)} original={coverOf(p)} src={gridPhoto(coverOf(p))} />
                ) : (
                  <svg viewBox="0 0 90 90" aria-hidden="true">
                    <path
                      d={wardrobeShape(p.kind)}
                      fill={p.colours?.[0] ?? '#edc7c2'}
                      stroke="#825849"
                      strokeWidth="1.5"
                    />
                  </svg>
                )}
              </div>
              <span className="shadeText">
                <span>{name}</span>
              </span>
            </summary>
            <small>{[p.format, p.place, p.size, p.material].filter(Boolean).join(' · ')}</small>
          </details>
          {editable && (
            <div className="pieceTools">
              <LockButton
                name={name}
                locked={locked}
                onClick={() =>
                  updateCanvas({ outfit: outfit.map((d) => (d.uid === uid ? { uid, locked: !locked } : d)) })
                }
              />
              <button
                disabled={locked}
                title={'Reroll ' + name}
                onClick={() => generate('outfit', uid)}
                aria-label={'Reroll ' + name}
              >
                <RerollIcon />
              </button>
              <button
                disabled={locked}
                title={'Remove ' + name + ' from look'}
                aria-label={'Remove ' + name}
                onClick={() => updateCanvas({ outfit: outfit.filter((d) => d.uid !== uid) })}
              >
                <span aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 5h14M7 5V2h6v3M5 5l1 13h8l1-13M8.5 8v6m3-6v6" />
                  </svg>
                </span>
              </button>
            </div>
          )}
        </article>
      )
    })
  }
  const showIdeas = ideas
  return (
    <div id="atelier" ref={root} tabIndex={-1}>
      {controls}
      <div className={filled && overview ? 'studioBoard lookBar overview' : 'studioBoard lookBar'}>
        {filled && (
          <div className="colourStory">
            <StoryRow label="Makeup" values={makeup.flatMap((x) => (x.c ? [x.c] : []))} />
            <StoryRow label="Fashion" values={chosen.flatMap(({ p }) => p.colours ?? [])} />
          </div>
        )}
        <div className="studioGrid">
          <Section
            id="outfit"
            filled={!!chosen.length}
            reroll={() => generate('outfit')}
            actions={
              !!fashion.length && (
                <button onClick={() => updateCanvas({ outfit: mergeOutfit(outfit, fashion) })}>
                  Use Fashion outfit
                </button>
              )
            }
          >
            <div className="studioPieces">
              {showIdeas && separates && !has('Tops') && (
                <Gap kind="Tops" idea={cold ? 'Soft knit' : warm ? 'Ivory blouse' : 'Pale blue blouse'} />
              )}
              {cards(clothing)}
              {showIdeas && separates && !has('Bottoms') && (
                <Gap
                  kind="Bottoms"
                  idea={
                    cold ? 'Wool skirt' : formal ? 'Satin midi skirt' : warm ? 'Camel skirt' : 'Navy skirt'
                  }
                />
              )}
              {showIdeas && !has('Shoes') && (
                <Gap kind="Shoes" idea={cold ? 'Ankle boots' : formal ? 'Slingback heels' : 'Ballet flats'} />
              )}
            </div>
          </Section>
          <Section
            id="makeup"
            filled={!!makeup.length}
            reroll={() => generate('makeup')}
            actions={
              !!beauty.length && <button onClick={() => applyBeauty(beauty, items)}>Use Beauty look</button>
            }
          >
            {makeup.length ? (
              <MakeupViews cards={routine}>
                <AtelierGuide cards={routine} shadeNames={shadeNames} />
              </MakeupViews>
            ) : (
              <div className="emptyPans" aria-hidden="true">
                {['#eac9aa', '#c28776', '#b36b7d', '#803f50', '#523238'].map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </div>
            )}
          </Section>
          <Section id="hair" filled={!!style} reroll={() => generate('hair')}>
            {style ? (
              <div className="canvasDetail">
                <Portrait h={style} />
                <details>
                  <summary>{style.name}</summary>
                  <small>
                    {style.level} · {style.time} min
                  </small>
                  <p>{style.how}</p>
                </details>
                {kit?.tip && <small>{kit.tip}</small>}
                {kit?.matched
                  .filter((m) => m.count > 1)
                  .map(({ p, count }) => (
                    <small key={p.uid}>
                      {count} × {pieceName(p)}
                    </small>
                  ))}
                {!!kit?.missing.length && <small>Needed · {kit.missing.join(', ')}</small>}
              </div>
            ) : (
              <svg viewBox="0 0 90 90" className="studioBottle" aria-hidden="true">
                <path
                  d={wardrobeShape('Hair accessories')}
                  fill="#ecc6c0"
                  stroke="#97566b"
                  strokeWidth="1.5"
                />
              </svg>
            )}
            {!!accessories.length && <div className="studioPieces">{cards(accessories)}</div>}
            {!!hairChoices.length && !fixed('outfit') && !fixed('hair') && (
              <select
                aria-label="Add hair accessory"
                value=""
                onChange={(e) => {
                  if (e.target.value)
                    updateCanvas({ outfit: [...outfit, { uid: e.target.value, locked: false }] })
                }}
              >
                <option value="">Add hair accessory…</option>
                {!!finishes.length && (
                  <optgroup label={'Optional finishes for ' + style?.name}>
                    {finishes.map(({ p, count }) => (
                      <option key={p.uid} value={p.uid}>
                        {count > 1 ? count + ' × ' : ''}
                        {pieceName(p)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherChoices.map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {pieceName(p)}
                  </option>
                ))}
              </select>
            )}
          </Section>
          <Section id="fragrance" filled={!!scent} reroll={() => generate('fragrance')}>
            <div className="canvasDetail">
              {photo ? (
                <img src={gridPhoto(photo)} alt="" />
              ) : (
                <svg viewBox="0 0 90 100" className="studioBottle" aria-hidden="true">
                  <path fill="#dbb377" d="M32 5H58V21H32ZM36 22H54V31H36Z" />
                  <rect x="15" y="31" width="60" height="62" rx="14" fill="#f4d7c6" stroke="#b07d59" />
                  <path fill="#dfa5a1" d="M20 50H70V79Q70 88 61 88H29Q20 88 20 79Z" />
                  <rect x="28" y="46" width="34" height="28" fill="ivory" stroke="#b07d59" />
                  <text x="45" y="66" textAnchor="middle" fontFamily="Georgia" fill="#78344b">
                    A
                  </text>
                </svg>
              )}
              {scent && (
                <details>
                  <summary>
                    {[scent.brand, scent.series, productTitle(scent)].filter(Boolean).join(' · ')}
                  </summary>
                  <small>
                    {[scent.place, ...scentFamilies(scent), scent.topNotes, scent.heartNotes, scent.baseNotes]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </details>
              )}
            </div>
          </Section>
        </div>
        {reasons?.look === look && !!reasons.lines.length && (
          <details className="studioWhy">
            <summary>Why these choices?</summary>
            <ul>
              {reasons.lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}
