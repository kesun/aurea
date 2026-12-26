import { LockButton } from '../components/LockButton'
import { PlaygroundCardContent, SelectedPiece } from '../components/PlaygroundCard'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { matchKit } from '../../engines/hair'
import { hairCatalogue } from '../../domain/hairstyles'
import { productTitle, scentFamilies } from '../../domain/products'
import { colourFamily } from '../../engines/colour'
import { availableFragrance } from '../../engines/fragrance'
import { pieceName } from '../../engines/styling'
import { coverOf } from '../../shared/inventory'
import { useInventory } from '../api/library'
import { gridPhoto } from '../features/catalog'
import { edit, closeEditor, applyEditor, applyBeauty } from '../features/atelier'
import { pairedLashes } from '../features/look'
import { blank, clearUnlocked, mergeOutfit, updateCanvas, useAtelier, type Canvas } from '../stores/atelier'
import { useLook } from '../stores/look'
import { useOutfit, resolveOutfit, wardrobeChoices } from '../stores/outfit'
import { currentView, useNavigation, useEditing, type AtelierEditor } from '../stores/navigation'
import { Portrait } from './HairstyleDialog'
import { AtelierGuide } from './LookGuide'
import { names, StylingOptions } from './StylingBrief'
import { initialBrief, suggestCanvas, type Scope } from '../features/concierge'
import { SurpriseButton } from '../components/SurpriseButton'
import { switchView } from '../features/navigation'
import './atelier.css'

function StoryRow({ label, values, empty }: { label: string; values: string[]; empty: string }) {
  const colours = [...new Set(values.map((c) => c.toUpperCase()))]
  return (
    <div className="storyRow">
      <small>{label}</small>
      {colours.length ? (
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
      ) : (
        <small>{empty}</small>
      )}
    </div>
  )
}
function Section({
  preview,
  id,
  filled,
  children,
  actions,
}: {
  preview: boolean
  id: AtelierEditor
  filled: boolean
  children: ReactNode
  actions?: ReactNode
}) {
  const { locks } = useAtelier((s) => s.look)
  const locked = locks.includes(id)
  const name = names[id]
  return (
    <section className="lookBar" aria-label={name}>
      <div className="lookActions atelierActions">
        <b>{name}</b>
        {!preview && filled && (
          <LockButton
            name={name}
            locked={!!locked}
            onClick={() => updateCanvas({ locks: locked ? locks.filter((k) => k !== id) : [...locks, id] })}
          />
        )}
        {!preview && !locked && (
          <>
            {actions}
            <button onClick={() => edit(id)} aria-label={(filled ? 'Edit ' : 'Choose ') + name}>
              {filled ? 'Edit' : 'Choose'}
            </button>
            {filled && (id === 'hair' || id === 'fragrance') && (
              <button aria-label={'Remove ' + name} onClick={() => updateCanvas({ [id]: blank[id] })}>
                Remove
              </button>
            )}
          </>
        )}
      </div>
      {children}
    </section>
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
  const concierge = view === 'concierge'
  const active = concierge || view === 'atelierPlayground'
  const editing = useEditing((s) => s.section)
  const { look: base, previous, compact } = useAtelier()
  const [brief, setBrief] = useState(initialBrief)
  const [target, setTarget] = useState<Scope>('all')
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [proposal, setProposal] = useState<(ReturnType<typeof suggestCanvas> & { base: Canvas }) | null>(null)
  const preview = proposal?.base === base ? proposal : null
  const look = preview?.look ?? base
  const scope = target !== 'all' && base.locks.includes(target) ? 'all' : target
  const beauty = useLook((s) => s.look)
  const fashion = useOutfit((s) => s.draft)
  const inventory = useInventory()
  const root = useRef<HTMLDivElement>(null)
  const last = useRef<AtelierEditor | null>(null)
  useLayoutEffect(() => {
    if (active && (editing || last.current)) {
      root.current?.focus({ preventScroll: true })
      root.current?.scrollIntoView({ block: 'start' })
    }
    last.current = editing
  }, [editing, active])
  useLayoutEffect(() => {
    if (proposal && proposal.base !== base) {
      setProposal(null)
      setMessage('Your look or inventory changed. Generate a fresh suggestion.')
    }
  }, [base, proposal])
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
              ? 'Choose a hairstyle to add it to My look.'
              : editing === 'fragrance'
                ? 'Choose a fragrance to wear with this look.'
                : 'You’re editing a copy. Your playground draft stays unchanged.'}
          </p>
        </section>
        {editing === 'fragrance' && <Fragrances />}
      </div>
    )
  const resetPreview = () => {
    setProposal(null)
    setMessage('')
  }
  function generate() {
    if (!inventory) return
    const next = suggestCanvas(inventory, useLook.getState().playRows, base, brief, scope, look)
    if (!next.changed) {
      setMessage(next.notes[0] || 'No different suggestion found. Try another brief or unlock a piece.')
      return
    }
    setMessage('')
    setProposal({ ...next, base })
    root.current?.focus({ preventScroll: true })
    root.current?.scrollIntoView({ block: 'start' })
  }
  const controls = (
    <section className="lookBar stylingPanel" aria-label="Styling brief">
      <div className="lookActions">
        <b>{preview ? 'Suggested look' : 'Styling brief'}</b>
        {preview ? (
          <>
            <button
              className="generateLook"
              onClick={() => {
                updateCanvas(preview.look)
                resetPreview()
                setOpen(false)
                if (concierge) switchView('atelierPlayground')
              }}
            >
              Use this look
            </button>
            <button onClick={generate}>Try another</button>
            <button onClick={resetPreview}>Discard</button>
          </>
        ) : concierge ? (
          <button onClick={() => switchView('atelierPlayground')}>Open My look</button>
        ) : (
          <SurpriseButton
            id="atelierSurprise"
            controls="atelierOptions"
            open={open}
            disabled={false}
            toggle={() => {
              setOpen(!open)
              setMessage('')
            }}
          />
        )}
      </div>
      {preview ? (
        <ul className="stylingReasons" aria-live="polite">
          {[...preview.reasons, ...preview.notes].map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : (
        (concierge || open) && (
          <StylingOptions
            brief={brief}
            change={(b) => {
              setBrief(b)
              setMessage('')
            }}
            scope={scope}
            choose={(s) => {
              setTarget(s)
              setMessage('')
            }}
            locks={base.locks}
            generate={generate}
          />
        )
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
  if (concierge && !preview)
    return (
      <div id="atelier" ref={root} tabIndex={-1}>
        {controls}
      </div>
    )
  const stock = wardrobeChoices(items)
  const chosen = resolveOutfit(stock, outfit)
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
  const clearChange = clearUnlocked(look)
  const accessories = chosen.filter(({ p }) => p.kind === 'Hair accessories')
  function cards(rows: typeof chosen) {
    return (
      <div className="outfitGrid">
        {rows.map((piece) => (
          <SelectedPiece
            key={piece.uid}
            piece={piece}
            draft={outfit}
            compact={compact}
            change={preview || fixed('outfit') ? undefined : (next) => updateCanvas({ outfit: next })}
          />
        ))}
      </div>
    )
  }
  return (
    <div
      id="atelier"
      ref={root}
      tabIndex={-1}
      className={preview ? 'previewLook' : compact ? 'compactLook' : ''}
    >
      {controls}
      <section className="lookBar" aria-label="My look">
        {!preview && (
          <div className="lookActions atelierActions">
            <b>My look</b>
            <button aria-pressed={compact} onClick={() => useAtelier.setState({ compact: !compact })}>
              {compact ? 'Expand' : 'Compact'}
            </button>
            <button
              disabled={!previous}
              onClick={() => previous && useAtelier.setState({ look: previous, previous: null })}
            >
              Undo
            </button>
            <button disabled={!clearChange} onClick={() => clearChange && updateCanvas(clearChange)}>
              {locks.length || outfit.some((d) => d.locked) ? 'Clear unlocked' : 'Clear look'}
            </button>
          </div>
        )}
        <div className="colourStory">
          <StoryRow label="Makeup" values={makeup.flatMap((x) => (x.c ? [x.c] : []))} empty="Add a shade" />
          <StoryRow
            label="Fashion"
            values={chosen.flatMap(({ p }) => p.colours ?? [])}
            empty="Add a piece with colours"
          />
        </div>
      </section>
      <div className="canvasGrid">
        <div className="canvasColumn">
          <Section
            preview={!!preview}
            id="outfit"
            filled={!!chosen.length}
            actions={
              !!fashion.length && (
                <button onClick={() => updateCanvas({ outfit: mergeOutfit(outfit, fashion) })}>
                  Use Fashion outfit
                </button>
              )
            }
          >
            {chosen.length ? (
              cards(chosen.filter((d) => !accessories.includes(d)))
            ) : (
              <p>
                {stock.length
                  ? 'Start with a favourite piece or suggest an outfit.'
                  : 'Add pieces in Wardrobe when you’re ready.'}
              </p>
            )}
            {accessories.length === chosen.length && !!accessories.length && (
              <p>Hair accessories appear with your hairstyle.</p>
            )}
          </Section>
          <Section preview={!!preview} id="hair" filled={!!style}>
            {style ? (
              <div className="canvasDetail">
                <Portrait h={style} />
                <div>
                  {kit?.name}
                  {kit?.tip && <small>{kit.tip}</small>}
                  <small>
                    {style.level} · {style.time} min
                    {kit?.matched
                      .filter((m) => m.count > 1)
                      .map(({ p, count }) => (
                        <span key={p.uid}>
                          {' '}
                          · {count} × {pieceName(p)}
                        </span>
                      ))}
                  </small>
                </div>
              </div>
            ) : (
              <p>Browse hairstyles by time, difficulty or accessories.</p>
            )}
            {cards(accessories)}
            {!!hairChoices.length && !preview && !fixed('outfit') && (
              <div className="lookSearch">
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
              </div>
            )}
          </Section>
        </div>
        <div className="canvasColumn">
          <Section
            preview={!!preview}
            id="makeup"
            filled={!!makeup.length}
            actions={
              !!beauty.length && <button onClick={() => applyBeauty(beauty, items)}>Use Beauty look</button>
            }
          >
            {!makeup.length ? (
              <p>Choose shades or try Surprise me in the makeup playground.</p>
            ) : (
              <AtelierGuide
                makeup={makeup}
                shadeNames={shadeNames}
                remove={
                  preview || fixed('makeup')
                    ? undefined
                    : (index, extra) => {
                        const next = extra
                          ? makeup.map((x, i) => (i === index ? { ...x, [extra]: undefined } : x))
                          : makeup.filter((_, i) => i !== index)
                        updateCanvas({ makeup: pairedLashes(next) })
                      }
                }
              />
            )}
          </Section>
          <Section preview={!!preview} id="fragrance" filled={!!scent}>
            {scent ? (
              <div className="canvasDetail">
                {photo && <img src={gridPhoto(photo)} alt="" />}
                <div>
                  {[scent.brand, scent.series, productTitle(scent)].filter(Boolean).join(' · ')}
                  <div className="scentFamilies">
                    {scentFamilies(scent).map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                  </div>
                  <small>
                    {[scent.topNotes, scent.heartNotes, scent.baseNotes].filter(Boolean).join(' · ')}
                  </small>
                </div>
              </div>
            ) : (
              <p>Choose a bottle or import a paired fragrance with a Beauty look.</p>
            )}
          </Section>
        </div>
      </div>
    </div>
  )
}
