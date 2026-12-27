import { RemoveIcon } from '../components/RemoveIcon'
import { LockButton } from '../components/LockButton'
import { PlaygroundCardContent } from '../components/PlaygroundCard'
import { useState, type ReactNode } from 'react'
import { applicationCards } from '../features/instructions'
import { isLashProduct, productTitle } from '../../domain/products'
import { colourFamily } from '../../engines/colour'
import { availableFragrance } from '../../engines/fragrance'
import { useInventory } from '../api/library'
import { edit, closeEditor } from '../features/atelier'
import { blank, updateCanvas, useAtelier } from '../stores/atelier'
import { type AtelierEditor } from '../stores/navigation'
import { Chip } from './LookGuide'
import { names } from './StylingBrief'
import { wardrobeShape } from '../features/wardrobe'

export function MakeupViews({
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
export function StoryRow({ label, values }: { label: string; values: string[] }) {
  const colours = [...new Set(values.map((c) => c.toUpperCase()))]
  if (!colours.length) return null
  return (
    <>
      <span>{label}</span>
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
    </>
  )
}
export function RerollIcon() {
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
export function Section({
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
    <section
      className={'studioCard studioSection ' + (id === 'outfit' ? 'studioOutfit' : id)}
      aria-label={name}
    >
      <div className="sectionTitle">
        <h2>{name}</h2>
        <div className="sectionTools roundTools">
          {!locked && actions}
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
          {!locked && removable && (
            <button
              title={'Remove ' + name}
              aria-label={'Remove ' + name}
              onClick={() => updateCanvas({ [id]: blank[id] })}
            >
              <RemoveIcon />
            </button>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}
export function Gap({ kind, idea }: { kind: string; idea: string }) {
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
export function Fragrances() {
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
