import type { CSSProperties } from 'react'
import { useResults } from '../stores/results.ts'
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
export function CollectionStats() {
  const totals = useResults((s) => s.collectionStats)
  return totals.map(([n, label]) => (
    <span key={label}>
      <b>{n}</b>
      {label === 'category' && n !== 1 ? 'categories' : label + (n === 1 ? '' : 's')}
    </span>
  ))
}
export function PrepGroups() {
  const groups = useResults((s) => s.prepGroups)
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
export function ScentPair() {
  const match = useResults((s) => s.scentPair)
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
export function ArchiveList() {
  const { query, rows } = useResults((s) => s.archiveList)
  if (!rows.length)
    return (
      <p>
        {query
          ? 'No matching archived products.'
          : 'No used up products. To archive one, open a product, tick Used up and save.'}
      </p>
    )
  return rows.map(({ src, date, label, details }, i) => (
    <button type="button" key={i} data-archived={i} aria-haspopup="dialog">
      {src && <img loading="lazy" alt="" src={src} />}
      <div
        className="archiveInfo"
        dangerouslySetInnerHTML={{ __html: label + details + '<small>Archived ' + date + '</small>' }}
      />
    </button>
  ))
}

export function Grid() {
  const model = useResults((s) => s.grid)
  if (model.kind === 'empty')
    return model.art ? (
      <div className="wardrobeStart">
        <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: model.art }} />
        <h2>Your wardrobe is empty</h2>
        <p>{model.message}</p>
      </div>
    ) : (
      <p>{model.message}</p>
    )
  if (model.kind === 'products')
    return model.cards.map(({ label, html }, i) => (
      <button
        className="card"
        data-row={i}
        key={model.generation + '-' + i}
        aria-label={html ? undefined : label}
        dangerouslySetInnerHTML={html ? { __html: html } : undefined}
      />
    ))
  return model.groups.map(({ name, count, tiles }) => (
    <section className="shadeGroup" key={name}>
      {name && (
        <div className="shadeHeading">
          <h2>{name}</h2>
          {count && <b>{tiles.length}</b>}
        </div>
      )}
      <div className="shadeTiles" style={{ '--tiles': tiles.length } as CSSProperties}>
        {tiles.map(({ index, colour, icon, brand, title, detail }) => (
          <button className="shadeTile" data-row={index} key={index}>
            <span
              className="shadePaint"
              style={{ '--paint': colour } as CSSProperties}
              dangerouslySetInnerHTML={{ __html: icon }}
            />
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
