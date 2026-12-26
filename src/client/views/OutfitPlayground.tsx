import { useCardVisibility } from '../components/useCardVisibility'
import { useState, useRef } from 'react'
import { workingOutfit, changeOutfit, undoOutfit, wardrobeChoices, resolveOutfit } from '../stores/outfit'
import { SurpriseButton } from '../components/SurpriseButton'
import { PlaygroundCardContent, SelectedPiece } from '../components/PlaygroundCard'
import { type Item } from '../../shared/inventory'
import { FashionChoices } from '../components/FashionChoices'
import { suggestOutfit, defaultBrief, pairingHints, type Brief } from '../../engines/outfit'
import { pieceName as title, occasionsFor } from '../../engines/styling'
import { useInventory } from '../api/library'
import { currentView, useEditing, useNavigation } from '../stores/navigation'
import { switchView } from '../features/navigation'
import './outfit.css'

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
function PairingHint({ name, reasons }: { name: string; reasons: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      type="button"
      className="pairingHint"
      aria-label={name + ' · ' + reasons.join('; ')}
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
      ✦
      <span>
        {reasons.map((reason) => (
          <em key={reason}>{reason}</em>
        ))}
      </span>
    </button>
  )
}
type Piece = ReturnType<typeof wardrobeChoices>[number]
function WardrobeChoice({
  p,
  index,
  position,
  windowed,
  anchors,
  adventure,
  swapping,
  select,
}: {
  p: Piece
  index: number
  position: number
  windowed: boolean
  anchors: Piece[]
  adventure: Brief['adventure']
  swapping: boolean
  select: (p: Item) => void
}) {
  const { ref, mounted, height } = useCardVisibility(windowed, position)
  const reasons = mounted && anchors.length ? pairingHints(p, anchors, adventure) : []
  return (
    <div className="outfitChoice">
      <button
        ref={ref}
        className="card"
        style={mounted ? undefined : { height: height ?? 290 }}
        aria-label={(swapping ? 'Choose ' : 'Add ') + title(p)}
        onClick={() => select(p)}
      >
        {mounted && <PlaygroundCardContent p={p} index={index} />}
      </button>
      {reasons.length > 0 && <PairingHint name={title(p)} reasons={reasons} />}
    </div>
  )
}
export function OutfitPlayground() {
  const editing = useEditing((s) => s.section === 'outfit')
  const active = useNavigation(currentView) === 'outfit' || editing
  const useDraft = useEditing(workingOutfit)
  const inventory = useInventory()
  const { draft, previous, message } = useDraft()
  const setMessage = (message: string) => useDraft.setState({ message })
  const [brief, setBrief] = useState(defaultBrief)
  const [showBrief, setShowBrief] = useState(false)
  const [swap, setSwap] = useState('')
  const [kind, setKind] = useState('')
  const [query, setQuery] = useState('')
  const picker = useRef<HTMLElement>(null)
  const board = useRef<HTMLElement>(null)
  const actions = useRef<HTMLDivElement>(null)
  if (!active) return null
  if (!inventory) return <p>Loading wardrobe…</p>
  const pieces = wardrobeChoices(inventory.items)
  const chosen = resolveOutfit(pieces, draft)
  const target = chosen.find((d) => d.uid === swap && !d.locked)
  const categories = [...new Set(pieces.map((p) => p.kind))].sort()
  const category = categories.some((k) => k === kind) ? kind : ''
  const anchors = chosen.filter((d) => d !== target).map((d) => d.p)
  const search = query.trim().toLowerCase()
  const selected = new Set(chosen.map((d) => d.uid))
  const choices = pieces
    .map((p, index) => ({ p, index }))
    .filter(
      ({ p }) =>
        !selected.has(p.uid) &&
        (!category || p.kind === category) &&
        (!search ||
          [p.name, p.brand, p.kind, p.format, ...(p.aesthetics ?? []), ...occasionsFor(p)]
            .join(' ')
            .toLowerCase()
            .includes(search)),
    )
  function generate(options: Brief) {
    const locked = chosen.filter((d) => d.locked).map((d) => d.p)
    const result = suggestOutfit(
      pieces,
      locked,
      options,
      chosen.map((d) => d.uid),
    )
    if (result.pieces) {
      changeOutfit(
        result.pieces.map((p) => ({ uid: p.uid, locked: locked.includes(p) })),
        result.message || 'Suggested outfit',
      )
      setSwap('')
      setKind('')
      setQuery('')
    } else setMessage(result.message)
    actions.current?.scrollIntoView({ block: 'start' })
  }
  function browse(p?: Item) {
    setSwap(p?.uid ?? '')
    setKind(p?.kind ?? '')
    setQuery('')
    reveal(picker.current)
  }
  function select(p: Item) {
    const next = { uid: p.uid, locked: false }
    changeOutfit(target ? draft.map((d) => (d.uid === target.uid ? next : d)) : [...draft, next])
    setSwap('')
    if (target) {
      setKind('')
      setQuery('')
    }
    reveal(board.current)
  }
  return (
    <div id="outfitStudio" className="outfit">
      <section className="lookBar" ref={board} tabIndex={-1} aria-label="Outfit board">
        <div className="lookActions">
          <b aria-live="polite">My outfit{chosen.length ? ' · ' + chosen.length : ''}</b>
          <SurpriseButton
            id="outfitSurprise"
            controls="outfitOptions"
            open={showBrief && !!pieces.length}
            disabled={!pieces.length}
            toggle={() => setShowBrief(!showBrief)}
          />
          <button
            disabled={!previous}
            onClick={() => {
              undoOutfit()
              setSwap('')
            }}
          >
            Undo
          </button>

          <button
            disabled={!chosen.some((d) => !d.locked)}
            onClick={() => {
              changeOutfit(draft.filter((d) => d.locked))
              setSwap('')
            }}
          >
            {chosen.some((d) => d.locked) ? 'Clear unlocked' : 'Clear outfit'}
          </button>
        </div>
        {showBrief && pieces.length > 0 && (
          <div id="outfitOptions">
            <FashionChoices
              pieces={pieces}
              brief={brief}
              change={(b) => {
                setBrief(b)
                setMessage('')
              }}
            />
            <div className="outfitRolls" ref={actions}>
              <button className="generateOutfit" onClick={() => generate(brief)}>
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <path fill="#f1afbd" d="M3 26 18 11l3 3L6 29z" />
                  <path d="m14 15 3 3" />
                  <path fill="currentColor" d="M23 2q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z" />
                  <path d="M8 6v6m-3-3h6m13 11v6m-3-3h6" />
                </svg>
                Suggest outfit
                <small>Follow my preferences</small>
              </button>
              <button className="wildCard" onClick={() => generate(defaultBrief)}>
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <rect
                    x="3"
                    y="6"
                    width="16"
                    height="21"
                    rx="3"
                    transform="rotate(-14 11 16)"
                    fill="#a65d82"
                  />
                  <g transform="rotate(13 20 16)">
                    <rect x="12" y="5" width="16" height="22" rx="3" fill="#fff1d4" />
                    <path fill="#a22d59" stroke="none" d="m20 9 5 7-5 7-5-7Z" />
                  </g>
                </svg>
                Wild card
                <small>Skip my preferences</small>
              </button>
            </div>
            <div className="lookActions">
              <small>Both keep locked pieces.</small>
              <button
                onClick={() => {
                  setBrief(defaultBrief)
                  setMessage('')
                }}
              >
                Reset preferences
              </button>
            </div>
          </div>
        )}
        {message && <p role="status">{message}</p>}
        {!chosen.length && !message && (
          <p>
            {pieces.length
              ? 'Choose a piece from your wardrobe to start an outfit.'
              : inventory.items.some((p) => p.collection === 'fashion' && !p.archivedAt)
                ? 'No pieces are available. Check wear status and pieces set aside in Wardrobe.'
                : 'Add your first wardrobe piece to start an outfit.'}
          </p>
        )}
        <div className="outfitGrid">
          {chosen.map((piece) => (
            <SelectedPiece
              key={piece.uid}
              piece={piece}
              draft={draft}
              replacing={target?.uid === piece.uid}
              swap={() => browse(piece.p)}
              change={(next) => {
                changeOutfit(next)
                if (piece.uid === swap) setSwap('')
              }}
            />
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
            {choices.map(({ p, index }, i) => (
              <WardrobeChoice
                key={p.uid}
                p={p}
                index={index}
                position={i}
                windowed={choices.length >= 24}
                anchors={anchors}
                adventure={brief.adventure}
                swapping={!!target}
                select={select}
              />
            ))}
          </div>
          {!choices.length && (
            <div className="lookActions">
              <p>
                {chosen.length === pieces.length
                  ? 'All available pieces are in your outfit.'
                  : 'No other pieces match these filters.'}
              </p>
              {chosen.length < pieces.length && (
                <button
                  onClick={() => {
                    setQuery('')
                    setKind('')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
