import type { GridData } from '../stores/results.ts'
import type { ResultRow } from '../features/types.ts'
import { ProductCards, FinishIcon, WardrobeArt } from './ProductCards'
import type { CSSProperties } from 'react'
import type { PrepGroup } from '../stores/results'
import type { scentInfo } from '../features/preparation'
export function Location({ place }: { place: string }) {
  if (!place?.trim()) return null
  return (
    <span className="placeTag">
      <svg
        width="10"
        height="12"
        viewBox="0 0 16 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path d="M8 18Q1 10 1 7.8a7 7 0 0 1 14 0Q15 10 8 18Z" />
        <circle cx="8" cy="7.5" r="2.3" />
      </svg>
      {place.trim()}
    </span>
  )
}
export function PrepGroups({ groups, open }: { groups: PrepGroup[]; open: (i: number) => void }) {
  return groups.map(({ place, entries }, i) => (
    <div key={i}>
      <Location place={place.trim() || 'No location'} />
      <ul>
        {entries.map(({ name, index, photo }) => (
          <li key={index}>
            {photo ? (
              <button
                type="button"
                data-prep={index}
                onClick={() => open(index)}
                aria-haspopup="dialog"
                aria-label={'View exterior photo of ' + name}
              >
                {name}
              </button>
            ) : (
              name
            )}
          </li>
        ))}
      </ul>
    </div>
  ))
}
export function ScentPair({ match }: { match: ReturnType<typeof scentInfo> }) {
  if (!match) return null
  const { scent, photo, style, families } = match
  return (
    <>
      {photo && <img src={photo} alt="" />}
      <div>
        <small>{scent.score ? 'Fragrance pairing' : 'Fragrance from your collection'}</small>
        <div className="scentName">
          <Location place={scent.place} /> {scent.name}
          {families.length > 0 && (
            <span className="scentFamilies">
              {families.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </span>
          )}
        </div>
        <small>
          For {style} · {scent.idea}
        </small>
      </div>
    </>
  )
}
export function Grid({
  model,
  activate,
  compact = false,
  selected,
}: {
  model: GridData
  activate?: (row: ResultRow, set?: boolean) => void
  compact?: boolean
  selected?: Set<string>
}) {
  if (model.kind === 'empty')
    return model.art ? (
      <div className="wardrobeStart">
        <span style={{ display: 'contents' }}>
          <WardrobeArt path={model.art} />
        </span>
        <h2>Your wardrobe is empty</h2>
        <p>{model.message}</p>
      </div>
    ) : (
      <p>{model.message}</p>
    )
  if (model.kind === 'products')
    return <ProductCards cards={model.cards} activate={activate} compact={compact} selected={selected} />
  return model.groups.map(({ name, count, tiles }) => (
    <section className="shadeGroup" key={name}>
      {name && (
        <div className="shadeHeading">
          <h2>{name}</h2>
          {count && <b>{tiles.length}</b>}
        </div>
      )}
      <div className="shadeTiles" style={{ '--tiles': tiles.length } as CSSProperties}>
        {tiles.map(({ index, colour, finish, brand, title, detail }) => (
          <button
            onClick={() => activate?.(model.rows[index])}
            className={compact ? 'shadeTile' : 'shadeTile fabricSwatch'}
            data-row={index}
            key={index}
          >
            <span className="shadePaint" style={{ '--paint': colour } as CSSProperties}>
              <FinishIcon finish={finish} />
            </span>
            <span className="shadeText">
              <b>{brand}</b>
              <span>{title}</span>
              <small>{detail}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  ))
}
