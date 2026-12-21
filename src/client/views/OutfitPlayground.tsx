import { useCardGlow } from '../components/Glow'
import { useState, useEffect, useRef } from 'react'
import { z } from 'zod'
import { ProductCardContent } from '../components/ProductCards'
import { productCard } from '../features/collection'
import { type Item } from '../../shared/inventory'
import { availableForStyling, pairingReasons } from '../../engines/styling'
import { useInventory } from '../api/library'
import { currentView, useNavigation } from '../stores/navigation'
import { switchView } from '../features/navigation'
import './outfit.css'

const draftKey = 'aurea-outfit'
const draftSchema = z.array(z.object({ uid: z.string(), locked: z.boolean() }))
type Draft = z.infer<typeof draftSchema>
function readDraft(): Draft {
  try {
    return draftSchema.parse(JSON.parse(sessionStorage.getItem(draftKey) ?? '[]'))
  } catch {
    return []
  }
}
function title(p: Item) {
  return p.name || [p.brand, p.format || p.kind].filter(Boolean).join(' ')
}
function reveal(section: HTMLElement | null) {
  section?.focus({ preventScroll: true })
  if (
    !section ||
    (section.getBoundingClientRect().top >= 0 && section.getBoundingClientRect().top < innerHeight / 2)
  )
    return
  section.scrollIntoView({
    block: 'start',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}
function Piece({ p, index }: { p: Item; index: number }) {
  return (
    <ProductCardContent
      card={productCard({ p, i: index, j: -1, d: 0, matches: [] })}
      compact={false}
      measuring={false}
    />
  )
}
function PairingHint({ name, reason }: { name: string; reason: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      type="button"
      className="pairingHint"
      aria-label={name + ' · ' + reason}
      aria-expanded={open}
      onClick={(e) => {
        e.currentTarget.focus({ preventScroll: true })
        setOpen(!open)
      }}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false)
          e.currentTarget.blur()
        }
      }}
    >
      ✦<span>{reason}</span>
    </button>
  )
}
export function OutfitPlayground() {
  const glow = useCardGlow()
  const active = useNavigation(currentView) === 'outfit'
  const inventory = useInventory()
  const [draft, setDraft] = useState(readDraft)
  const [swap, setSwap] = useState('')
  const [kind, setKind] = useState('')
  const [query, setQuery] = useState('')
  const picker = useRef<HTMLElement>(null)
  const board = useRef<HTMLElement>(null)
  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft))
    } catch {
      /* The board still works in memory. */
    }
  }, [draft])
  if (!active) return null
  if (!inventory) return <p>Loading wardrobe…</p>
  const pieces = inventory.items.filter((p) => p.collection === 'fashion')
  const byId = new Map(pieces.map((p, index) => [p.uid, { p, index }]))
  const chosen = draft.flatMap((d) => {
    const entry = byId.get(d.uid)
    return entry ? [{ ...d, ...entry }] : []
  })
  const target = chosen.find((d) => d.uid === swap && !d.locked)
  const categories = [...new Set(pieces.map((p) => p.kind))].sort()
  const category = categories.some((k) => k === kind) ? kind : ''
  const choices = Array.from(byId.values()).filter(
    ({ p }) =>
      availableForStyling(p) &&
      !chosen.some((d) => d.uid === p.uid) &&
      (!category || p.kind === category) &&
      [p.name, p.brand, p.kind, p.format, ...(p.aesthetics ?? []), ...(p.occasions ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  function browse(p?: Item) {
    setSwap(p?.uid ?? '')
    setKind(p?.kind ?? '')
    setQuery('')
    reveal(picker.current)
  }
  function select(p: Item) {
    const next = { uid: p.uid, locked: false }
    setDraft(target ? draft.map((d) => (d.uid === target.uid ? next : d)) : [...draft, next])
    setSwap('')
    if (target) {
      setKind('')
      setQuery('')
    }
    reveal(board.current)
  }
  return (
    <div id="outfitStudio" className="outfit" {...glow}>
      <section className="lookBar" ref={board} tabIndex={-1} aria-label="Outfit board">
        <div className="lookActions">
          <b aria-live="polite">My outfit{chosen.length ? ' · ' + chosen.length : ''}</b>
          {chosen.length > 0 && (
            <button
              disabled={!chosen.some((d) => !d.locked)}
              onClick={() => {
                setDraft(draft.filter((d) => d.locked))
                setSwap('')
              }}
            >
              Clear unlocked
            </button>
          )}
        </div>
        {!chosen.length && (
          <p>
            {pieces.length
              ? 'Choose a piece from your wardrobe to start an outfit.'
              : 'Add your first wardrobe piece to start an outfit.'}
          </p>
        )}
        <div className="outfitGrid">
          {chosen.map(({ p, index, locked, uid }) => (
            <article key={uid} className={target?.uid === uid ? 'card replacing' : 'card'}>
              <Piece p={p} index={index} />
              <div className="lookActions pieceTools">
                <button
                  aria-label={(locked ? 'Unlock ' : 'Lock ') + title(p)}
                  aria-pressed={locked}
                  onClick={() => {
                    setDraft(draft.map((d) => (d.uid === uid ? { uid, locked: !locked } : d)))
                    if (uid === swap) setSwap('')
                  }}
                >
                  {locked ? 'Unlock' : 'Lock'}
                </button>
                {!locked && (
                  <>
                    <button aria-label={'Swap ' + title(p)} onClick={() => browse(p)}>
                      Swap
                    </button>
                    <button
                      aria-label={'Remove ' + title(p)}
                      onClick={() => {
                        setDraft(draft.filter((d) => d.uid !== uid))
                        if (uid === swap) setSwap('')
                      }}
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="lookActions outfitFooter">
          {pieces.length ? (
            <button className="browsePieces" onClick={() => browse()}>
              Browse wardrobe ↓
            </button>
          ) : (
            <button className="openWardrobe" onClick={() => switchView('wardrobe')}>
              Open wardrobe
            </button>
          )}
        </div>
      </section>
      {pieces.length > 0 && (
        <section className="lookBar" ref={picker} tabIndex={-1} aria-label="Choose pieces">
          <div className="lookActions">
            <b>{target ? 'Replace ' + title(target.p) : 'Wardrobe'}</b>
            {target && <button onClick={() => browse()}>Cancel swap</button>}
          </div>
          <div className="lookSearch">
            <select aria-label="Piece category" value={category} onChange={(e) => setKind(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Search pieces"
              placeholder="Search pieces"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="outfitGrid">
            {choices.map(({ p, index }) => {
              const reason = chosen.filter((d) => d !== target).flatMap((d) => pairingReasons(d.p, p))[0]
              return (
                <div className="outfitChoice" key={p.uid}>
                  <button
                    className="card"
                    aria-label={(target ? 'Choose ' : 'Add ') + title(p)}
                    onClick={() => select(p)}
                  >
                    <Piece p={p} index={index} />
                  </button>
                  {reason && <PairingHint name={title(p)} reason={reason} />}
                </div>
              )
            })}
          </div>
          {!choices.length && (
            <p>No other available pieces match. Try another category or clear your search.</p>
          )}
        </section>
      )}
    </div>
  )
}
